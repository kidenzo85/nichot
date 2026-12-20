import { WORLD_COUNTRY_OPTIONS, type VisitorCountryOption } from "./world-countries";

export type { DepartureZone, VisitorCountryOption } from "./world-countries";

export type VisitorCountrySource =
  | "param"
  | "cookie"
  | "vercel-header"
  | "geo-header"
  | "accept-language"
  | "timezone"
  | "default";

export const VISITOR_COUNTRY_COOKIE = "nichot_visitor_country";

export const VISITOR_COUNTRY_OPTIONS: VisitorCountryOption[] = WORLD_COUNTRY_OPTIONS;

const OPTION_BY_SLUG = new Map<string, VisitorCountryOption>(
  VISITOR_COUNTRY_OPTIONS.map((item) => [item.slug, item])
);

const SLUG_BY_ISO = new Map<string, string>(
  VISITOR_COUNTRY_OPTIONS.map((item) => [item.isoCode, item.slug])
);

const INVALID_ISO_SENTINELS = new Set(["XX", "T1", "ZZ", "UNK"]);

const GENERIC_BROWSER_LOCALES = new Set(["fr-FR", "en-US"]);

const GEO_HEADER_CANDIDATES: ReadonlyArray<{
  name: string;
  source: "vercel-header" | "geo-header";
}> = [
  { name: "x-vercel-ip-country", source: "vercel-header" },
  { name: "cf-ipcountry", source: "geo-header" },
  { name: "cloudfront-viewer-country", source: "geo-header" },
  { name: "fastly-client-country", source: "geo-header" },
  { name: "fly-client-country", source: "geo-header" },
  { name: "x-geo-country", source: "geo-header" },
  { name: "x-country-code", source: "geo-header" },
];

const TIMEZONE_TO_ISO_CODE: Readonly<Record<string, string>> = {
  // Afrique
  "Africa/Douala": "CM",
  "Africa/Libreville": "GA",
  "Africa/Abidjan": "CI",
  "Africa/Dakar": "SN",
  "Africa/Kinshasa": "CD",
  "Africa/Lubumbashi": "CD",
  "Africa/Brazzaville": "CG",
  "Africa/Porto-Novo": "BJ",
  "Africa/Lome": "TG",
  "Africa/Ouagadougou": "BF",
  "Africa/Bamako": "ML",
  "Africa/Niamey": "NE",
  "Africa/Ndjamena": "TD",
  "Africa/Bangui": "CF",
  "Africa/Malabo": "GQ",
  "Africa/Conakry": "GN",
  "Africa/Bissau": "GW",
  "Africa/Lagos": "NG",
  "Africa/Accra": "GH",
  "Africa/Casablanca": "MA",
  "Africa/Algiers": "DZ",
  "Africa/Tunis": "TN",
  "Africa/Johannesburg": "ZA",
  "Africa/Nairobi": "KE",
  "Africa/Kigali": "RW",
  "Africa/Bujumbura": "BI",
  "Africa/Cairo": "EG",
  "Africa/Addis_Ababa": "ET",
  "Africa/Kampala": "UG",
  "Africa/Dar_es_Salaam": "TZ",
  "Africa/Luanda": "AO",
  "Africa/Maputo": "MZ",
  "Africa/Windhoek": "NA",
  "Africa/Lusaka": "ZM",
  "Africa/Harare": "ZW",
  "Africa/Antananarivo": "MG",
  "Indian/Mauritius": "MU",
  "Atlantic/Cape_Verde": "CV",
  "Africa/Nouakchott": "MR",

  // Europe
  "Europe/Paris": "FR",
  "Europe/Brussels": "BE",
  "Europe/Zurich": "CH",
  "Europe/Luxembourg": "LU",
  "Europe/Berlin": "DE",
  "Europe/Madrid": "ES",
  "Europe/Amsterdam": "NL",
  "Europe/Dublin": "IE",
  "Europe/London": "GB",
  "Europe/Lisbon": "PT",
  "Europe/Vilnius": "LT",
  "Europe/Rome": "IT",
  "Europe/Vienna": "AT",
  "Europe/Warsaw": "PL",
  "Europe/Stockholm": "SE",
  "Europe/Oslo": "NO",
  "Europe/Copenhagen": "DK",
  "Europe/Helsinki": "FI",
  "Europe/Prague": "CZ",
  "Europe/Athens": "GR",
  "Europe/Bucharest": "RO",
  "Europe/Moscow": "RU",

  // Amériques
  "America/Toronto": "CA",
  "America/Montreal": "CA",
  "America/Vancouver": "CA",
  "America/Edmonton": "CA",
  "America/Winnipeg": "CA",
  "America/Halifax": "CA",
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Phoenix": "US",
  "America/Anchorage": "US",
  "Pacific/Honolulu": "US",
  "America/Sao_Paulo": "BR",
  "America/Mexico_City": "MX",
  "America/Port-au-Prince": "HT",

  // Asie-Pacifique & Moyen-Orient
  "Asia/Dubai": "AE",
  "Asia/Riyadh": "SA",
  "Asia/Qatar": "QA",
  "Asia/Shanghai": "CN",
  "Asia/Chongqing": "CN",
  "Asia/Tokyo": "JP",
  "Asia/Seoul": "KR",
  "Asia/Kolkata": "IN",
  "Asia/Singapore": "SG",
  "Asia/Istanbul": "TR",
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
  "Australia/Brisbane": "AU",
  "Australia/Perth": "AU",
  "Australia/Adelaide": "AU",
  "Pacific/Auckland": "NZ",
};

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
  if (!/^[A-Z]{2}$/.test(normalized) || INVALID_ISO_SENTINELS.has(normalized)) {
    return null;
  }
  return SLUG_BY_ISO.get(normalized) ?? null;
}

