import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { PublicUser, UserRecord } from "@/types/domain";
import { isValidUserRole, type UserRole } from "@/lib/roles";

export {
  INITIAL_SUPER_ADMIN_EMAIL,
  isAdminRole,
  isSuperAdminRole,
  isValidUserRole,
  type UserRole,
} from "@/lib/roles";

export const SESSION_COOKIE_NAME = "nichot_session";
export const ADMIN_GATE_COOKIE_NAME = "nichot_admin_gate";

export interface SessionPayload {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export function toPublicUser(user: UserRecord): PublicUser {
  const {
    passwordHash: _passwordHash,
    verificationTokenHash: _verificationTokenHash,
    verificationTokenExpiresAt: _verificationTokenExpiresAt,
    verificationAttempts: _verificationAttempts,
    verificationResendCount: _verificationResendCount,
    ...publicUser
  } = user;
  void _passwordHash;
  void _verificationTokenHash;
  void _verificationTokenExpiresAt;
  void _verificationAttempts;
  void _verificationResendCount;
  return publicUser;
}

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    "nichot-dev-fallback-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId === "string" &&
      typeof payload.email === "string" &&
      typeof payload.fullName === "string" &&
      isValidUserRole(payload.role)
    ) {
      return {
        userId: payload.userId,
        email: payload.email,
        fullName: payload.fullName,
        role: payload.role,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function signAdminGateToken(): Promise<string> {
  return new SignJWT({ adminGate: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(getJwtSecret());
}

export async function verifyAdminGateToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload.adminGate === true;
  } catch {
    return false;
  }
}

export async function setAdminGateCookie(): Promise<void> {
  const token = await signAdminGateToken();
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_GATE_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 10,
  });
}

export async function hasValidAdminGateCookie(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_GATE_COOKIE_NAME)?.value;
  if (!token) return false;
  return verifyAdminGateToken(token);
}

export async function clearAdminGateCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_GATE_COOKIE_NAME);
}
