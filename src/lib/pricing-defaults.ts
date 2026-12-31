import { DEFAULT_EUR_TO_RATES, convertFromEur } from "@/lib/currency";
import {
  cloneDefaultPremiumActions,
  isProductRedundantForFreeActions,
  normalizePremiumActions,
} from "@/lib/premium-actions";
import type {
  ExchangeRatesConfig,
  PlatformPricingConfig,
  ProductTariffConfig,
  TariffProductKey,
} from "@/types/domain";

export const DEFAULT_PRODUCT_TARIFFS: Record<TariffProductKey, ProductTariffConfig> = {
  cv_single: {
    key: "cv_single",
    eur: 3,
    xaf: 2000,
    creditsGranted: 1,
    durationMonths: null,
    enabled: true,
    labelFr: "CV Unique à l'acte (1 CV + lettre)",
    labelEn: "Single Resume Pay-Per-Use (1 CV + letter)",
    badgeFr: "Paiement à l'acte",
    badgeEn: "Pay once, 1 CV",
    summaryFr:
      "Débloque uniquement ton CV actuel (PDF haute qualité sans filigrane + lettre de motivation), sans abonnement.",
    summaryEn:
      "Unlocks only your current resume (clean print-ready PDF + cover letter), with no subscription.",
  },
  cv_pro: {
    key: "cv_pro",
    eur: 8,
    xaf: 4900,
    creditsGranted: 10,
    durationMonths: null,
    enabled: true,
    labelFr: "Pass CV Pro",
    labelEn: "Resume Pro Pass",
    badgeFr: "Pack 10 CV",
    badgeEn: "10-CV Pack",
    summaryFr:
      "Générations de 10 CV adaptés à chaque pays et à chaque offre d'emploi + lettres + candidatures directes.",
    summaryEn:
      "10 country-standard ATS resume generations, tailored cover letters, and direct applications.",
  },
  job_apply_single: {
    key: "job_apply_single",
    eur: 2,
    xaf: 1500,
    creditsGranted: 0,
    durationMonths: null,
    enabled: true,
    labelFr: "Candidature Directe Unique (1 offre)",
    labelEn: "Single Direct Application (1 job)",
    badgeFr: "Paiement à l'acte",
    badgeEn: "One-time action",
    summaryFr:
      "Envoie ton dossier et ton CV structuré directement au recruteur pour cette offre d'emploi uniquement.",
    summaryEn:
      "Sends your tailored application and resume directly to the recruiter for this specific job only.",
  },
  simulator_single: {
    key: "simulator_single",
    eur: 2,
    xaf: 1500,
    creditsGranted: 0,
    durationMonths: null,
    enabled: true,
    labelFr: "Détail Budget Unique (1 simulation)",
    labelEn: "Single Cost Breakdown (1 pathway)",
    badgeFr: "Paiement à l'acte",
    badgeEn: "One-time breakdown",
    summaryFr:
      "Débloque la ventilation poste par poste (visa, billets, équivalences, preuve de fonds) de cette simulation.",
    summaryEn:
      "Unlocks the line-by-line cost breakdown (visa fees, flight, assessments, proof of funds) for this pathway.",
  },
  monthly_pass: {
    key: "monthly_pass",
    eur: 19,
    xaf: 12500,
    creditsGranted: 30,
    durationMonths: 1,
    enabled: true,
    labelFr: "Abonnement Mensuel Tout-Accès",
    labelEn: "Monthly All-Access Subscription",
    badgeFr: "1 mois illimité",
    badgeEn: "1-Month All-Access",
    summaryFr:
      "Accès complet pendant 1 mois : CV et candidatures directes, procédures guidées, simulateur et auto-suivi.",
    summaryEn:
      "Full 1-month access to resume exports, direct job applications, guided visa checklists, and cost breakdowns.",
  },
  horizon_pass: {
    key: "horizon_pass",
    eur: 39,
    xaf: 24900,
    creditsGranted: 20,
    durationMonths: 3,
    enabled: true,
    labelFr: "Pass Horizon Tout-Accès",
    labelEn: "Horizon All-Access Pass",
    badgeFr: "Le plus rentable",
    badgeEn: "Best value",
    summaryFr:
      "Débloque TOUS les pays et TOUTES les procédures guidées + crédits CV ciblés.",
    summaryEn:
      "Unlocks ALL countries and ALL guided visa checklists plus tailored resume credits.",
  },
  expert_review: {
    key: "expert_review",
    eur: 79,
    xaf: 49000,
    creditsGranted: 5,
    durationMonths: null,
    enabled: true,
    labelFr: "Vérification Express Conseiller",
    labelEn: "Advisor Express File Review",
    badgeFr: "Accompagnement humain",
    badgeEn: "Human specialist check",
    summaryFr:
      "Relecture complète de votre CV + vérification de cohérence de votre dossier avant dépôt.",
    summaryEn:
      "Comprehensive resume overhaul plus document consistency audit before embassy filing.",
  },
  program_pack: {
    key: "program_pack",
    eur: 25,
    xaf: 14900,
    creditsGranted: 2,
    durationMonths: null,
    enabled: true,
    labelFr: "Pack Procédure Guidée Pays",
    labelEn: "Guided Country Procedure Pack",
    badgeFr: "Par programme officiel",
    badgeEn: "Per official pathway",
    summaryFr:
      "Débloque toutes les étapes, modèles de lettres officielles et suivi d'un programme pays.",
    summaryEn:
      "Unlocks every checklist step, official letter templates, and tracking for one country pathway.",
  },
  opportunity_pack: {
    key: "opportunity_pack",
    eur: 15,
    xaf: 9900,
    creditsGranted: 2,
    durationMonths: null,
    enabled: true,
    labelFr: "Pack Opportunité (Études, Bourses, Visiteur, Affaires)",
    labelEn: "Opportunity Pack (Study, Scholarships, Visitor, Business)",
    badgeFr: "Par parcours d'opportunité",
    badgeEn: "Per opportunity track",
    summaryFr:
      "Débloque l'auto-suivi complet, les modèles de lettres et les crédits CV d'une opportunité.",
    summaryEn:
      "Unlocks full auto-tracking, official letter templates, and resume credits for one opportunity.",
  },
};

