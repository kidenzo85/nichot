import dns from "node:dns/promises";

export const DISPOSABLE_EMAIL_DOMAINS: ReadonlySet<string> = new Set([
  "mailinator.com",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
  "guerrillamail.com",
  "guerrillamail.org",
  "guerrillamailblock.com",
  "sharklasers.com",
  "grr.la",
  "10minutemail.com",
  "10minutemail.net",
  "tempmail.com",
  "temp-mail.org",
  "temp-mail.io",
  "tempmailo.com",
  "trashmail.com",
  "trashmail.net",
  "getnada.com",
  "nada.email",
  "dispostable.com",
  "maildrop.cc",
  "fakeinbox.com",
  "throwawaymail.com",
  "mohmal.com",
  "burnermail.io",
  "mailnesia.com",
  "mintemail.com",
  "tempail.com",
  "emailondeck.com",
  "dropmail.me",
  "inboxkitten.com",
  "crazymailing.com",
  "mytemp.email",
  "tmailor.com",
  "tempinbox.com",
  "spamgourmet.com",
  "moakt.com",
  "mailcatch.com",
  "mail-temp.com",
  "jetable.org",
  "jetable.com",
  "spam4.me",
  "trash-mail.com",
  "wegwerfmail.de",
  "discard.email",
]);

function getExtraBlockedDomains(): Set<string> {
  const raw = process.env.BLOCKED_EMAIL_DOMAINS || "";
  return new Set(
    raw
      .split(",")
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function extractEmailDomain(email: string): string {
  const parts = email.trim().toLowerCase().split("@");
  return parts.length === 2 ? parts[1] : "";
}

export function isDisposableEmail(email: string): boolean {
  const domain = extractEmailDomain(email);
  if (!domain) return false;

  const extra = getExtraBlockedDomains();
  const labels = domain.split(".");

  for (let i = 0; i <= labels.length - 2; i += 1) {
    const candidate = labels.slice(i).join(".");
    if (DISPOSABLE_EMAIL_DOMAINS.has(candidate) || extra.has(candidate)) {
      return true;
    }
  }
  return false;
}

export function hasInvalidEmailHygiene(email: string): boolean {
  if (/[\r\n]/.test(email)) return true;
  const trimmed = email.trim();
  if (trimmed.length > 254 || trimmed.includes("..")) return true;
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) return true;
  const domain = trimmed.slice(atIndex + 1);
  if (!domain.includes(".")) return true;
  const tld = domain.split(".").pop() || "";
  return tld.length < 2;
}

export function isSpammyFullName(fullName: string): boolean {
  if (/[\r\n<>]/.test(fullName)) return true;
  if (/https?:\/\/|www\./i.test(fullName)) return true;
  if (/\b[a-z0-9-]+\.(com|net|org|ru|xyz|info|biz|top|click|link)\b/i.test(fullName)) {
    return true;
  }
  return false;
}

export const MIN_HUMAN_FORM_FILL_MS = 2000;

export function evaluateBotSignals(params: {
  honeypot?: string;
  formStartedAt?: number;
  nowMs?: number;
}): {
  blocked: boolean;
  code?: "SPAM_DETECTED" | "BOT_SPEED_DETECTED";
  message?: string;
} {
  if (params.honeypot && params.honeypot.trim().length > 0) {
    return {
      blocked: true,
      code: "SPAM_DETECTED",
      message: "Requête rejetée par la protection anti-spam.",
    };
  }

  const nowMs = params.nowMs ?? Date.now();
  if (
    typeof params.formStartedAt === "number" &&
    Number.isFinite(params.formStartedAt) &&
    nowMs - params.formStartedAt < MIN_HUMAN_FORM_FILL_MS
  ) {
    return {
      blocked: true,
      code: "BOT_SPEED_DETECTED",
      message: "Envoi trop rapide. Patientez quelques instants puis réessayez.",
    };
  }

  return { blocked: false };
}

export const REGISTER_IP_LIMIT = { limit: 5, windowMs: 15 * 60 * 1000 };
export const RESEND_IP_LIMIT = { limit: 5, windowMs: 15 * 60 * 1000 };
export const VERIFY_IP_LIMIT = { limit: 15, windowMs: 15 * 60 * 1000 };

const MAX_RATE_LIMIT_KEYS = 5000;
const rateLimitStore = new Map<string, number[]>();

export function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  return "unknown";
}

export function checkRateLimit(
  bucket: string,
  key: string,
  limit: number,
  windowMs: number,
  nowMs = Date.now()
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const compositeKey = `${bucket}:${key}`;
  const windowStart = nowMs - windowMs;
  const existing = (rateLimitStore.get(compositeKey) || []).filter((ts) => ts > windowStart);

  if (existing.length >= limit) {
    rateLimitStore.set(compositeKey, existing);
    const oldest = existing[0] ?? nowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  if (!rateLimitStore.has(compositeKey) && rateLimitStore.size >= MAX_RATE_LIMIT_KEYS) {
    const oldestKey = rateLimitStore.keys().next().value;
    if (oldestKey) {
      rateLimitStore.delete(oldestKey);
    }
  }

  existing.push(nowMs);
  rateLimitStore.set(compositeKey, existing);

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitsForTests(): void {
  rateLimitStore.clear();
}

export async function verifyEmailDomainHasMx(
  email: string
): Promise<{ valid: boolean; checked: boolean }> {
  if (process.env.ENABLE_EMAIL_MX_CHECK !== "true") {
    return { valid: true, checked: false };
  }

  const domain = extractEmailDomain(email);
  if (!domain) {
    return { valid: false, checked: true };
  }

  try {
    const records = await Promise.race([
      dns.resolveMx(domain),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("DNS_TIMEOUT")), 2500)
      ),
    ]);
    return { valid: Array.isArray(records) && records.length > 0, checked: true };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOTFOUND" || code === "ENODATA") {
      return { valid: false, checked: true };
    }
    return { valid: true, checked: false };
  }
}
