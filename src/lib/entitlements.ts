import crypto from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import {
  decrementUserCvCredits,
  getOrderById,
  getOrderByReferenceCode,
  getPlatformPricingConfig,
  getUserById,
  incrementOrderConsumedCredits,
  listCvProfilesByGuestHashes,
  listCvProfilesByOrderIds,
  listCvProfilesByUser,
  listOrders,
  listPaidOrdersByCheckoutNonceHashes,
  listPaidOrdersByReferenceCodes,
} from "@/db/repository";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import { getGrantedCreditsForProduct } from "@/lib/checkout-fulfillment";
import { isPremiumActionFree } from "@/lib/premium-actions";
import type {
  CvProfileRecord,
  OrderRecord,
  PlatformPricingConfig,
  PremiumActionKey,
  UserRecord,
} from "@/types/domain";

export const ENTITLEMENTS_COOKIE_NAME = "nichot_entitlements";
export const PENDING_CHECKOUT_COOKIE_NAME = "nichot_checkout_pending";
export const CV_UNLOCKS_COOKIE_NAME = "nichot_cv_unlocks";
export const GUEST_TOKENS_COOKIE_NAME = "nichot_guest_tokens";

export interface ViewerEntitlements {
  user: UserRecord | null;
  isAdmin: boolean;
  hasAllAccessPass: boolean;
  cvCreditsRemaining: number;
  unlockedProgramSlugs: string[];
  unlockedJobRefs: string[];
  unlockedSimulatorSlugs: string[];
  guestPaidOrders: OrderRecord[];
  guestAccessHashes: string[];
  canExportCv: boolean;
  canApplyDirect: boolean;
  freeActions: Record<PremiumActionKey, boolean>;
}

function getEntitlementJwtSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    "nichot-dev-fallback-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export function generateGuestAccessToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

export function hashGuestAccessToken(token: string): string {
  return crypto.createHash("sha256").update(token.trim()).digest("hex");
}