export const DEFAULT_PLATFORM_PRICING: PlatformPricingConfig = {
  id: "default",
  products: DEFAULT_PRODUCT_TARIFFS,
  exchangeRates: { ...DEFAULT_EUR_TO_RATES },
  premiumActions: cloneDefaultPremiumActions(),
  updatedBy: null,
  updatedAt: "2026-12-17T00:00:00.000Z",
};

export function cloneDefaultPlatformPricing(): PlatformPricingConfig {
  return {
    id: "default",
    products: {
      cv_single: { ...DEFAULT_PRODUCT_TARIFFS.cv_single },
      cv_pro: { ...DEFAULT_PRODUCT_TARIFFS.cv_pro },
      job_apply_single: { ...DEFAULT_PRODUCT_TARIFFS.job_apply_single },
      simulator_single: { ...DEFAULT_PRODUCT_TARIFFS.simulator_single },
      monthly_pass: { ...DEFAULT_PRODUCT_TARIFFS.monthly_pass },
      horizon_pass: { ...DEFAULT_PRODUCT_TARIFFS.horizon_pass },
      expert_review: { ...DEFAULT_PRODUCT_TARIFFS.expert_review },
      program_pack: { ...DEFAULT_PRODUCT_TARIFFS.program_pack },
      opportunity_pack: { ...DEFAULT_PRODUCT_TARIFFS.opportunity_pack },
    },
    exchangeRates: { ...DEFAULT_EUR_TO_RATES },
    premiumActions: cloneDefaultPremiumActions(),
    updatedBy: null,
    updatedAt: DEFAULT_PLATFORM_PRICING.updatedAt,
  };
}

