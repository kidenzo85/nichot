import {
  getOpportunityBySlug,
  getPlatformPricingConfig,
  getProgramBySlug,
  getUserByEmail,
  getUserById,
  listUnclaimedPaidOrdersByEmail,
  markOrderClaimedByUser,
  updateUserProfile,
} from "@/db/repository";
import { convertFromEur } from "@/lib/currency";
import { DEFAULT_PRODUCT_TARIFFS } from "@/lib/pricing-defaults";
import type {
  CurrencyCode,
  OrderRecord,
  PlatformPricingConfig,
  UserRecord,
} from "@/types/domain";

export const PRODUCT_PRICING: Record<
  OrderRecord["productType"],
  { eur: number; xaf: number; labelFr: string; labelEn: string }
> = {
  cv_pro: {
    eur: DEFAULT_PRODUCT_TARIFFS.cv_pro.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.cv_pro.xaf,
    labelFr: "Pass CV Pro (10 exports ATS + lettres)",
    labelEn: "Resume Pro Pass (10 ATS exports + letters)",
  },
  program_pack: {
    eur: DEFAULT_PRODUCT_TARIFFS.program_pack.eur,
    xaf: DEFAULT_PRODUCT_TARIFFS.program_pack.xaf,
    labelFr: DEFAULT_PRODUCT_TARIFFS.program_pack.labelFr,
    labelEn: DEFAULT_PRODUCT_TARIFFS.program_pack.labelEn,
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
  switch (productType) {
    case "cv_pro":
      return DEFAULT_PRODUCT_TARIFFS.cv_pro.creditsGranted;
    case "program_pack":
      return DEFAULT_PRODUCT_TARIFFS.program_pack.creditsGranted;
    case "horizon_pass":
      return DEFAULT_PRODUCT_TARIFFS.horizon_pass.creditsGranted;
    case "expert_review":
      return DEFAULT_PRODUCT_TARIFFS.expert_review.creditsGranted;
  }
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
      label = `Pack Procédure — ${program.name}`;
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
      label = `Pack Opportunité — ${opportunity.title}`;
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

  if (order.productType === "cv_pro" || order.productType === "expert_review") {
    return updateUserProfile(user.id, {
      cvCredits: user.cvCredits + remainingFromOrder,
    });
  }

  if (order.productType === "program_pack") {
    const nextSlugs = Array.from(
      new Set([...user.unlockedProgramSlugs, order.productRef])
    );
    return updateUserProfile(user.id, {
      unlockedProgramSlugs: nextSlugs,
      cvCredits: user.cvCredits + remainingFromOrder,
    });
  }

  if (order.productType === "horizon_pass") {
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

/**
 * Rattache automatiquement les achats payés en mode invité (même adresse e-mail)
 * lorsqu'un utilisateur confirme son e-mail ou se connecte.
 */
export async function claimPaidOrdersForUser(
  user: UserRecord
): Promise<UserRecord> {
  const unclaimed = await listUnclaimedPaidOrdersByEmail(user.email);
  if (unclaimed.length === 0) return user;

  const pricing = await getPlatformPricingConfig().catch(() => null);
  let current = user;
  for (const order of unclaimed) {
    const claimed = await markOrderClaimedByUser(order.id, current.id);
    if (!claimed) continue;
    const updated = await applyOrderToUser(current, order, pricing);
    if (updated) {
      current = updated;
    }
  }
  return current;
}
