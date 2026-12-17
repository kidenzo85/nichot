import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import {
  getPlatformPricingConfig,
  getUserById,
  incrementOrderConsumedCredits,
  listPaidOrdersByReferenceCodes,
  updateUserProfile,
} from "@/db/repository";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import { getGrantedCreditsForProduct } from "@/lib/checkout-fulfillment";
import type { OrderRecord, UserRecord } from "@/types/domain";

export const ENTITLEMENTS_COOKIE_NAME = "nichot_entitlements";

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

export async function getGuestEntitlementRefsFromCookie(): Promise<string[]> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ENTITLEMENTS_COOKIE_NAME)?.value;
    if (!token) return [];
    return verifyGuestEntitlementRefs(token);
  } catch {
    return [];
  }
}

export async function appendGuestEntitlementCookie(
  referenceCode: string
): Promise<void> {
  const cleanRef = referenceCode.trim();
  if (!cleanRef) return;
  try {
    const existing = await getGuestEntitlementRefsFromCookie();
    const nextToken = await signGuestEntitlementRefs([...existing, cleanRef]);
    const cookieStore = await cookies();
    cookieStore.set(ENTITLEMENTS_COOKIE_NAME, nextToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 90,
    });
  } catch {
    // Hors contexte requête HTTP (ex: tests unitaires directs)
  }
}

export async function resolveViewerEntitlements(): Promise<ViewerEntitlements> {
  const [session, guestRefs] = await Promise.all([
    getCurrentSession().catch(() => null),
    getGuestEntitlementRefsFromCookie(),
  ]);

  const [user, cookieOrders, pricing] = await Promise.all([
    session ? getUserById(session.userId, { bypassCache: true }).catch(() => null) : Promise.resolve(null),
    guestRefs.length > 0
      ? listPaidOrdersByReferenceCodes(guestRefs).catch(() => [])
      : Promise.resolve([]),
    getPlatformPricingConfig().catch(() => null),
  ]);

  // Ne compter que les commandes invité non encore rattachées à un utilisateur
  // (celles déjà rattachées sont reflétées dans user.cvCredits / unlockedProgramSlugs)
  const guestPaidOrders = cookieOrders.filter(
    (o) => !o.userId || (user && o.userId !== user.id)
  );

  const isAdmin = Boolean(user && isAdminRole(user.role));
  const hasGuestAllAccess = guestPaidOrders.some(
    (o) => o.productType === "horizon_pass" || o.productType === "monthly_pass"
  );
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

  const canExportCv = isAdmin || hasAllAccessPass || cvCreditsRemaining > 0;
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
 * Vérifie et consomme 1 crédit d'export CV côté serveur.
 * Retourne { allowed: false } si l'utilisateur n'a aucun crédit ni Pass actif.
 */
export async function consumeCvExportEntitlement(): Promise<{
  allowed: boolean;
  remainingCredits: number | null;
  userId: string | null;
}> {
  const ent = await resolveViewerEntitlements();

  if (ent.isAdmin || ent.hasAllAccessPass) {
    return {
      allowed: true,
      remainingCredits: ent.cvCreditsRemaining,
      userId: ent.user?.id ?? null,
    };
  }

  if (ent.user && ent.user.cvCredits > 0) {
    const updated = await updateUserProfile(ent.user.id, {
      cvCredits: ent.user.cvCredits - 1,
    });
    const nextCredits =
      (updated?.cvCredits ?? Math.max(0, ent.user.cvCredits - 1)) +
      (ent.cvCreditsRemaining - ent.user.cvCredits);
    return {
      allowed: true,
      remainingCredits: Math.max(0, nextCredits),
      userId: ent.user.id,
    };
  }

  const pricing = await getPlatformPricingConfig().catch(() => null);
  for (const guestOrder of ent.guestPaidOrders) {
    const maxCredits = getGrantedCreditsForProduct(guestOrder.productType, pricing);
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
