import type { CurrencyCode } from "@/types/domain";

export type DepartureZone =
  | "afrique_centrale"
  | "afrique_ouest"
  | "europe"
  | "international";

export interface VisitorCountryOption {
  slug: string;
  isoCode: string;
  name: string;
  flagEmoji: string;
  defaultCurrency: CurrencyCode;
  passportSlug: string;
  departureZone: DepartureZone;
}

export function isoCodeToFlagEmoji(isoCode: string): string {
  const clean = isoCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return "🌍";
  return String.fromCodePoint(
    0x1f1e6 + clean.charCodeAt(0) - 65,
    0x1f1e6 + clean.charCodeAt(1) - 65
  );
}

function normalizeAsciiSortKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function slugifyCountryName(name: string): string {
  return normalizeAsciiSortKey(name)
    .replace(/['’]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const CFA_ISO_CODES = new Set([
  "CM",
  "GA",
  "CG",
  "TD",
  "CF",
  "GQ",
  "CI",
  "SN",
  "BJ",
  "TG",
  "BF",
  "ML",
  "NE",
  "GW",
]);

const EUROZONE_ISO_CODES = new Set([
  "FR",
  "BE",
  "DE",
  "ES",
  "IT",
  "PT",
  "NL",
  "LU",
  "AT",
  "IE",
  "FI",
  "GR",
  "LT",
  "LV",
  "EE",
  "SK",
  "SI",
  "CY",
  "MT",
  "HR",
  "MC",
  "AD",
  "SM",
  "VA",
  "ME",
  "XK",
]);

const CENTRAL_AFRICA_ISO_CODES = new Set([
  "CM",
  "GA",
  "CG",
  "CD",
  "TD",
  "CF",
  "GQ",
  "ST",
  "AO",
  "RW",
  "BI",
]);

const WEST_AFRICA_ISO_CODES = new Set([
  "CI",
  "SN",
  "BJ",
  "TG",
  "BF",
  "ML",
  "NE",
  "GN",
  "GW",
  "GH",
  "NG",
  "LR",
  "SL",
  "GM",
  "CV",
  "MR",
]);

const EUROPE_ISO_CODES = new Set([
  "AL",
  "DE",
  "AD",
  "AT",
  "BE",
  "BY",
  "BA",
  "BG",
  "CY",
  "HR",
  "DK",
  "ES",
  "EE",
  "FI",
  "FR",
  "GR",
  "HU",
  "IE",
  "IS",
  "IT",
  "XK",
  "LV",
  "LI",
  "LT",
  "LU",
  "MK",
  "MT",
  "MD",
  "MC",
  "ME",
  "NO",
  "NL",
  "PL",
  "PT",
  "RO",
  "GB",
  "RU",
  "SM",
  "RS",
  "SK",
  "SI",
  "SE",
  "CH",
  "CZ",
  "UA",
  "VA",
]);

const EXACT_PASSPORT_SLUGS = new Set([
  "cameroun",
  "gabon",
  "cote-divoire",
  "senegal",
  "rd-congo",
  "benin",
  "france",
]);

// 193 États membres de l'ONU + Vatican, Palestine, Kosovo, Taïwan, Hong Kong, Macao
const RAW_WORLD_COUNTRIES: ReadonlyArray<
  readonly [isoCode: string, name: string, slugOverride?: string]
> = [
  // Afrique (54)
  ["ZA", "Afrique du Sud"],
  ["DZ", "Algérie"],
  ["AO", "Angola"],
  ["BJ", "Bénin", "benin"],
  ["BW", "Botswana"],
  ["BF", "Burkina Faso"],
  ["BI", "Burundi"],
  ["CM", "Cameroun", "cameroun"],
  ["CV", "Cap-Vert"],
  ["CF", "République centrafricaine", "centrafrique"],
  ["KM", "Comores"],
  ["CG", "Congo (Brazzaville)", "congo"],
  ["CD", "RD Congo", "rd-congo"],
  ["CI", "Côte d'Ivoire", "cote-divoire"],
  ["DJ", "Djibouti"],
  ["EG", "Égypte"],
  ["ER", "Érythrée"],
  ["SZ", "Eswatini"],
  ["ET", "Éthiopie"],
  ["GA", "Gabon", "gabon"],
  ["GM", "Gambie"],
  ["GH", "Ghana"],
  ["GN", "Guinée"],
  ["GW", "Guinée-Bissau"],
  ["GQ", "Guinée équatoriale"],
  ["KE", "Kenya"],
  ["LS", "Lesotho"],
  ["LR", "Liberia"],
  ["LY", "Libye"],
  ["MG", "Madagascar"],
  ["MW", "Malawi"],
  ["ML", "Mali"],
  ["MA", "Maroc"],
  ["MU", "Maurice"],
  ["MR", "Mauritanie"],
  ["MZ", "Mozambique"],
  ["NA", "Namibie"],
  ["NE", "Niger"],
  ["NG", "Nigeria"],
  ["UG", "Ouganda"],
  ["RW", "Rwanda"],
  ["ST", "Sao Tomé-et-Principe"],
  ["SN", "Sénégal", "senegal"],
  ["SC", "Seychelles"],
  ["SL", "Sierra Leone"],
  ["SO", "Somalie"],
  ["SD", "Soudan"],
  ["SS", "Soudan du Sud"],
  ["TZ", "Tanzanie"],
  ["TD", "Tchad"],
  ["TG", "Togo"],
  ["TN", "Tunisie"],
  ["ZM", "Zambie"],
  ["ZW", "Zimbabwe"],

  // Europe (46)
  ["AL", "Albanie"],
  ["DE", "Allemagne", "allemagne"],
  ["AD", "Andorre"],
  ["AT", "Autriche"],
  ["BE", "Belgique"],
  ["BY", "Biélorussie"],
  ["BA", "Bosnie-Herzégovine"],
  ["BG", "Bulgarie"],
  ["CY", "Chypre"],
  ["HR", "Croatie"],
  ["DK", "Danemark"],
  ["ES", "Espagne"],
  ["EE", "Estonie"],
  ["FI", "Finlande"],
  ["FR", "France", "france"],
  ["GR", "Grèce"],
  ["HU", "Hongrie"],
  ["IE", "Irlande"],
  ["IS", "Islande"],
  ["IT", "Italie"],
  ["XK", "Kosovo"],
  ["LV", "Lettonie"],
  ["LI", "Liechtenstein"],
  ["LT", "Lituanie", "lituanie"],
  ["LU", "Luxembourg"],
  ["MK", "Macédoine du Nord"],
  ["MT", "Malte"],
  ["MD", "Moldavie"],
  ["MC", "Monaco"],
  ["ME", "Monténégro"],
  ["NO", "Norvège"],
  ["NL", "Pays-Bas"],
  ["PL", "Pologne"],
  ["PT", "Portugal", "portugal"],
  ["RO", "Roumanie"],
  ["GB", "Royaume-Uni", "royaume-uni"],
  ["RU", "Russie", "russie"],
  ["SM", "Saint-Marin"],
  ["RS", "Serbie"],
  ["SK", "Slovaquie"],
  ["SI", "Slovénie"],
  ["SE", "Suède"],
  ["CH", "Suisse"],
  ["CZ", "Tchéquie"],
  ["UA", "Ukraine"],
  ["VA", "Vatican"],

  // Amériques (35)
  ["AG", "Antigua-et-Barbuda"],
  ["AR", "Argentine"],
  ["BS", "Bahamas"],
  ["BB", "Barbade"],
  ["BZ", "Belize"],
  ["BO", "Bolivie"],
  ["BR", "Brésil"],
  ["CA", "Canada", "canada"],
  ["CL", "Chili"],
  ["CO", "Colombie"],
  ["CR", "Costa Rica"],
  ["CU", "Cuba"],
  ["DM", "Dominique"],
  ["EC", "Équateur"],
  ["US", "États-Unis", "usa"],
  ["GD", "Grenade"],
  ["GT", "Guatemala"],
  ["GY", "Guyana"],
  ["HT", "Haïti"],
  ["HN", "Honduras"],
  ["JM", "Jamaïque"],
  ["MX", "Mexique"],
  ["NI", "Nicaragua"],
  ["PA", "Panama"],
  ["PY", "Paraguay"],
  ["PE", "Pérou"],
  ["DO", "République dominicaine"],
  ["KN", "Saint-Christophe-et-Niévès"],
  ["LC", "Sainte-Lucie"],
  ["VC", "Saint-Vincent-et-les-Grenadines"],
  ["SV", "Salvador"],
  ["SR", "Suriname"],
  ["TT", "Trinité-et-Tobago"],
  ["UY", "Uruguay"],
  ["VE", "Venezuela"],

  // Asie & Moyen-Orient (50)
  ["AF", "Afghanistan"],
  ["SA", "Arabie saoudite"],
  ["AM", "Arménie"],
  ["AZ", "Azerbaïdjan"],
  ["BH", "Bahreïn"],
  ["BD", "Bangladesh"],
  ["BT", "Bhoutan"],
  ["MM", "Birmanie (Myanmar)", "birmanie"],
  ["BN", "Brunei"],
  ["KH", "Cambodge"],
  ["CN", "Chine", "chine"],
  ["KP", "Corée du Nord"],
  ["KR", "Corée du Sud"],
  ["AE", "Émirats arabes unis", "emirats"],
  ["GE", "Géorgie"],
  ["HK", "Hong Kong"],
  ["IN", "Inde"],
  ["ID", "Indonésie"],
  ["IQ", "Irak"],
  ["IR", "Iran"],
  ["IL", "Israël"],
  ["JP", "Japon"],
  ["JO", "Jordanie"],
  ["KZ", "Kazakhstan"],
  ["KG", "Kirghizistan"],
  ["KW", "Koweït"],
  ["LA", "Laos"],
  ["LB", "Liban"],
  ["MO", "Macao"],
  ["MY", "Malaisie"],
  ["MV", "Maldives"],
  ["MN", "Mongolie"],
  ["NP", "Népal"],
  ["OM", "Oman"],
  ["UZ", "Ouzbékistan"],
  ["PK", "Pakistan"],
  ["PS", "Palestine"],
  ["PH", "Philippines"],
  ["QA", "Qatar"],
  ["SG", "Singapour"],
  ["LK", "Sri Lanka"],
  ["SY", "Syrie"],
  ["TJ", "Tadjikistan"],
  ["TW", "Taïwan"],
  ["TH", "Thaïlande"],
  ["TL", "Timor oriental"],
  ["TM", "Turkménistan"],
  ["TR", "Turquie"],
  ["VN", "Viêt Nam"],
  ["YE", "Yémen"],

  // Océanie (14)
  ["AU", "Australie", "australie"],
  ["FJ", "Fidji"],
  ["KI", "Kiribati"],
  ["MH", "Îles Marshall"],
  ["FM", "Micronésie"],
  ["NR", "Nauru"],
  ["NZ", "Nouvelle-Zélande", "nouvelle-zelande"],
  ["PW", "Palaos"],
  ["PG", "Papouasie-Nouvelle-Guinée"],
  ["SB", "Îles Salomon"],
  ["WS", "Samoa"],
  ["TO", "Tonga"],
  ["TV", "Tuvalu"],
  ["VU", "Vanuatu"],
];

function getDefaultCurrency(isoCode: string): CurrencyCode {
  if (CFA_ISO_CODES.has(isoCode)) return "XAF";
  if (EUROZONE_ISO_CODES.has(isoCode)) return "EUR";
  if (isoCode === "CA") return "CAD";
  return "USD";
}

function getDepartureZone(isoCode: string): DepartureZone {
  if (CENTRAL_AFRICA_ISO_CODES.has(isoCode)) return "afrique_centrale";
  if (WEST_AFRICA_ISO_CODES.has(isoCode)) return "afrique_ouest";
  if (EUROPE_ISO_CODES.has(isoCode)) return "europe";
  return "international";
}

function getPassportSlug(slug: string, zone: DepartureZone): string {
  if (EXACT_PASSPORT_SLUGS.has(slug)) return slug;
  if (zone === "afrique_centrale") return "gabon";
  if (zone === "afrique_ouest") return "cote-divoire";
  return "france";
}

export const WORLD_COUNTRY_OPTIONS: VisitorCountryOption[] = RAW_WORLD_COUNTRIES.map(
  ([isoRaw, name, slugOverride]) => {
    const isoCode = isoRaw.toUpperCase();
    const slug = slugOverride || slugifyCountryName(name);
    const departureZone = getDepartureZone(isoCode);
    return {
      slug,
      isoCode,
      name,
      flagEmoji: isoCodeToFlagEmoji(isoCode),
      defaultCurrency: getDefaultCurrency(isoCode),
      passportSlug: getPassportSlug(slug, departureZone),
      departureZone,
    };
  }
).sort((a, b) => {
  const keyA = normalizeAsciiSortKey(a.name);
  const keyB = normalizeAsciiSortKey(b.name);
  if (keyA < keyB) return -1;
  if (keyA > keyB) return 1;
  return 0;
});
