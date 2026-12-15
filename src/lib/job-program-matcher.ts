import type { Locale } from "@/lib/i18n/config";
import type { JobRecord } from "@/types/domain";

const DEFAULT_JOB_VALIDITY_DAYS = 30;
const EXPIRING_SOON_DAYS = 5;

export interface ProgramMetaSummary {
  slug: string;
  labelFr: string;
  labelEn: string;
}

export const PROGRAM_META_BY_SLUG: Record<string, ProgramMetaSummary> = {
  "canada-entree-express": {
    slug: "canada-entree-express",
    labelFr: "Entrée Express",
    labelEn: "Express Entry",
  },
  "canada-contrat-travail-eimt": {
    slug: "canada-contrat-travail-eimt",
    labelFr: "Contrat / Mobilité Francophone",
    labelEn: "Work Permit / Francophone Mobility",
  },
  "canada-arrima-quebec": {
    slug: "canada-arrima-quebec",
    labelFr: "Arrima Québec",
    labelEn: "Quebec Arrima",
  },
  "lituanie-permis-travail-migris": {
    slug: "lituanie-permis-travail-migris",
    labelFr: "Permis MIGRIS / Carte Bleue",
    labelEn: "MIGRIS / EU Blue Card",
  },
  "france-passeport-talent": {
    slug: "france-passeport-talent",
    labelFr: "Passeport Talent",
    labelEn: "Talent Passport",
  },
  "allemagne-chancenkarte": {
    slug: "allemagne-chancenkarte",
    labelFr: "Chancenkarte / Carte Bleue",
    labelEn: "Opportunity Card / Blue Card",
  },
  "royaume-uni-skilled-worker": {
    slug: "royaume-uni-skilled-worker",
    labelFr: "Skilled Worker / Health & Care",
    labelEn: "Skilled Worker / Health & Care",
  },
  "australie-skills-in-demand-482": {
    slug: "australie-skills-in-demand-482",
    labelFr: "Visa 482 Skills in Demand",
    labelEn: "482 Skills in Demand",
  },
  "portugal-visa-recherche-emploi": {
    slug: "portugal-visa-recherche-emploi",
    labelFr: "Visa Recherche / D3",
    labelEn: "Job Seeker / D3 Visa",
  },
  "nouvelle-zelande-aewv": {
    slug: "nouvelle-zelande-aewv",
    labelFr: "Visa AEWV / Green List",
    labelEn: "AEWV / Green List",
  },
  "usa-visa-h1b-eb3": {
    slug: "usa-visa-h1b-eb3",
    labelFr: "Visa H-1B / EB-3",
    labelEn: "H-1B / EB-3 Visa",
  },
  "espagne-carte-bleue-nomade": {
    slug: "espagne-carte-bleue-nomade",
    labelFr: "Carte Bleue / Visa Nomade",
    labelEn: "EU Blue Card / Nomad Visa",
  },
  "pays-bas-kennismigrant": {
    slug: "pays-bas-kennismigrant",
    labelFr: "Permis Kennismigrant IND",
    labelEn: "Highly Skilled Migrant",
  },
  "irlande-critical-skills": {
    slug: "irlande-critical-skills",
    labelFr: "Critical Skills Permit",
    labelEn: "Critical Skills Permit",
  },
  "suisse-permis-b": {
    slug: "suisse-permis-b",
    labelFr: "Permis B Qualifié",
    labelEn: "Swiss Work Permit B",
  },
  "belgique-permis-unique": {
    slug: "belgique-permis-unique",
    labelFr: "Permis Unique / Carte Bleue",
    labelEn: "Single Permit / Blue Card",
  },
  "luxembourg-carte-bleue": {
    slug: "luxembourg-carte-bleue",
    labelFr: "Carte Bleue UE Luxembourg",
    labelEn: "Luxembourg EU Blue Card",
  },
  "emirats-visa-travail-green-visa": {
    slug: "emirats-visa-travail-green-visa",
    labelFr: "Visa Résidence / Green Visa",
    labelEn: "Work / Green Visa",
  },
  "chine-visa-z-permis-travail": {
    slug: "chine-visa-z-permis-travail",
    labelFr: "Visa Z Travail",
    labelEn: "China Z Visa",
  },
  "russie-specialiste-hqs-vks": {
    slug: "russie-specialiste-hqs-vks",
    labelFr: "Statut HQS / ВКС",
    labelEn: "Russia HQS Visa",
  },
};

export function getProgramBadgeLabel(slug: string, locale: Locale = "fr"): string {
  const meta = PROGRAM_META_BY_SLUG[slug];
  if (!meta) return slug;
  return locale === "en" ? meta.labelEn : meta.labelFr;
}

/**
 * Associe automatiquement une offre d'emploi aux programmes officiels
 * d'immigration compatibles selon le pays, la ville, le secteur et la langue.
 */
