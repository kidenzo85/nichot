import {
  getProgramBySlug,
  getUserByEmail,
  getUserById,
  updateUserProfile,
} from "@/db/repository";
import { convertFromEur } from "@/lib/currency";
import type { CurrencyCode, OrderRecord } from "@/types/domain";

export const PRODUCT_PRICING: Record<
  OrderRecord["productType"],
  { eur: number; xaf: number; labelFr: string; labelEn: string }
> = {
  cv_pro: {
    eur: 8,
    xaf: 4900,
    labelFr: "Pass CV Pro (10 exports ATS + lettres)",
    labelEn: "Resume Pro Pass (10 ATS exports + letters)",
  },
  program_pack: {
    eur: 25,
    xaf: 14900,
    labelFr: "Pack Procédure Guidée Pays",
    labelEn: "Guided Country Procedure Pack",
  },
  horizon_pass: {
    eur: 39,
    xaf: 24900,
    labelFr: "Pass Horizon Tout-Accès (3 mois)",
    labelEn: "Horizon All-Access Pass (3 months)",
  },
  expert_review: {
    eur: 79,
    xaf: 49000,
    labelFr: "Vérification Express Dossier & CV",
    labelEn: "Advisor Express File & Resume Review",
  },
};

export async function resolveProductQuote(params: {
  productType: OrderRecord["productType"];
  productRef: string;
  currency: CurrencyCode;
}): Promise<{
  amountEur: number;
  amountXaf: number;
  chargeAmount: number;
  label: string;
} | null> {
  const base = PRODUCT_PRICING[params.productType];
  let amountEur = base.eur;
  let amountXaf = base.xaf;
  let label = base.labelFr;

  if (params.productType === "program_pack") {
    const program = await getProgramBySlug(params.productRef);
    if (!program) {
      return null;
    }
    amountEur = program.guidePriceEur;
    amountXaf = program.guidePriceXaf;
    label = `Pack Procédure — ${program.name}`;
  }

  let chargeAmount = amountEur;
  if (params.currency === "XAF") {
    chargeAmount = amountXaf;
  } else if (params.currency !== "EUR") {
    chargeAmount = convertFromEur(amountEur, params.currency);
  }

  return {
    amountEur,
    amountXaf,
    chargeAmount,
    label,
  };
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

  if (order.productType === "cv_pro") {
    await updateUserProfile(user.id, {
      cvCredits: user.cvCredits + 10,
    });
    return true;
  }

  if (order.productType === "program_pack") {
    const nextSlugs = Array.from(
      new Set([...user.unlockedProgramSlugs, order.productRef])
    );
    await updateUserProfile(user.id, {
      unlockedProgramSlugs: nextSlugs,
      cvCredits: user.cvCredits + 2,
    });
    return true;
  }

  if (order.productType === "horizon_pass") {
    await updateUserProfile(user.id, {
      hasAllAccessPass: true,
      cvCredits: user.cvCredits + 20,
    });
    return true;
  }

  if (order.productType === "expert_review") {
    await updateUserProfile(user.id, {
      cvCredits: user.cvCredits + 5,
    });
    return true;
  }

  return false;
}
