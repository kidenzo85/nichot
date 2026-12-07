import { WORLD_COUNTRY_OPTIONS, type VisitorCountryOption } from "./world-countries";

export type { DepartureZone, VisitorCountryOption } from "./world-countries";

export const VISITOR_COUNTRY_COOKIE = "nichot_visitor_country";

export const VISITOR_COUNTRY_OPTIONS: VisitorCountryOption[] = WORLD_COUNTRY_OPTIONS;

const OPTION_BY_SLUG = new Map<string, VisitorCountryOption>(
  VISITOR_COUNTRY_OPTIONS.map((item) => [item.slug, item])
);

const SLUG_BY_ISO = new Map<string, string>(
  VISITOR_COUNTRY_OPTIONS.map((item) => [item.isoCode, item.slug])
);

export function isValidVisitorCountrySlug(slug: string): boolean {
  return OPTION_BY_SLUG.has(slug);
}

export function findVisitorCountryOption(slug: string): VisitorCountryOption | null {
  return OPTION_BY_SLUG.get(slug) ?? null;
}

/**
 * Convertit un code ISO pays (ex. en-tête Vercel x-vercel-ip-country) vers un slug Nichot.
 */
export function mapIsoToVisitorCountry(isoCode?: string | null): string | null {
  if (!isoCode) return null;
  const normalized = isoCode.trim().toUpperCase();
  return SLUG_BY_ISO.get(normalized) ?? null;
}

export function getVisitorCountryOption(slug: string): VisitorCountryOption {
  return (
    OPTION_BY_SLUG.get(slug) ??
    OPTION_BY_SLUG.get("gabon") ??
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
