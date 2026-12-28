import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import {
  decrementUserCvCredits,
  getPlatformPricingConfig,
  getUserById,
  incrementOrderConsumedCredits,
  listPaidOrdersByReferenceCodes,
} from "@/db/repository";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import { getGrantedCreditsForProduct } from "@/lib/checkout-fulfillment";
import type { OrderRecord, PlatformPricingConfig, UserRecord } from "@/types/domain";

export const ENTITLEMENTS_COOKIE_NAME = "nichot_entitlements";
export const PENDING_CHECKOUT_COOKIE_NAME = "nichot_checkout_pending";
export const CV_UNLOCKS_COOKIE_NAME = "nichot_cv_unlocks";

export interface ViewerEntitlements {
  user: UserRecord | null;
  isAdmin: boolean;
  hasAllAccessPass: boolean;
  cvCreditsRemaining: number;
  unlockedProgramSlugs: string[];
  unlockedJobRefs: string[];
  unlockedSimulatorSlugs: string[];
  guestPaidOrders: OrderRecord[];
  canExportCv: boolean;
  canApplyDirect: boolean;
}

function getEntitlementJwtSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    "nichot-dev-fallback-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function signGuestEntitlementRefs(refs: string[]): Promise<string> {
  const uniqueRefs = Array.from(new Set(refs.map((r) => r.trim()).filter(Boolean))).slice(
    -20
  );
  return new SignJWT({ refs: uniqueRefs })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("90d")
    .sign(getEntitlementJwtSecret());
}

export async function verifyGuestEntitlementRefs(token: string): Promise<string[]> {
  try {
    const { payload } = await jwtVerify(token, getEntitlementJwtSecret());
    if (!Array.isArray(payload.refs)) return [];
    return payload.refs.filter((r): r is string => typeof r === "string" && r.length > 0);
  } catch {
    return [];
  }
}

async function readSignedRefsCookie(cookieName: string): Promise<string[]> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(cookieName)?.value;
    if (!token) return [];
    return verifyGuestEntitlementRefs(token);
  } catch {
    return [];
  }
}

async function appendSignedRefsCookie(
  cookieName: string,
  valueToAdd: string,
  maxAgeSeconds: number,
  expirationTime: string,
  maxItems = 20
): Promise<void> {
  const cleanVal = valueToAdd.trim();
  if (!cleanVal) return;
  try {
    const existing = await readSignedRefsCookie(cookieName);
    const unique = Array.from(new Set([...existing, cleanVal])).slice(-maxItems);
    const nextToken = await new SignJWT({ refs: unique })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime(expirationTime)
      .sign(getEntitlementJwtSecret());
    const cookieStore = await cookies();
    cookieStore.set(cookieName, nextToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: maxAgeSeconds,
    });
  } catch {
    // Hors contexte requête HTTP (ex: tests unitaires directs)
  }
}

export async function getGuestEntitlementRefsFromCookie(): Promise<string[]> {
  return readSignedRefsCookie(ENTITLEMENTS_COOKIE_NAME);
}

export async function appendGuestEntitlementCookie(
  referenceCode: string
): Promise<void> {
  await appendSignedRefsCookie(
    ENTITLEMENTS_COOKIE_NAME,
    referenceCode,
    60 * 60 * 24 * 90,
    "90d",
    20
  );
}

export async function getPendingCheckoutRefsFromCookie(): Promise<string[]> {
  return readSignedRefsCookie(PENDING_CHECKOUT_COOKIE_NAME);
}

export async function appendPendingCheckoutCookie(
  referenceCode: string
): Promise<void> {
  await appendSignedRefsCookie(
    PENDING_CHECKOUT_COOKIE_NAME,
    referenceCode,
    60 * 60 * 24,
    "24h",
    10
  );
}

export async function getUnlockedCvFingerprintsFromCookie(): Promise<string[]> {
  return readSignedRefsCookie(CV_UNLOCKS_COOKIE_NAME);
}