export async function signReceiptAccessToken(params: {
  referenceCode: string;
  guestToken?: string | null;
  cvId?: string | null;
}): Promise<string> {
  return new SignJWT({
    ref: params.referenceCode.trim(),
    ...(params.guestToken ? { gt: params.guestToken.trim() } : {}),
    ...(params.cvId ? { cvId: params.cvId.trim() } : {}),
    purpose: "cv_receipt",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("90d")
    .sign(getEntitlementJwtSecret());
}

export async function verifyReceiptAccessToken(token: string): Promise<{
  referenceCode: string;
  guestToken?: string;
  cvId?: string;
} | null> {
  try {
    const { payload } = await jwtVerify(token.trim(), getEntitlementJwtSecret());
    if (payload.purpose !== "cv_receipt" || typeof payload.ref !== "string") {
      return null;
    }
    return {
      referenceCode: payload.ref,
      guestToken: typeof payload.gt === "string" ? payload.gt : undefined,
      cvId: typeof payload.cvId === "string" ? payload.cvId : undefined,
    };
  } catch {
    return null;
  }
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

export async function getGuestTokensFromCookie(): Promise<string[]> {
  return readSignedRefsCookie(GUEST_TOKENS_COOKIE_NAME);
}

export async function getGuestAccessHashesFromCookie(): Promise<string[]> {
  const rawTokens = await getGuestTokensFromCookie();
  return Array.from(new Set(rawTokens.map(hashGuestAccessToken)));
}

export async function appendGuestTokenCookie(token: string): Promise<void> {
  await appendSignedRefsCookie(
    GUEST_TOKENS_COOKIE_NAME,
    token,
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
  const [session, guestRefs, pendingRefs, guestAccessHashes] = await Promise.all([
    getCurrentSession().catch(() => null),
    getGuestEntitlementRefsFromCookie(),
    getPendingCheckoutRefsFromCookie(),
    getGuestAccessHashesFromCookie(),
  ]);

  const [user, cookieOrders, nonceOrders, pricing] = await Promise.all([
    session
      ? getUserById(session.userId, { bypassCache: true }).catch(() => null)
      : Promise.resolve(null),
    guestRefs.length > 0
      ? listPaidOrdersByReferenceCodes(guestRefs).catch(() => [])
      : Promise.resolve([]),
    guestAccessHashes.length > 0
      ? listPaidOrdersByCheckoutNonceHashes(guestAccessHashes).catch(() => [])
      : Promise.resolve([]),
    getPlatformPricingConfig().catch(() => null),
  ]);

  const pendingSet = new Set(pendingRefs);
  const guestHashSet = new Set(guestAccessHashes);
  const mergedOrderMap = new Map<string, OrderRecord>();
  for (const o of [...cookieOrders, ...nonceOrders]) {
    mergedOrderMap.set(o.id, o);
  }

  // Ne compter que les commandes invité non rattachées à un utilisateur,
  // ou initiées sur CE navigateur non connecté (via pending cookie ou checkoutNonceHash 90j).
  // Jamais de partage inter-comptes.
  const guestPaidOrders = Array.from(mergedOrderMap.values()).filter((o) => {
    if (!o.userId) return true;
    if (
      !user &&
      (pendingSet.has(o.referenceCode) ||
        Boolean(o.checkoutNonceHash && guestHashSet.has(o.checkoutNonceHash)))
    ) {
      return true;
    }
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

  const freeActions: Record<PremiumActionKey, boolean> = {
    cv_export: isPremiumActionFree(pricing, "cv_export"),
    job_apply: isPremiumActionFree(pricing, "job_apply"),
    simulator_breakdown: isPremiumActionFree(pricing, "simulator_breakdown"),
    program_guides: isPremiumActionFree(pricing, "program_guides"),
    opportunity_guides: isPremiumActionFree(pricing, "opportunity_guides"),
  };

  const canExportCv =
    freeActions.cv_export || hasAllAccessPass || cvCreditsRemaining > 0;
  const canApplyDirect =
    freeActions.job_apply ||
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
    guestAccessHashes,
    canExportCv,
    canApplyDirect,
    freeActions,
  };
}

/**
 * Charge tous les CV payés accessibles à l'utilisateur courant (connecté ou invité)
 * afin de résister aux rafraîchissements F5 et liens de reçu e-mail sans authentification.
 */
export async function resolveViewerSavedCvs(options?: {
  receiptToken?: string | null;
}): Promise<{
  cvs: CvProfileRecord[];
  receiptOrder: OrderRecord | null;
  receiptCvId: string | null;
}> {
  const ent = await resolveViewerEntitlements();
  const receiptPayload = options?.receiptToken
    ? await verifyReceiptAccessToken(options.receiptToken)
    : null;

  let receiptOrder: OrderRecord | null = null;
  if (receiptPayload?.referenceCode) {
    const candidate = await getOrderByReferenceCode(receiptPayload.referenceCode).catch(
      () => null
    );
    if (candidate && candidate.status === "paid") {
      const nonceOk =
        !candidate.checkoutNonceHash ||
        Boolean(
          receiptPayload.guestToken &&
            hashGuestAccessToken(receiptPayload.guestToken) === candidate.checkoutNonceHash
        );
      if (nonceOk) {
        receiptOrder = candidate;
      }
    }
  }

  const orderIds = Array.from(
    new Set([
      ...ent.guestPaidOrders.map((o) => o.id),
      ...(receiptOrder ? [receiptOrder.id] : []),
    ])
  );
  const guestHashes = Array.from(
    new Set([
      ...ent.guestAccessHashes,
      ...(receiptOrder?.checkoutNonceHash ? [receiptOrder.checkoutNonceHash] : []),
    ])
  );

  const [userCvs, orderCvs, hashCvs] = await Promise.all([
    ent.user ? listCvProfilesByUser(ent.user.id).catch(() => []) : Promise.resolve([]),
    orderIds.length > 0
      ? listCvProfilesByOrderIds(orderIds).catch(() => [])
      : Promise.resolve([]),
    guestHashes.length > 0
      ? listCvProfilesByGuestHashes(guestHashes).catch(() => [])
      : Promise.resolve([]),
  ]);

  const byId = new Map<string, CvProfileRecord>();
  for (const cv of [...userCvs, ...orderCvs, ...hashCvs]) {
    if (!cv.isPaidExport) continue;
    byId.set(cv.id, cv);
  }

  const cvs = Array.from(byId.values()).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  return {
    cvs,
    receiptOrder,
    receiptCvId: receiptPayload?.cvId ?? receiptOrder?.boundCvProfileId ?? null,
  };
}

export function hasProgramOrOpportunityAccess(
  entitlements: ViewerEntitlements,
  slug: string,
  kind?: "program" | "opportunity"
): boolean {
  if (kind === "program" && entitlements.freeActions?.program_guides) {
    return true;
  }
  if (kind === "opportunity" && entitlements.freeActions?.opportunity_guides) {
    return true;
  }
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
  if (entitlements.freeActions?.job_apply) return true;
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
    Boolean(entitlements.freeActions?.simulator_breakdown) ||
    entitlements.isAdmin ||
    entitlements.hasAllAccessPass ||
    entitlements.unlockedSimulatorSlugs.includes(slug) ||
    entitlements.unlockedSimulatorSlugs.includes("general")
  );
}

export async function ensureViewerGuestAccessHash(
  ent: ViewerEntitlements
): Promise<string | null> {
  if (ent.user) {
    return ent.guestAccessHashes[0] ?? null;
  }
  if (ent.guestAccessHashes.length > 0) {
    return ent.guestAccessHashes[0];
  }
  const token = generateGuestAccessToken();
  await appendGuestTokenCookie(token);
  return hashGuestAccessToken(token);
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
  usedFreeAction?: boolean;
  orderId?: string | null;
  productType?: OrderRecord["productType"] | null;
  guestAccessHash?: string | null;
}> {
  const ent = await resolveViewerEntitlements();

  if (ent.freeActions.cv_export) {
    const guestAccessHash = await ensureViewerGuestAccessHash(ent);
    return {
      allowed: true,
      remainingCredits: ent.cvCreditsRemaining,
      userId: ent.user?.id ?? null,
      orderId: null,
      productType: null,
      guestAccessHash,
      usedFreeAction: true,
    };
  }

  const pricing = await getPlatformPricingConfig().catch(() => null);

  if (ent.hasAllAccessPass) {
    return {
      allowed: true,
      remainingCredits: ent.cvCreditsRemaining,
      userId: ent.user?.id ?? null,
      productType: "monthly_pass",
      guestAccessHash: ent.guestAccessHashes[0] ?? null,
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
      let matchedOrder: OrderRecord | null = null;
      const userOrders = await listOrders(ent.user.id).catch(() => []);
      const sortedPaid = [...userOrders]
        .filter((o) => o.status === "paid")
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      for (const o of sortedPaid) {
        const maxCredits = getGrantedCreditsForProduct(o.productType, pricing);
        if (maxCredits <= 0) continue;
        if ((o.consumedCredits ?? 0) < maxCredits) {
          const bumped = await incrementOrderConsumedCredits(o.id, maxCredits);
          if (bumped) {
            matchedOrder = o;
            break;
          }
        }
      }

      const nextCredits =
        updated.cvCredits + Math.max(0, ent.cvCreditsRemaining - ent.user.cvCredits);
      return {
        allowed: true,
        remainingCredits: Math.max(0, nextCredits),
        userId: ent.user.id,
        orderId: matchedOrder?.id ?? null,
        productType: matchedOrder?.productType ?? "cv_single",
        guestAccessHash: matchedOrder?.checkoutNonceHash ?? ent.guestAccessHashes[0] ?? null,
      };
    }
  }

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
        orderId: guestOrder.id,
        productType: guestOrder.productType,
        guestAccessHash: guestOrder.checkoutNonceHash ?? ent.guestAccessHashes[0] ?? null,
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
        orderId: guestOrder.id,
        productType: guestOrder.productType,
        guestAccessHash: guestOrder.checkoutNonceHash ?? ent.guestAccessHashes[0] ?? null,
      };
    }
  }

  return {
    allowed: false,
    remainingCredits: 0,
    userId: ent.user?.id ?? null,
  };
}

/**
 * Vérifie si le visiteur courant (connecté, invité navigateur ou porteur d'un reçu JWT)
 * est légitimement autorisé à consulter/modifier/télécharger en PDF ce CvProfileRecord.
 */
export async function canViewerAccessCvProfile(
  profile: CvProfileRecord,
  options?: { receiptToken?: string | null; allowAdminBypass?: boolean }
): Promise<{
  allowed: boolean;
  order: OrderRecord | null;
  usedAdminBypass?: boolean;
}> {
  const ent = await resolveViewerEntitlements();

  if (options?.allowAdminBypass === true && ent.isAdmin) {
    const order = profile.orderId ? await getOrderById(profile.orderId).catch(() => null) : null;
    return { allowed: true, order, usedAdminBypass: true };
  }

  if (!profile.isPaidExport) {
    return { allowed: false, order: null };
  }

  const linkedOrder = profile.orderId
    ? await getOrderById(profile.orderId).catch(() => null)
    : null;
  if (profile.orderId && linkedOrder && linkedOrder.status !== "paid") {
    return { allowed: false, order: linkedOrder };
  }

  if (ent.user && profile.userId && profile.userId === ent.user.id) {
    return { allowed: true, order: linkedOrder };
  }

  const matchesGuestOrder =
    Boolean(profile.orderId && ent.guestPaidOrders.some((o) => o.id === profile.orderId));
  const matchesGuestHash =
    Boolean(
      profile.guestAccessHash && ent.guestAccessHashes.includes(profile.guestAccessHash)
    );
  if (matchesGuestOrder || matchesGuestHash) {
    return { allowed: true, order: linkedOrder };
  }

  if (options?.receiptToken) {
    const receipt = await verifyReceiptAccessToken(options.receiptToken);
    if (receipt?.referenceCode) {
      const receiptOrder = await getOrderByReferenceCode(receipt.referenceCode).catch(
        () => null
      );
      if (receiptOrder && receiptOrder.status === "paid") {
        const nonceValid =
          !receiptOrder.checkoutNonceHash ||
          Boolean(
            receipt.guestToken &&
              hashGuestAccessToken(receipt.guestToken) === receiptOrder.checkoutNonceHash
          );
        const matchesCv =
          receiptOrder.id === profile.orderId ||
          receiptOrder.boundCvProfileId === profile.id ||
          receipt.cvId === profile.id;
        if (nonceValid && matchesCv) {
          return { allowed: true, order: receiptOrder };
        }
      }
    }
  }

  return { allowed: false, order: linkedOrder };
}