export function normalizePricingConfig(
  raw?: Partial<{
    id: string;
    products: Partial<Record<TariffProductKey, Partial<ProductTariffConfig>>>;
    exchangeRates: Partial<ExchangeRatesConfig>;
    premiumActions: unknown;
    updatedBy: string | null;
    updatedAt: string;
  }> | null
): PlatformPricingConfig {
  const base = cloneDefaultPlatformPricing();
  if (!raw) return base;

  const keys: TariffProductKey[] = [
    "cv_single",
    "cv_pro",
    "job_apply_single",
    "simulator_single",
    "monthly_pass",
    "horizon_pass",
    "expert_review",
    "program_pack",
    "opportunity_pack",
  ];

  for (const key of keys) {
    const incoming = raw.products?.[key];
    if (!incoming) continue;
    const def = base.products[key];
    base.products[key] = {
      key,
      eur:
        typeof incoming.eur === "number" && Number.isFinite(incoming.eur) && incoming.eur >= 0
          ? Math.round(incoming.eur)
          : def.eur,
      xaf:
        typeof incoming.xaf === "number" && Number.isFinite(incoming.xaf) && incoming.xaf >= 0
          ? Math.round(incoming.xaf)
          : def.xaf,
      creditsGranted:
        typeof incoming.creditsGranted === "number" &&
        Number.isFinite(incoming.creditsGranted) &&
        incoming.creditsGranted >= 0
          ? Math.round(incoming.creditsGranted)
          : def.creditsGranted,
      durationMonths:
        incoming.durationMonths === null
          ? null
          : typeof incoming.durationMonths === "number" &&
              Number.isFinite(incoming.durationMonths) &&
              incoming.durationMonths >= 1
            ? Math.round(incoming.durationMonths)
            : def.durationMonths ?? null,
      enabled: typeof incoming.enabled === "boolean" ? incoming.enabled : def.enabled,
      labelFr:
        typeof incoming.labelFr === "string" && incoming.labelFr.trim()
          ? incoming.labelFr.trim()
          : def.labelFr,
      labelEn:
        typeof incoming.labelEn === "string" && incoming.labelEn.trim()
          ? incoming.labelEn.trim()
          : def.labelEn,
      badgeFr:
        typeof incoming.badgeFr === "string" && incoming.badgeFr.trim()
          ? incoming.badgeFr.trim()
          : def.badgeFr,
      badgeEn:
        typeof incoming.badgeEn === "string" && incoming.badgeEn.trim()
          ? incoming.badgeEn.trim()
          : def.badgeEn,
      summaryFr:
        typeof incoming.summaryFr === "string" && incoming.summaryFr.trim()
          ? incoming.summaryFr.trim()
          : def.summaryFr,
      summaryEn:
        typeof incoming.summaryEn === "string" && incoming.summaryEn.trim()
          ? incoming.summaryEn.trim()
          : def.summaryEn,
    };
  }

  base.exchangeRates = {
    EUR: 1,
    XAF:
      typeof raw.exchangeRates?.XAF === "number" && raw.exchangeRates.XAF > 0
        ? raw.exchangeRates.XAF
        : base.exchangeRates.XAF,
    CAD:
      typeof raw.exchangeRates?.CAD === "number" && raw.exchangeRates.CAD > 0
        ? raw.exchangeRates.CAD
        : base.exchangeRates.CAD,
    USD:
      typeof raw.exchangeRates?.USD === "number" && raw.exchangeRates.USD > 0
        ? raw.exchangeRates.USD
        : base.exchangeRates.USD,
  };

  base.premiumActions = normalizePremiumActions(raw.premiumActions);
  base.updatedBy = raw.updatedBy ?? null;
  base.updatedAt = raw.updatedAt ?? base.updatedAt;
  return base;
}

export function getStartingPriceEur(pricing: PlatformPricingConfig): {
  eur: number;
  xaf: number;
} {
  const candidates = [
    pricing.products.job_apply_single,
    pricing.products.simulator_single,
    pricing.products.cv_single,
    pricing.products.cv_pro,
    pricing.products.opportunity_pack,
    pricing.products.monthly_pass,
    pricing.products.program_pack,
    pricing.products.horizon_pass,
    pricing.products.expert_review,
  ].filter(
    (p) => p.enabled && p.eur > 0 && isProductRedundantForFreeActions(pricing, p.key) === null
  );

  if (candidates.length === 0) {
    return { eur: pricing.products.cv_pro.eur, xaf: pricing.products.cv_pro.xaf };
  }
  const min = candidates.reduce((best, curr) => (curr.eur < best.eur ? curr : best), candidates[0]);
  return { eur: min.eur, xaf: min.xaf };
}

export function computeSuggestedXaf(
  eur: number,
  xafRate: number = DEFAULT_EUR_TO_RATES.XAF
): number {
  return convertFromEur(eur, "XAF", { XAF: xafRate });
}