export async function appendUnlockedCvFingerprintCookie(
  fingerprint: string
): Promise<void> {
  await appendSignedRefsCookie(
    CV_UNLOCKS_COOKIE_NAME,
    fingerprint,
    60 * 60 * 24 * 14,
    "14d",
    25
  );
}

function isOrderPassActive(
  order: OrderRecord,
  pricing: PlatformPricingConfig | null
): boolean {
  if (order.productType !== "horizon_pass" && order.productType !== "monthly_pass") {
    return false;
  }
  const durationMonths =
    pricing?.products[order.productType]?.durationMonths ??
    (order.productType === "monthly_pass" ? 1 : 3);
  if (!durationMonths || durationMonths <= 0) return true;
  const anchorMs = new Date(order.paidAt || order.createdAt).getTime();
  if (!Number.isFinite(anchorMs)) return true;
  const expiresAtMs = anchorMs + durationMonths * 31 * 86_400_000;
  return Date.now() <= expiresAtMs;
}

export async function resolveViewerEntitlements(): Promise<ViewerEntitlements> {
  const [session, guestRefs, pendingRefs] = await Promise.all([
    getCurrentSession().catch(() => null),
    getGuestEntitlementRefsFromCookie(),
    getPendingCheckoutRefsFromCookie(),
  ]);

  const [user, cookieOrders, pricing] = await Promise.all([
    session
      ? getUserById(session.userId, { bypassCache: true }).catch(() => null)
      : Promise.resolve(null),
    guestRefs.length > 0
      ? listPaidOrdersByReferenceCodes(guestRefs).catch(() => [])
      : Promise.resolve([]),
    getPlatformPricingConfig().catch(() => null),
  ]);

  const pendingSet = new Set(pendingRefs);

  // Ne compter que les commandes invité non rattachées à un utilisateur,
  // ou rattachées par e-mail lors du retour checkout sur CE même navigateur non connecté.
  // Jamais de partage inter-comptes.
  const guestPaidOrders = cookieOrders.filter((o) => {
    if (!o.userId) return true;
    if (!user && pendingSet.has(o.referenceCode)) return true;
    return false;
  });

  const isAdmin = Boolean(user && isAdminRole(user.role));
  const hasGuestAllAccess = guestPaidOrders.some((o) => isOrderPassActive(o, pricing));
  const hasAllAccessPass = Boolean(user?.hasAllAccessPass || hasGuestAllAccess);

  const guestRemainingCredits = guestPaidOrders.reduce((sum, o) => {
    const granted = getGrantedCreditsForProduct(o.productType, pricing);
    const used = o.consumedCredits ?? 0;
    return sum + Math.max(0, granted - used);
  }, 0);

  const cvCreditsRemaining = (user?.cvCredits ?? 0) + guestRemainingCredits;

  const rawUserSlugs = user?.unlockedProgramSlugs ?? [];
  const unlockedProgramSlugs = Array.from(
    new Set([
      ...rawUserSlugs.filter((s) => !s.startsWith("job:") && !s.startsWith("sim:")),
      ...guestPaidOrders
        .filter((o) => o.productType === "program_pack" || o.productType === "opportunity_pack")
        .map((o) => o.productRef),
    ])
  );

  const unlockedJobRefs = Array.from(
    new Set([
      ...rawUserSlugs
        .filter((s) => s.startsWith("job:"))
        .map((s) => s.slice(4)),
      ...guestPaidOrders
        .filter((o) => o.productType === "job_apply_single")
        .map((o) => o.productRef),
    ])
  );

  const unlockedSimulatorSlugs = Array.from(
    new Set([
      ...unlockedProgramSlugs,
      ...rawUserSlugs
        .filter((s) => s.startsWith("sim:"))
        .map((s) => s.slice(4)),
      ...guestPaidOrders
        .filter((o) => o.productType === "simulator_single")
        .map((o) => o.productRef),
    ])
  );

  const canExportCv = hasAllAccessPass || cvCreditsRemaining > 0;
  const canApplyDirect =
    isAdmin ||
    hasAllAccessPass ||
    cvCreditsRemaining > 0 ||
    unlockedProgramSlugs.length > 0;

  return {
    user,
    isAdmin,
    hasAllAccessPass,
    cvCreditsRemaining,
    unlockedProgramSlugs,
    unlockedJobRefs,
    unlockedSimulatorSlugs,
    guestPaidOrders,
    canExportCv,
    canApplyDirect,
  };
}

