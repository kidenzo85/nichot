import type { CurrencyCode } from "@/types/domain";

export const VISITOR_COUNTRY_COOKIE = "nichot_visitor_country";

export interface VisitorCountryOption {
  slug: string;
  isoCode: string;
  name: string;
  flagEmoji: string;
  defaultCurrency: CurrencyCode;
  passportSlug: string;
  departureZone: "afrique_centrale" | "afrique_ouest" | "europe" | "international";
}

export const VISITOR_COUNTRY_OPTIONS: VisitorCountryOption[] = [
  {
    slug: "gabon",
    isoCode: "GA",
    name: "Gabon",
    flagEmoji: "🇬🇦",
    defaultCurrency: "XAF",
    passportSlug: "gabon",
    departureZone: "afrique_centrale",
  },
  {
    slug: "cameroun",
    isoCode: "CM",
    name: "Cameroun",
    flagEmoji: "🇨🇲",
    defaultCurrency: "XAF",
    passportSlug: "cameroun",
    departureZone: "afrique_centrale",
  },
  {
    slug: "cote-divoire",
    isoCode: "CI",
    name: "Côte d'Ivoire",
    flagEmoji: "🇨🇮",
    defaultCurrency: "XAF",
    passportSlug: "cote-divoire",
    departureZone: "afrique_ouest",
  },
  {
    slug: "senegal",
    isoCode: "SN",
    name: "Sénégal",
    flagEmoji: "🇸🇳",
    defaultCurrency: "XAF",
    passportSlug: "senegal",
    departureZone: "afrique_ouest",
  },
  {
    slug: "rd-congo",
    isoCode: "CD",
    name: "RD Congo",
    flagEmoji: "🇨🇩",
    defaultCurrency: "USD",
    passportSlug: "rd-congo",
    departureZone: "afrique_centrale",
  },
  {
    slug: "benin",
    isoCode: "BJ",
    name: "Bénin",
    flagEmoji: "🇧🇯",
    defaultCurrency: "XAF",
    passportSlug: "benin",
    departureZone: "afrique_ouest",
  },
  {
    slug: "france",
    isoCode: "FR",
    name: "France",
    flagEmoji: "🇫🇷",
    defaultCurrency: "EUR",
    passportSlug: "france",
    departureZone: "europe",
  },
  {
    slug: "canada",
    isoCode: "CA",
    name: "Canada",
    flagEmoji: "🇨🇦",
    defaultCurrency: "CAD",
    passportSlug: "france",
    departureZone: "international",
  },
];

const ISO_TO_VISITOR_SLUG: Record<string, string> = {
  GA: "gabon",
  CM: "cameroun",
  CI: "cote-divoire",
  SN: "senegal",
  CD: "rd-congo",
  CG: "gabon",
  TD: "cameroun",
  CF: "cameroun",
  GQ: "gabon",
  BJ: "benin",
  TG: "benin",
  FR: "france",
  BE: "france",
  CH: "france",
  CA: "canada",
};

/**
 * Convertit un code ISO pays (ex. en-tête Vercel x-vercel-ip-country) vers un slug Nichot.
 */
export function mapIsoToVisitorCountry(isoCode?: string | null): string | null {
  if (!isoCode) return null;
  const normalized = isoCode.trim().toUpperCase();
  return ISO_TO_VISITOR_SLUG[normalized] ?? null;
}

export function getVisitorCountryOption(slug: string): VisitorCountryOption {
  return (
    VISITOR_COUNTRY_OPTIONS.find((item) => item.slug === slug) ??
    VISITOR_COUNTRY_OPTIONS[0]
  );
}

/**
 * Place en priorité les éléments correspondant au pays du visiteur,
 * tout en conservant l'ordre relatif des autres pays.
 */
export function prioritizeByVisitorCountry<T>(
  items: T[],
  visitorCountrySlug: string,
  getCountrySlug: (item: T) => string | null | undefined
): T[] {
  const priority: T[] = [];
  const rest: T[] = [];
  for (const item of items) {
    if (getCountrySlug(item) === visitorCountrySlug) {
      priority.push(item);
    } else {
      rest.push(item);
    }
  }
  return [...priority, ...rest];
}
