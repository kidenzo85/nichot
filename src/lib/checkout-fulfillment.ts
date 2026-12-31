import {
  bindOrderCvProfile,
  claimGuestCvProfilesForUser,
  decrementUserCvCredits,
  getCvProfileByOrderId,
  getJobBySlugOrId,
  getOpportunityBySlug,
  getOrderById,
  getPlatformPricingConfig,
  getProgramBySlug,
  getUserByEmail,
  getUserById,
  incrementOrderConsumedCredits,
  listPaidOrdersByCheckoutNonceHashes,
  listPaidOrdersByReferenceCodes,
  listUnclaimedPaidOrdersByEmail,
  markOrderClaimedByUser,
  saveCvProfile,
  updateUserProfile,
} from "@/db/repository";
import { convertFromEur } from "@/lib/currency";
import { buildTailoredCv } from "@/lib/cv-engine";
import {
  computeCvIdentitySignature,
  computeCvUnlockFingerprint,
} from "@/lib/cv-fingerprint";
import { isProductRedundantForFreeActions } from "@/lib/premium-actions";
import { DEFAULT_PRODUCT_TARIFFS } from "@/lib/pricing-defaults";
import type {
  CurrencyCode,
  CvProfileRecord,
  OrderRecord,
  PlatformPricingConfig,
  PremiumActionKey,
  UserRecord,
} from "@/types/domain";

export const PRODUCT_PRICING: Record<
  OrderRecord["productType"],
  { eur: number; xaf: number; labelFr: string; labelEn: string }
> = {
  cv_single: {
    eur: DEFAULT_PRODUCT_TARIFFS.cv_single.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.cv_single.xaf,
    labelFr: DEFAULT_PRODUCT_TARIFFS.cv_single.labelFr,
    labelEn: DEFAULT_PRODUCT_TARIFFS.cv_single.labelEn,
  },
  cv_pro: {
    eur: DEFAULT_PRODUCT_TARIFFS.cv_pro.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.cv_pro.xaf,
    labelFr: "Pass CV Pro (10 exports ATS + lettres)",
    labelEn: "Resume Pro Pass (10 ATS exports + letters)",
  },
  job_apply_single: {
    eur: DEFAULT_PRODUCT_TARIFFS.job_apply_single.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.job_apply_single.xaf,
    labelFr: DEFAULT_PRODUCT_TARIFFS.job_apply_single.labelFr,
    labelEn: DEFAULT_PRODUCT_TARIFFS.job_apply_single.labelEn,
  },
  simulator_single: {
    eur: DEFAULT_PRODUCT_TARIFFS.simulator_single.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.simulator_single.xaf,
    labelFr: DEFAULT_PRODUCT_TARIFFS.simulator_single.labelFr,
    labelEn: DEFAULT_PRODUCT_TARIFFS.simulator_single.labelEn,
  },
  program_pack: {
    eur: DEFAULT_PRODUCT_TARIFFS.program_pack.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.program_pack.xaf,
    labelFr: DEFAULT_PRODUCT_TARIFFS.program_pack.labelFr,
    labelEn: DEFAULT_PRODUCT_TARIFFS.program_pack.labelEn,
  },
  opportunity_pack: {
    eur: DEFAULT_PRODUCT_TARIFFS.opportunity_pack.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.opportunity_pack.xaf,
    labelFr: DEFAULT_PRODUCT_TARIFFS.opportunity_pack.labelFr,
    labelEn: DEFAULT_PRODUCT_TARIFFS.opportunity_pack.labelEn,
  },
  monthly_pass: {
    eur: DEFAULT_PRODUCT_TARIFFS.monthly_pass.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.monthly_pass.xaf,
    labelFr: DEFAULT_PRODUCT_TARIFFS.monthly_pass.labelFr,
    labelEn: DEFAULT_PRODUCT_TARIFFS.monthly_pass.labelEn,
  },
  horizon_pass: {
    eur: DEFAULT_PRODUCT_TARIFFS.horizon_pass.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.horizon_pass.xaf,
    labelFr: "Pass Horizon Tout-Accès (3 mois)",
    labelEn: "Horizon All-Access Pass (3 months)",
  },
  expert_review: {
    eur: DEFAULT_PRODUCT_TARIFFS.expert_review.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.expert_review.xaf,
    labelFr: DEFAULT_PRODUCT_TARIFFS.expert_review.labelFr,
    labelEn: DEFAULT_PRODUCT_TARIFFS.expert_review.labelEn,
  },
};

export const OPPORTUNITY_PACK_PRICE = {
  eur: DEFAULT_PRODUCT_TARIFFS.opportunity_pack.eur,
  xaf: DEFAULT_PRODUCT_TARIFFS.opportunity_pack.xaf,
};

