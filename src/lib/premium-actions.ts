import type {
  PlatformPricingConfig,
  PremiumActionKey,
  PremiumActionSetting,
  PremiumActionsConfig,
  TariffProductKey,
} from "@/types/domain";

export const PREMIUM_ACTION_KEYS: PremiumActionKey[] = [
  "cv_export",
  "job_apply",
  "simulator_breakdown",
  "program_guides",
  "opportunity_guides",
];

export interface PremiumActionMeta {
  key: PremiumActionKey;
  labelFr: string;
  labelEn: string;
  descriptionFr: string;
  descriptionEn: string;
  productKeys: TariffProductKey[];
}

export const PREMIUM_ACTION_META: Record<PremiumActionKey, PremiumActionMeta> = {
  cv_export: {
    key: "cv_export",
    labelFr: "Export CV propre + lettre",
    labelEn: "Clean CV export + cover letter",
    descriptionFr:
      "Téléchargement du CV PDF haute qualité sans filigrane et lettre de motivation adaptée au pays cible.",
    descriptionEn:
      "Clean print-ready PDF resume download without watermark plus country-adapted cover letter.",
    productKeys: ["cv_single", "cv_pro"],
  },
  job_apply: {
    key: "job_apply",
    labelFr: "Candidature directe",
    labelEn: "Direct job application",
    descriptionFr:
      "Envoi du dossier et du CV structuré directement à l'adresse email du recruteur depuis la plateforme.",
    descriptionEn:
      "Direct submission of the tailored resume and application email to the recruiter from the platform.",
    productKeys: ["job_apply_single", "cv_pro"],
  },
  simulator_breakdown: {
    key: "simulator_breakdown",
    labelFr: "Détail budget simulateur",
    labelEn: "Cost calculator breakdown",
    descriptionFr:
      "Affichage de la ventilation poste par poste (visa, tests, équivalences, billets, preuve de fonds).",
    descriptionEn:
      "Line-by-line cost breakdown (visa fees, language exams, evaluations, flights, proof of funds).",
    productKeys: ["simulator_single"],
  },
  program_guides: {
    key: "program_guides",
    labelFr: "Procédures guidées pays",
    labelEn: "Guided country procedures",
    descriptionFr:
      "Accès global à toutes les checklists officielles, modèles de lettres et suivi de dossier des programmes pays.",
    descriptionEn:
      "Global access to all official checklists, letter templates, and dossier tracking for country pathways.",
    productKeys: ["program_pack"],
  },
  opportunity_guides: {
    key: "opportunity_guides",
    labelFr: "Packs opportunités",
    labelEn: "Opportunity packs",
    descriptionFr:
      "Accès global à l'auto-suivi complet et aux modèles de lettres des bourses, études, visa visiteur et affaires.",
    descriptionEn:
      "Global access to full tracking and letter templates for scholarships, study, visitor, and business tracks.",
    productKeys: ["opportunity_pack"],
  },
};

export function cloneDefaultPremiumActions(): PremiumActionsConfig {
  const build = (key: PremiumActionKey): PremiumActionSetting => ({
    key,
    isPremium: true,
    updatedAt: null,
    updatedBy: null,
  });

  return {
    cv_export: build("cv_export"),
    job_apply: build("job_apply"),
    simulator_breakdown: build("simulator_breakdown"),
    program_guides: build("program_guides"),
    opportunity_guides: build("opportunity_guides"),
  };
}

export function normalizePremiumActions(raw: unknown): PremiumActionsConfig {
  const base = cloneDefaultPremiumActions();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return base;
  }

  const record = raw as Record<string, unknown>;
  for (const key of PREMIUM_ACTION_KEYS) {
    const incoming = record[key];
    if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
      continue;
    }
    const entry = incoming as Record<string, unknown>;
    base[key] = {
      key,
      isPremium: typeof entry.isPremium === "boolean" ? entry.isPremium : true,
      updatedAt:
        typeof entry.updatedAt === "string" && entry.updatedAt.trim()
          ? entry.updatedAt.trim()
          : null,
      updatedBy:
        typeof entry.updatedBy === "string" && entry.updatedBy.trim()
          ? entry.updatedBy.trim()
          : null,
    };
  }

  return base;
}

export function isPremiumActionFree(
  pricing: Pick<PlatformPricingConfig, "premiumActions"> | null | undefined,
  key: PremiumActionKey
): boolean {
  return pricing?.premiumActions?.[key]?.isPremium === false;
}

export function getFreePremiumActions(
  pricing: Pick<PlatformPricingConfig, "premiumActions"> | null | undefined
): PremiumActionKey[] {
  return PREMIUM_ACTION_KEYS.filter((key) => isPremiumActionFree(pricing, key));
}

export function isProductRedundantForFreeActions(
  pricing: Pick<PlatformPricingConfig, "premiumActions"> | null | undefined,
  productKey: TariffProductKey,
  opts?: { refKind?: "program" | "opportunity" }
): PremiumActionKey | null {
  if (!pricing?.premiumActions) return null;

  switch (productKey) {
    case "cv_single":
      return isPremiumActionFree(pricing, "cv_export") ? "cv_export" : null;
    case "cv_pro":
      return isPremiumActionFree(pricing, "cv_export") &&
        isPremiumActionFree(pricing, "job_apply")
        ? "cv_export"
        : null;
    case "job_apply_single":
      return isPremiumActionFree(pricing, "job_apply") ? "job_apply" : null;
    case "simulator_single":
      return isPremiumActionFree(pricing, "simulator_breakdown")
        ? "simulator_breakdown"
        : null;
    case "program_pack":
      if (opts?.refKind === "opportunity") {
        return isPremiumActionFree(pricing, "opportunity_guides")
          ? "opportunity_guides"
          : null;
      }
      return isPremiumActionFree(pricing, "program_guides")
        ? "program_guides"
        : null;
    case "opportunity_pack":
      return isPremiumActionFree(pricing, "opportunity_guides")
        ? "opportunity_guides"
        : null;
    case "monthly_pass":
    case "horizon_pass":
    case "expert_review":
    default:
      return null;
  }
}

export function isGuideFreeForViewer(
  item: {
    isPaidGuide?: boolean;
    guidePriceEur?: number | null;
    guidePriceXaf?: number | null;
  },
  kind: "program" | "opportunity",
  pricing: Pick<PlatformPricingConfig, "premiumActions"> | null | undefined
): boolean {
  if (item.isPaidGuide === false) return true;
  if (item.guidePriceEur === 0 && item.guidePriceXaf === 0) return true;
  const actionKey: PremiumActionKey =
    kind === "program" ? "program_guides" : "opportunity_guides";
  return isPremiumActionFree(pricing, actionKey);
}