export function hasProgramOrOpportunityAccess(
  entitlements: ViewerEntitlements,
  slug: string
): boolean {
  return (
    entitlements.isAdmin ||
    entitlements.hasAllAccessPass ||
    entitlements.unlockedProgramSlugs.includes(slug)
  );
}

export function hasJobApplyAccess(
  entitlements: ViewerEntitlements,
  ...jobRefs: (string | undefined | null)[]
): boolean {
  if (entitlements.canApplyDirect) return true;
  if (entitlements.unlockedJobRefs.includes("general")) return true;
  return jobRefs.some(
    (ref) => Boolean(ref && entitlements.unlockedJobRefs.includes(ref))
  );
}

export function hasSimulatorAccess(
  entitlements: ViewerEntitlements,
  slug: string
): boolean {
  return (
    entitlements.isAdmin ||
    entitlements.hasAllAccessPass ||
    entitlements.unlockedSimulatorSlugs.includes(slug) ||
    entitlements.unlockedSimulatorSlugs.includes("general")
  );
}

/**
 * Vérifie et consomme 1 crédit d'export CV côté serveur de manière atomique.
 * Retourne { allowed: false } si l'utilisateur n'a aucun crédit ni Pass actif.
 * L'accès administrateur reste verrouillé par défaut sauf option explicite côté serveur.
 */
export async function consumeCvExportEntitlement(options?: {
  allowAdminBypass?: boolean;
}): Promise<{
  allowed: boolean;
  remainingCredits: number | null;
  userId: string | null;
  usedAdminBypass?: boolean;
}> {
  const ent = await resolveViewerEntitlements();

  if (ent.hasAllAccessPass) {
    return {
      allowed: true,
      remainingCredits: ent.cvCreditsRemaining,
      userId: ent.user?.id ?? null,
    };
  }

  if (options?.allowAdminBypass === true && ent.isAdmin) {
    return {
      allowed: true,
      remainingCredits: ent.cvCreditsRemaining,
      userId: ent.user?.id ?? null,
      usedAdminBypass: true,
    };
  }

  if (ent.user && ent.user.cvCredits > 0) {
    const updated = await decrementUserCvCredits(ent.user.id);
    if (updated) {
      const nextCredits =
        updated.cvCredits + Math.max(0, ent.cvCreditsRemaining - ent.user.cvCredits);
      return {
        allowed: true,
        remainingCredits: Math.max(0, nextCredits),
        userId: ent.user.id,
      };
    }
  }

  const pricing = await getPlatformPricingConfig().catch(() => null);
  for (const guestOrder of ent.guestPaidOrders) {
    const maxCredits = getGrantedCreditsForProduct(guestOrder.productType, pricing);
    if (maxCredits <= 0) continue;

    if (guestOrder.userId) {
      const decrementedUser = await decrementUserCvCredits(guestOrder.userId);
      if (!decrementedUser) continue;
      await incrementOrderConsumedCredits(guestOrder.id, maxCredits);
      return {
        allowed: true,
        remainingCredits: Math.max(0, ent.cvCreditsRemaining - 1),
        userId: guestOrder.userId,
      };
    }

    const consumed = await incrementOrderConsumedCredits(
      guestOrder.id,
      maxCredits
    );
    if (consumed) {
      return {
        allowed: true,
        remainingCredits: Math.max(0, ent.cvCreditsRemaining - 1),
        userId: ent.user?.id ?? null,
      };
    }
  }

  return {
    allowed: false,
    remainingCredits: 0,
    userId: ent.user?.id ?? null,
  };
}