export function getGrantedCreditsForProduct(
  productType: OrderRecord["productType"],
  pricing?: PlatformPricingConfig | null
): number {
  if (pricing) {
    const configured = pricing.products[productType]?.creditsGranted;
    if (typeof configured === "number" && configured >= 0) {
      return configured;
    }
  }
  return DEFAULT_PRODUCT_TARIFFS[productType]?.creditsGranted ?? 0;
}

export async function getFreeActionBlockingProduct(params: {
  productType: OrderRecord["productType"];
  productRef: string;
}): Promise<PremiumActionKey | null> {
  const pricing = await getPlatformPricingConfig();
  let refKind: "program" | "opportunity" | undefined;
  if (params.productType === "program_pack") {
    const program = await getProgramBySlug(params.productRef);
    if (program) {
      refKind = "program";
    } else {
      const opportunity = await getOpportunityBySlug(params.productRef);
      if (opportunity) {
        refKind = "opportunity";
      }
    }
  }
  return isProductRedundantForFreeActions(pricing, params.productType, {
    refKind,
  });
}

export async function resolveProductQuote(params: {
  productType: OrderRecord["productType"];
  productRef: string;
  currency: CurrencyCode;
}): Promise<{
  amountEur: number;
  amountXaf: number;
  chargeAmount: number;
  label: string;
  creditsGranted: number;
} | null> {
  const pricing = await getPlatformPricingConfig();
  const base = pricing.products[params.productType];
  if (!base || !base.enabled) {
    return null;
  }

  let amountEur = base.eur;
  let amountXaf = base.xaf;
  let label = base.labelFr;
  let creditsGranted = base.creditsGranted;

  if (params.productType === "program_pack") {
    const program = await getProgramBySlug(params.productRef);
    if (program) {
      amountEur = program.guidePriceEur;
      amountXaf = program.guidePriceXaf;
      label = `Pack Procédure - ${program.name}`;
    } else {
      const opportunity = await getOpportunityBySlug(params.productRef);
      if (!opportunity) {
        return null;
      }
      const oppTariff = pricing.products.opportunity_pack;
      amountEur =
        typeof opportunity.guidePriceEur === "number"
          ? opportunity.guidePriceEur
          : oppTariff.eur;
      amountXaf =
        typeof opportunity.guidePriceXaf === "number"
          ? opportunity.guidePriceXaf
          : oppTariff.xaf;
      creditsGranted = oppTariff.creditsGranted;
      label = `Pack Opportunité - ${opportunity.title}`;
    }
  } else if (params.productType === "opportunity_pack" && params.productRef !== "general") {
    const opportunity = await getOpportunityBySlug(params.productRef);
    if (!opportunity) {
      return null;
    }
    amountEur =
      typeof opportunity.guidePriceEur === "number"
        ? opportunity.guidePriceEur
        : base.eur;
    amountXaf =
      typeof opportunity.guidePriceXaf === "number"
        ? opportunity.guidePriceXaf
        : base.xaf;
    label = `Pack Opportunité - ${opportunity.title}`;
  } else if (params.productType === "job_apply_single" && params.productRef !== "general") {
    const job = await getJobBySlugOrId(params.productRef);
    if (job) {
      label = `Candidature Directe - ${job.title}`;
    }
  } else if (params.productType === "simulator_single" && params.productRef !== "general") {
    const [program, opportunity] = await Promise.all([
      getProgramBySlug(params.productRef),
      getOpportunityBySlug(params.productRef),
    ]);
    if (program) {
      label = `Détail Budget - ${program.name}`;
    } else if (opportunity) {
      label = `Détail Budget - ${opportunity.title}`;
    }
  }

  let chargeAmount = amountEur;
  if (params.currency === "XAF") {
    chargeAmount = amountXaf;
  } else if (params.currency !== "EUR") {
    chargeAmount = convertFromEur(amountEur, params.currency, pricing.exchangeRates);
  }

  return {
    amountEur,
    amountXaf,
    chargeAmount,
    label,
    creditsGranted,
  };
}