/**
 * Convertit un fuseau horaire IANA (ex. Africa/Douala, Europe/Zurich) vers un slug Nichot.
 */
export function mapTimezoneToVisitorCountry(timeZone?: string | null): string | null {
  if (!timeZone) return null;
  const trimmed = timeZone.trim();
  const iso = TIMEZONE_TO_ISO_CODE[trimmed];
  return iso ? mapIsoToVisitorCountry(iso) : null;
}

/**
 * Extrait un indice de pays à partir d'un en-tête Accept-Language (ou navigator.languages).
 * Par défaut, ignore les valeurs génériques navigateur fr-FR et en-US pour ne pas
 * écraser une détection IP ou fuseau horaire plus précise (ex. utilisateurs francophones d'Afrique).
 */
export function mapAcceptLanguageToVisitorCountry(
  acceptLanguage?: string | null,
  options?: { allowGenericDefaults?: boolean }
): string | null {
  if (!acceptLanguage) return null;
  const allowGenericDefaults = Boolean(options?.allowGenericDefaults);

  const candidates = acceptLanguage
    .split(",")
    .map((part, index) => {
      const [rawTag, ...params] = part.trim().split(";");
      const tag = rawTag?.trim() ?? "";
      let q = 1;
      for (const param of params) {
        const match = /^\s*q\s*=\s*([0-9.]+)\s*$/i.exec(param);
        if (match) {
          const parsed = Number.parseFloat(match[1]);
          if (Number.isFinite(parsed)) q = parsed;
        }
      }
      return { tag, q, index };
    })
    .filter((entry) => entry.tag.length > 0 && entry.q > 0)
    .sort((a, b) => (b.q !== a.q ? b.q - a.q : a.index - b.index));

  for (const { tag } of candidates) {
    const match = /^([a-z]{2,3})-([a-z]{2})(?:$|[-_])/i.exec(tag);
    if (!match) continue;
    const lang = match[1].toLowerCase();
    const region = match[2].toUpperCase();
    const canonical = `${lang}-${region}`;
    if (!allowGenericDefaults && GENERIC_BROWSER_LOCALES.has(canonical)) {
      continue;
    }
    const slug = mapIsoToVisitorCountry(region);
    if (slug) return slug;
  }

  return null;
}

/**
 * Extrait le premier code ISO pays valide depuis les en-têtes CDN / reverse-proxy.
 */
export function extractIsoFromGeoHeaders(
  headerGetter: (name: string) => string | null
): { isoCode: string; source: "vercel-header" | "geo-header" } | null {
  for (const candidate of GEO_HEADER_CANDIDATES) {
    const raw = headerGetter(candidate.name);
    if (!raw) continue;
    const normalized = raw.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(normalized) || INVALID_ISO_SENTINELS.has(normalized)) {
      continue;
    }
    if (mapIsoToVisitorCountry(normalized)) {
      return { isoCode: normalized, source: candidate.source };
    }
  }
  return null;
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
