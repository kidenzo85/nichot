import type { Locale } from "./config";

export type RouteKey =
  | "home"
  | "countries"
  | "countryDetail"
  | "programDetail"
  | "opportunities"
  | "opportunityDetail"
  | "jobs"
  | "jobDetail"
  | "procedures"
  | "simulator"
  | "visaFree"
  | "multinationals"
  | "cvStudio"
  | "blog"
  | "blogDetail"
  | "pricing"
  | "about"
  | "account"
  | "verifyEmail"
  | "admin";

export interface RoutePair {
  key: Exclude<
    RouteKey,
    "countryDetail" | "programDetail" | "opportunityDetail" | "jobDetail" | "blogDetail"
  >;
  fr: string;
  en: string;
  indexable: boolean;
  changeFrequency: "hourly" | "daily" | "weekly" | "monthly";
  priority: number;
}

export const STATIC_ROUTE_PAIRS: RoutePair[] = [
  { key: "home", fr: "/", en: "/en", indexable: true, changeFrequency: "hourly", priority: 1.0 },
  { key: "countries", fr: "/pays", en: "/en/countries", indexable: true, changeFrequency: "daily", priority: 0.9 },
  { key: "procedures", fr: "/procedures", en: "/en/procedures", indexable: true, changeFrequency: "daily", priority: 0.9 },
  { key: "opportunities", fr: "/opportunites", en: "/en/opportunities", indexable: true, changeFrequency: "weekly", priority: 0.9 },
  { key: "jobs", fr: "/emplois", en: "/en/jobs", indexable: true, changeFrequency: "hourly", priority: 0.9 },
  { key: "simulator", fr: "/simulateur", en: "/en/cost-calculator", indexable: true, changeFrequency: "weekly", priority: 0.85 },
  { key: "visaFree", fr: "/sans-visa", en: "/en/visa-free", indexable: true, changeFrequency: "weekly", priority: 0.85 },
  { key: "multinationals", fr: "/implantations", en: "/en/multinationals", indexable: true, changeFrequency: "daily", priority: 0.85 },
  { key: "cvStudio", fr: "/cv-studio", en: "/en/cv-studio", indexable: true, changeFrequency: "weekly", priority: 0.85 },
  { key: "blog", fr: "/blog", en: "/en/blog", indexable: true, changeFrequency: "daily", priority: 0.9 },
  { key: "pricing", fr: "/tarifs", en: "/en/pricing", indexable: true, changeFrequency: "weekly", priority: 0.8 },
  { key: "about", fr: "/a-propos", en: "/en/about", indexable: true, changeFrequency: "monthly", priority: 0.7 },
  { key: "account", fr: "/mon-espace", en: "/en/account", indexable: false, changeFrequency: "weekly", priority: 0.3 },
  { key: "verifyEmail", fr: "/confirmer-email", en: "/en/verify-email", indexable: false, changeFrequency: "monthly", priority: 0.1 },
  { key: "admin", fr: "/admin", en: "/en/admin", indexable: false, changeFrequency: "weekly", priority: 0.1 },
];

const STATIC_MAP = new Map(STATIC_ROUTE_PAIRS.map((p) => [p.key, p]));

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit && !explicit.includes("nichot.vercel.app")) {
    return explicit.replace(/\/+$/, "");
  }
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd && !vercelProd.endsWith(".vercel.app")) {
    return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "https://www.nichot.com";
}

export function localizedHref(
  key: RouteKey,
  locale: Locale,
  params?: { slug?: string; programSlug?: string }
): string {
  if (key === "countryDetail") {
    const slug = params?.slug ?? "";
    return locale === "en" ? `/en/countries/${slug}` : `/pays/${slug}`;
  }
  if (key === "programDetail") {
    const slug = params?.slug ?? "";
    const programSlug = params?.programSlug ?? "";
    return locale === "en"
      ? `/en/countries/${slug}/${programSlug}`
      : `/pays/${slug}/${programSlug}`;
  }
  if (key === "opportunityDetail") {
    const slug = params?.slug ?? "";
    return locale === "en" ? `/en/opportunities/${slug}` : `/opportunites/${slug}`;
  }
  if (key === "jobDetail") {
    const slug = params?.slug ?? "";
    return locale === "en" ? `/en/jobs/${slug}` : `/emplois/${slug}`;
  }
  if (key === "blogDetail") {
    const slug = params?.slug ?? "";
    return locale === "en" ? `/en/blog/${slug}` : `/blog/${slug}`;
  }

  const pair = STATIC_MAP.get(key);
  if (!pair) return locale === "en" ? "/en" : "/";
  return locale === "en" ? pair.en : pair.fr;
}

export function switchLocalePathname(
  pathname: string,
  targetLocale: Locale,
  alternateBlogPath?: string | null
): string {
  const clean = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");

  if (
    alternateBlogPath &&
    (clean.startsWith("/blog/") || clean.startsWith("/en/blog/"))
  ) {
    const currentIsEn = clean === "/en/blog" || clean.startsWith("/en/blog/");
    if ((targetLocale === "en" && !currentIsEn) || (targetLocale === "fr" && currentIsEn)) {
      return alternateBlogPath;
    }
    return clean;
  }

  for (const pair of STATIC_ROUTE_PAIRS) {
    if (clean === pair.fr || clean === pair.en) {
      return targetLocale === "en" ? pair.en : pair.fr;
    }
  }

  if (clean.startsWith("/pays/")) {
    const rest = clean.slice("/pays/".length);
    return targetLocale === "en" ? `/en/countries/${rest}` : `/pays/${rest}`;
  }
  if (clean.startsWith("/en/countries/")) {
    const rest = clean.slice("/en/countries/".length);
    return targetLocale === "en" ? `/en/countries/${rest}` : `/pays/${rest}`;
  }

  if (clean.startsWith("/emplois/")) {
    const rest = clean.slice("/emplois/".length);
    return targetLocale === "en" ? `/en/jobs/${rest}` : `/emplois/${rest}`;
  }
  if (clean.startsWith("/en/jobs/")) {
    const rest = clean.slice("/en/jobs/".length);
    return targetLocale === "en" ? `/en/jobs/${rest}` : `/emplois/${rest}`;
  }

  if (clean.startsWith("/opportunites/")) {
    const rest = clean.slice("/opportunites/".length);
    return targetLocale === "en" ? `/en/opportunities/${rest}` : `/opportunites/${rest}`;
  }
  if (clean.startsWith("/en/opportunities/")) {
    const rest = clean.slice("/en/opportunities/".length);
    return targetLocale === "en" ? `/en/opportunities/${rest}` : `/opportunites/${rest}`;
  }

  if (clean.startsWith("/blog/")) {
    return targetLocale === "en" ? "/en/blog" : clean;
  }
  if (clean.startsWith("/en/blog/")) {
    return targetLocale === "en" ? clean : "/blog";
  }

  return targetLocale === "en" ? "/en" : "/";
}

export function buildLanguageAlternates(
  frPath: string,
  enPath: string,
  currentLocale: Locale,
  siteUrl = getSiteUrl()
) {
  const normalizedBase = siteUrl.replace(/\/+$/, "");
  const frUrl = `${normalizedBase}${frPath.startsWith("/") ? frPath : `/${frPath}`}`;
  const enUrl = `${normalizedBase}${enPath.startsWith("/") ? enPath : `/${enPath}`}`;
  return {
    canonical: currentLocale === "en" ? enUrl : frUrl,
    languages: {
      fr: frUrl,
      en: enUrl,
      "x-default": enUrl,
    },
  };
}