async function applyOrderToUser(
  user: UserRecord,
  order: OrderRecord,
  pricing?: PlatformPricingConfig | null
): Promise<UserRecord | null> {
  const remainingFromOrder = Math.max(
    0,
    getGrantedCreditsForProduct(order.productType, pricing) - (order.consumedCredits ?? 0)
  );

  if (
    order.productType === "cv_single" ||
    order.productType === "cv_pro" ||
    order.productType === "expert_review"
  ) {
    return updateUserProfile(user.id, {
      cvCredits: user.cvCredits + remainingFromOrder,
    });
  }

  if (order.productType === "program_pack" || order.productType === "opportunity_pack") {
    const nextSlugs = Array.from(
      new Set([...user.unlockedProgramSlugs, order.productRef])
    );
    return updateUserProfile(user.id, {
      unlockedProgramSlugs: nextSlugs,
      cvCredits: user.cvCredits + remainingFromOrder,
    });
  }

  if (order.productType === "job_apply_single") {
    const nextSlugs = Array.from(
      new Set([...user.unlockedProgramSlugs, `job:${order.productRef}`])
    );
    return updateUserProfile(user.id, {
      unlockedProgramSlugs: nextSlugs,
    });
  }

  if (order.productType === "simulator_single") {
    const nextSlugs = Array.from(
      new Set([...user.unlockedProgramSlugs, `sim:${order.productRef}`])
    );
    return updateUserProfile(user.id, {
      unlockedProgramSlugs: nextSlugs,
    });
  }

  if (order.productType === "monthly_pass" || order.productType === "horizon_pass") {
    return updateUserProfile(user.id, {
      hasAllAccessPass: true,
      cvCredits: user.cvCredits + remainingFromOrder,
    });
  }

  return null;
}

/**
 * Accorde de façon idempotente les droits liés à une commande payée.
 * Ne doit être appelée qu'une seule fois au passage effectif de la commande à `paid`.
 */
export async function grantOrderEntitlements(order: OrderRecord): Promise<boolean> {
  const user = order.userId
    ? await getUserById(order.userId, { bypassCache: true })
    : await getUserByEmail(order.email);

  if (!user) return false;

  if (!order.userId) {
    const claimed = await markOrderClaimedByUser(order.id, user.id);
    if (!claimed) {
      return false;
    }
  }

  const pricing = await getPlatformPricingConfig().catch(() => null);
  await applyOrderToUser(user, order, pricing);
  return true;
}

const CV_ORDER_PRODUCTS = new Set<OrderRecord["productType"]>([
  "cv_single",
  "cv_pro",
  "monthly_pass",
  "horizon_pass",
]);

/**
 * Matérialise et verrouille côté serveur le brouillon de CV joint à une commande payée
 * afin que le visiteur retrouve immédiatement son CV même après F5 ou hors session.
 */