export function inferEligibleProgramSlugs(
  job: Pick<
    JobRecord,
    "countrySlug" | "title" | "city" | "sector" | "description" | "languages" | "jobScope"
  >
): string[] {
  if (job.jobScope === "local") {
    return [];
  }

  const hay = `${job.title} ${job.city} ${job.sector} ${job.description}`.toLowerCase();
  const hasFrench = job.languages.some((l) => /fran[cç]ais|french/i.test(l));

  switch (job.countrySlug) {
    case "canada": {
      const slugs = ["canada-contrat-travail-eimt", "canada-entree-express"];
      if (
        hasFrench ||
        /\b(qu[eé]bec|montr[eé]al|laval|trois[- ]rivi[eè]res|gatineau|sherbrooke|arrima)\b/i.test(
          hay
        )
      ) {
        slugs.push("canada-arrima-quebec");
      }
      return slugs;
    }
    case "lituanie":
      return ["lituanie-permis-travail-migris"];
    case "france":
      return ["france-passeport-talent"];
    case "allemagne":
      return ["allemagne-chancenkarte"];
    case "royaume-uni":
      return ["royaume-uni-skilled-worker"];
    case "australie":
      return ["australie-skills-in-demand-482"];
    case "portugal":
      return ["portugal-visa-recherche-emploi"];
    case "nouvelle-zelande":
      return ["nouvelle-zelande-aewv"];
    case "usa":
      return ["usa-visa-h1b-eb3"];
    case "espagne":
      return ["espagne-carte-bleue-nomade"];
    case "pays-bas":
      return ["pays-bas-kennismigrant"];
    case "irlande":
      return ["irlande-critical-skills"];
    case "suisse":
      return ["suisse-permis-b"];
    case "belgique":
      return ["belgique-permis-unique"];
    case "luxembourg":
      return ["luxembourg-carte-bleue"];
    case "emirats":
      return ["emirats-visa-travail-green-visa"];
    case "chine":
      return ["chine-visa-z-permis-travail"];
    case "russie":
      return ["russie-specialiste-hqs-vks"];
    default:
      return [];
  }
}

export function resolveJobExpiresAt(
  publishedAt: string,
  explicitExpiresAt?: string | null,
  defaultValidityDays = DEFAULT_JOB_VALIDITY_DAYS
): string {
  if (explicitExpiresAt) {
    const parsedExplicit = new Date(explicitExpiresAt);
    if (!Number.isNaN(parsedExplicit.getTime())) {
      return parsedExplicit.toISOString();
    }
  }
  const baseMs = new Date(publishedAt).getTime();
  const safeBaseMs = Number.isNaN(baseMs) ? Date.now() : baseMs;
  return new Date(safeBaseMs + defaultValidityDays * 86_400_000).toISOString();
}

export function isJobExpired(expiresAt?: string | null, nowMs = Date.now()): boolean {
  if (!expiresAt) return false;
  const ts = new Date(expiresAt).getTime();
  if (Number.isNaN(ts)) return false;
  return ts < nowMs;
}

export function formatJobExpirationBadge(
  expiresAt?: string | null,
  locale: Locale = "fr",
  nowMs = Date.now()
): {
  label: string;
  isExpired: boolean;
  isExpiringSoon: boolean;
  daysLeft: number | null;
} {
  const isEn = locale === "en";
  if (!expiresAt) {
    return {
      label: isEn ? "Open recruitment" : "Recrutement actif",
      isExpired: false,
      isExpiringSoon: false,
      daysLeft: null,
    };
  }

  const ts = new Date(expiresAt).getTime();
  if (Number.isNaN(ts)) {
    return {
      label: isEn ? "Open recruitment" : "Recrutement actif",
      isExpired: false,
      isExpiringSoon: false,
      daysLeft: null,
    };
  }

  const diffMs = ts - nowMs;
  const daysLeft = Math.ceil(diffMs / 86_400_000);
  const formattedDate = new Date(ts).toLocaleDateString(isEn ? "en-US" : "fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (diffMs <= 0) {
    return {
      label: isEn ? `Expired on ${formattedDate}` : `Expirée le ${formattedDate}`,
      isExpired: true,
      isExpiringSoon: false,
      daysLeft: 0,
    };
  }

  const isExpiringSoon = daysLeft <= EXPIRING_SOON_DAYS;
  const label = isExpiringSoon
    ? isEn
      ? `Closes in ${daysLeft}d (${formattedDate})`
      : `Expire dans ${daysLeft} j (${formattedDate})`
    : isEn
      ? `Valid until ${formattedDate}`
      : `Expire le ${formattedDate}`;

  return {
    label,
    isExpired: false,
    isExpiringSoon,
    daysLeft,
  };
}
