import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_LENGTH = 6;
export const OTP_TTL_MINUTES = 10;
export const OTP_TTL_MS = OTP_TTL_MINUTES * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_MS = 60 * 1000;
export const RESEND_WINDOW_MS = 60 * 60 * 1000;
export const RESEND_MAX_PER_WINDOW = 5;

export interface OtpChallenge {
  otpCode: string;
  tokenHash: string;
  expiresAt: string;
  sentAt: string;
}

function getOtpSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    "nichot-dev-fallback-secret-change-in-production-32chars"
  );
}

export function normalizeOtpCode(raw: string): string {
  return raw.replace(/[\s-]+/g, "").trim();
}

export function isValidOtpFormat(code: string): boolean {
  return /^\d{6}$/.test(code);
}

export function hashVerificationOtp(email: string, otpCode: string): string {
  const cleanEmail = email.trim().toLowerCase();
  const normalizedCode = normalizeOtpCode(otpCode);
  return createHmac("sha256", getOtpSecret())
    .update(`${cleanEmail}:${normalizedCode}`)
    .digest("hex");
}

export function verifyOtpHash(
  email: string,
  candidateOtp: string,
  storedHash: string | null
): boolean {
  if (!storedHash) return false;
  const normalized = normalizeOtpCode(candidateOtp);
  if (!isValidOtpFormat(normalized)) return false;

  const expectedHash = hashVerificationOtp(email, normalized);
  const actualBuf = Buffer.from(expectedHash, "utf8");
  const storedBuf = Buffer.from(storedHash, "utf8");

  if (actualBuf.length !== storedBuf.length) return false;
  return timingSafeEqual(actualBuf, storedBuf);
}

export function createOtpChallenge(email: string, nowMs = Date.now()): OtpChallenge {
  const otpCode = randomInt(0, 1_000_000).toString().padStart(OTP_LENGTH, "0");
  const tokenHash = hashVerificationOtp(email, otpCode);
  const expiresAt = new Date(nowMs + OTP_TTL_MS).toISOString();
  const sentAt = new Date(nowMs).toISOString();

  return {
    otpCode,
    tokenHash,
    expiresAt,
    sentAt,
  };
}

export function getResendCooldownRemainingSeconds(
  sentAt: string | null,
  nowMs = Date.now()
): number {
  if (!sentAt) return 0;
  const sentMs = new Date(sentAt).getTime();
  if (Number.isNaN(sentMs)) return 0;

  const elapsed = nowMs - sentMs;
  if (elapsed >= RESEND_COOLDOWN_MS) return 0;
  if (elapsed < 0) return Math.ceil(RESEND_COOLDOWN_MS / 1000);

  return Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
}

export function evaluateResendQuota(
  sentAt: string | null,
  currentCount: number,
  nowMs = Date.now()
): { allowed: boolean; nextCount: number; retryAfterSeconds: number } {
  if (!sentAt) {
    return { allowed: true, nextCount: 1, retryAfterSeconds: 0 };
  }

  const sentMs = new Date(sentAt).getTime();
  if (Number.isNaN(sentMs)) {
    return { allowed: true, nextCount: 1, retryAfterSeconds: 0 };
  }

  const elapsed = nowMs - sentMs;
  if (elapsed >= RESEND_WINDOW_MS) {
    return { allowed: true, nextCount: 1, retryAfterSeconds: 0 };
  }

  if (currentCount >= RESEND_MAX_PER_WINDOW) {
    return {
      allowed: false,
      nextCount: currentCount,
      retryAfterSeconds: Math.max(1, Math.ceil((RESEND_WINDOW_MS - elapsed) / 1000)),
    };
  }

  return {
    allowed: true,
    nextCount: currentCount + 1,
    retryAfterSeconds: 0,
  };
}