export async function materializeOrderCvDraftIfNeeded(
  orderInput: OrderRecord
): Promise<CvProfileRecord | null> {
  const freshOrder = (await getOrderById(orderInput.id).catch(() => null)) ?? orderInput;
  if (
    freshOrder.status !== "paid" ||
    !freshOrder.draftCvSnapshot ||
    !CV_ORDER_PRODUCTS.has(freshOrder.productType)
  ) {
    return null;
  }

  const existing = await getCvProfileByOrderId(freshOrder.id).catch(() => null);
  if (existing) {
    if (!freshOrder.boundCvProfileId) {
      await bindOrderCvProfile({ orderId: freshOrder.id, cvProfileId: existing.id });
    }
    return existing;
  }

  const pricing = await getPlatformPricingConfig().catch(() => null);
  const maxCredits = getGrantedCreditsForProduct(freshOrder.productType, pricing);
  const isPass =
    freshOrder.productType === "monthly_pass" ||
    freshOrder.productType === "horizon_pass";

  if (!isPass && maxCredits > 0) {
    const consumedOrder = await incrementOrderConsumedCredits(freshOrder.id, maxCredits);
    if (!consumedOrder) {
      for (const delayMs of [0, 150, 300]) {
        if (delayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
        const concurrentProfile = await getCvProfileByOrderId(freshOrder.id).catch(
          () => null
        );
        if (concurrentProfile) return concurrentProfile;
      }
      return null;
    }
    if (freshOrder.userId) {
      await decrementUserCvCredits(freshOrder.userId).catch(() => null);
    }
  }

  const draft = freshOrder.draftCvSnapshot;
  const [targetJob, targetProgram] = await Promise.all([
    draft.targetJobId ? getJobBySlugOrId(draft.targetJobId).catch(() => null) : Promise.resolve(null),
    draft.targetProgramSlug
      ? getProgramBySlug(draft.targetProgramSlug).catch(() => null)
      : Promise.resolve(null),
  ]);

  const generated = buildTailoredCv({
    standardCountry: draft.standardCountry,
    mode: draft.mode,
    templateId: draft.templateId,
    cvLanguage: draft.cvLanguage,
    autoOptimize: draft.autoOptimize,
    fullName: draft.fullName,
    email: draft.email,
    phone: draft.phone,
    location: draft.location,
    headline: draft.headline,
    summary: draft.summary,
    experiences: draft.experiences,
    education: draft.education,
    skills: draft.skills,
    certifications: draft.certifications,
    languages: draft.languages,
    programMeta: draft.programMeta,
    targetJob,
    targetProgram,
  });

  const fingerprint = computeCvUnlockFingerprint({
    standardCountry: draft.standardCountry,
    mode: draft.mode,
    templateId: generated.appliedTemplateId,
    targetJobId: draft.targetJobId,
    targetProgramSlug: draft.targetProgramSlug,
    cvLanguage: generated.language,
    fullName: draft.fullName,
    email: draft.email,
    phone: draft.phone,
    location: draft.location,
    headline: draft.headline,
    summary: draft.summary,
    experiences: draft.experiences,
    education: draft.education,
    skills: draft.skills,
    certifications: draft.certifications,
    languages: draft.languages,
    programMeta: draft.programMeta,
  });

  const identitySignature = computeCvIdentitySignature({
    standardCountry: draft.standardCountry,
    fullName: draft.fullName,
    email: draft.email,
    phone: draft.phone,
  });

  const nowIso = new Date().toISOString();
  const profile: CvProfileRecord = {
    id: `cv-ord-${freshOrder.id}`,
    userId: freshOrder.userId ?? null,
    orderId: freshOrder.id,
    title: targetJob
      ? `CV ${draft.standardCountry.toUpperCase()} · ${targetJob.title}`
      : targetProgram
        ? `CV ${draft.standardCountry.toUpperCase()} · ${targetProgram.name}`
        : `CV Format ${draft.standardCountry.toUpperCase()}`,
    standardCountry: draft.standardCountry,
    mode: draft.mode ?? "free",
    templateId: generated.appliedTemplateId,
    accentColor: draft.accentColor ?? "navy",
    cvLanguage: generated.language,
    targetPages: draft.targetPages ?? 1,
    targetJobId: targetJob?.id ?? draft.targetJobId ?? null,
    targetJobTitle: targetJob?.title ?? targetProgram?.name ?? null,
    targetProgramSlug: targetProgram?.slug ?? draft.targetProgramSlug ?? null,
    atsScore: generated.atsScore,
    fullName: draft.fullName,
    email: draft.email,
    phone: draft.phone,
    location: draft.location,
    headline: generated.optimizedHeadline,
    summary: generated.optimizedSummary,
    experiences: generated.optimizedExperiences,
    education: draft.education,
    skills: generated.prioritizedSkills,
    certifications: draft.certifications ?? [],
    languages: draft.languages,
    programMeta: draft.programMeta,
    showReferencesFooter: draft.showReferencesFooter ?? true,
    coverLetter: generated.coverLetter,
    isPaidExport: true,
    fingerprint,
    identitySignature,
    guestAccessHash: freshOrder.checkoutNonceHash ?? null,
    revisionsUsed: 0,
    isLocked: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await saveCvProfile(profile);
  await bindOrderCvProfile({ orderId: freshOrder.id, cvProfileId: profile.id });
  return profile;
}

/**
 * Rattache automatiquement les achats et CV payés en mode invité
 * (par adresse e-mail ou jetons de ce navigateur) lorsqu'un utilisateur confirme
 * son e-mail ou se connecte.
 */
export async function claimPaidOrdersForUser(
  user: UserRecord,
  browserContext?: { refs?: string[]; guestHashes?: string[] }
): Promise<UserRecord> {
  const browserRefs = browserContext?.refs ?? [];
  const browserHashes = browserContext?.guestHashes ?? [];

  const [emailUnclaimed, refOrders, hashOrders] = await Promise.all([
    listUnclaimedPaidOrdersByEmail(user.email),
    browserRefs.length > 0
      ? listPaidOrdersByReferenceCodes(browserRefs).catch(() => [])
      : Promise.resolve([]),
    browserHashes.length > 0
      ? listPaidOrdersByCheckoutNonceHashes(browserHashes).catch(() => [])
      : Promise.resolve([]),
  ]);

  const unclaimedMap = new Map<string, OrderRecord>();
  for (const o of [...emailUnclaimed, ...refOrders, ...hashOrders]) {
    if (!o.userId && o.status === "paid") {
      unclaimedMap.set(o.id, o);
    }
  }

  const unclaimed = Array.from(unclaimedMap.values());
  const pricing = await getPlatformPricingConfig().catch(() => null);
  let current = user;
  const claimedOrderIds: string[] = [];

  for (const order of unclaimed) {
    const claimed = await markOrderClaimedByUser(order.id, current.id);
    if (!claimed) continue;
    claimedOrderIds.push(order.id);
    const updated = await applyOrderToUser(current, order, pricing);
    if (updated) {
      current = updated;
    }
  }

  if (claimedOrderIds.length > 0 || browserHashes.length > 0) {
    await claimGuestCvProfilesForUser({
      userId: current.id,
      orderIds: claimedOrderIds,
      guestHashes: browserHashes,
    }).catch(() => 0);
  }

  return current;
}
