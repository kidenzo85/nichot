import type { Locale } from "@/lib/i18n/config";
import type {
  FaqItem,
  OpportunityCategory,
  OpportunityRecord,
  ProgramStep,
} from "@/types/domain";

export interface LocalizedOpportunity {
  id: string;
  slug: string;
  countrySlug: string;
  category: OpportunityCategory;
  status: OpportunityRecord["status"];
  title: string;
  shortSummary: string;
  fundingOrBudgetLabel: string;
  estimatedCostEur: number;
  intakeWindowLabel: string;
  processingTimeLabel: string;
  eligibilityCriteria: string[];
  requiredDocuments: string[];
  arrivalSupportNote: string;
  steps: ProgramStep[];
  faq: FaqItem[];
  officialUrl: string;
  sourceName: string;
  seoTitle: string;
  seoDescription: string;
  isFeatured: boolean;
  syncedAt: string;
  updatedAt: string;
}

export function localizeOpportunity(
  opp: OpportunityRecord,
  locale: Locale = "fr"
): LocalizedOpportunity {
  const isEn = locale === "en";
  return {
    id: opp.id,
    slug: opp.slug,
    countrySlug: opp.countrySlug,
    category: opp.category,
    status: opp.status,
    title: isEn ? opp.titleEn : opp.title,
    shortSummary: isEn ? opp.shortSummaryEn : opp.shortSummary,
    fundingOrBudgetLabel: isEn ? opp.fundingOrBudgetLabelEn : opp.fundingOrBudgetLabel,
    estimatedCostEur: opp.estimatedCostEur,
    intakeWindowLabel: isEn ? opp.intakeWindowLabelEn : opp.intakeWindowLabel,
    processingTimeLabel: isEn ? opp.processingTimeLabelEn : opp.processingTimeLabel,
    eligibilityCriteria: isEn ? opp.eligibilityCriteriaEn : opp.eligibilityCriteria,
    requiredDocuments: isEn ? opp.requiredDocumentsEn : opp.requiredDocuments,
    arrivalSupportNote: isEn ? opp.arrivalSupportNoteEn : opp.arrivalSupportNote,
    steps: isEn ? opp.stepsEn : opp.steps,
    faq: isEn ? opp.faqEn : opp.faq,
    officialUrl: opp.officialUrl,
    sourceName: opp.sourceName,
    seoTitle: isEn ? opp.seoTitleEn : opp.seoTitle,
    seoDescription: isEn ? opp.seoDescriptionEn : opp.seoDescription,
    isFeatured: opp.isFeatured,
    syncedAt: opp.syncedAt,
    updatedAt: opp.updatedAt,
  };
}

export function localizeOpportunities(
  items: OpportunityRecord[],
  locale: Locale = "fr"
): LocalizedOpportunity[] {
  return items.map((o) => localizeOpportunity(o, locale));
}

export function getOpportunityCategoryMeta(
  category: OpportunityCategory,
  locale: Locale = "fr"
): { label: string; shortLabel: string; badgeClass: string } {
  const isEn = locale === "en";
  switch (category) {
    case "etudes":
      return {
        label: isEn ? "Study Abroad" : "Études à l'étranger",
        shortLabel: isEn ? "Study" : "Études",
        badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
      };
    case "bourse":
      return {
        label: isEn ? "Scholarships" : "Bourses d'études",
        shortLabel: isEn ? "Scholarships" : "Bourses",
        badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
      };
    case "visiteur":
      return {
        label: isEn ? "Visitor & Discovery" : "Visa Visiteur",
        shortLabel: isEn ? "Visitor" : "Visiteur",
        badgeClass: "bg-teal-50 text-[#0F766E] border-teal-200",
      };
    case "affaires":
      return {
        label: isEn ? "Business & Trade" : "Visa d'Affaires",
        shortLabel: isEn ? "Business" : "Affaires",
        badgeClass: "bg-blue-50 text-[#1D4ED8] border-blue-200",
      };
  }
}
