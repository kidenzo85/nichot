import type {
  AdminAnalyticsPayload,
  AnalyticsEventCategory,
  AnalyticsMetadataValue,
  AnalyticsRange,
  ContentLocale,
  TariffProductKey,
} from "@/types/domain";

export const ANALYTICS_RANGES = [
  "today",
  "24h",
  "week",
  "7d",
  "30d",
  "90d",
  "all",
  "custom",
] as const;

export const ANALYTICS_CATEGORIES: AnalyticsEventCategory[] = [
  "navigation",
  "auth",
  "cv",
  "jobs",
  "commerce",
  "procedures",
  "tools",
  "engagement",
];

export function isValidAnalyticsRange(value: string | null | undefined): value is AnalyticsRange {
  return Boolean(value && (ANALYTICS_RANGES as readonly string[]).includes(value));
}

export function isValidAnalyticsCategory(
  value: string | null | undefined
): value is AnalyticsEventCategory {
  return Boolean(value && (ANALYTICS_CATEGORIES as readonly string[]).includes(value));
}

export interface ResolvedAnalyticsDateRange {
  range: AnalyticsRange;
  since: Date;
  until: Date;
  previousSince: Date | null;
  previousUntil: Date | null;
  granularity: "hour" | "day";
  customFrom: string | null;
  customTo: string | null;
}

export function parseAnalyticsDateInput(
  value: string | null | undefined,
  endOfDay: boolean
): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const parsed = new Date(
      Date.UTC(
        year,
        month - 1,
        day,
        endOfDay ? 23 : 0,
        endOfDay ? 59 : 0,
        endOfDay ? 59 : 0,
        endOfDay ? 999 : 0
      )
    );
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      return null;
    }
    return parsed;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed;
}

export function formatUtcDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function resolveAnalyticsDateRange(
  range: AnalyticsRange,
  now = new Date(),
  custom?: { from?: string | null; to?: string | null }
): ResolvedAnalyticsDateRange {
  const until = new Date(now.getTime());

  if (range === "today") {
    const since = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0)
    );
    const dayMs = 24 * 60 * 60 * 1000;
    return {
      range,
      since,
      until,
      previousSince: new Date(since.getTime() - dayMs),
      previousUntil: new Date(until.getTime() - dayMs),
      granularity: "hour",
      customFrom: null,
      customTo: null,
    };
  }

  if (range === "week") {
    const daysSinceMonday = (now.getUTCDay() + 6) % 7;
    const since = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - daysSinceMonday,
        0,
        0,
        0,
        0
      )
    );
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    return {
      range,
      since,
      until,
      previousSince: new Date(since.getTime() - weekMs),
      previousUntil: new Date(until.getTime() - weekMs),
      granularity: "day",
      customFrom: null,
      customTo: null,
    };
  }

  if (range === "custom") {
    const parsedFrom = parseAnalyticsDateInput(custom?.from, false);
    const parsedTo = parseAnalyticsDateInput(custom?.to, true);
    let since: Date;
    let customUntil: Date;

    if (parsedFrom && parsedTo) {
      if (parsedFrom.getTime() <= parsedTo.getTime()) {
        since = parsedFrom;
        customUntil = parsedTo;
      } else {
        since = new Date(
          Date.UTC(
            parsedTo.getUTCFullYear(),
            parsedTo.getUTCMonth(),
            parsedTo.getUTCDate(),
            0,
            0,
            0,
            0
          )
        );
        customUntil = new Date(
          Date.UTC(
            parsedFrom.getUTCFullYear(),
            parsedFrom.getUTCMonth(),
            parsedFrom.getUTCDate(),
            23,
            59,
            59,
            999
          )
        );
      }
    } else if (parsedFrom) {
      since = parsedFrom;
      customUntil = new Date(
        Date.UTC(
          parsedFrom.getUTCFullYear(),
          parsedFrom.getUTCMonth(),
          parsedFrom.getUTCDate(),
          23,
          59,
          59,
          999
        )
      );
    } else if (parsedTo) {
      customUntil = parsedTo;
      since = new Date(
        Date.UTC(
          parsedTo.getUTCFullYear(),
          parsedTo.getUTCMonth(),
          parsedTo.getUTCDate(),
          0,
          0,
          0,
          0
        )
      );
    } else {
      customUntil = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999)
      );
      since = new Date(
        Date.UTC(
          now.getUTCFullYear(),
          now.getUTCMonth(),
          now.getUTCDate() - 6,
          0,
          0,
          0,
          0
        )
      );
    }

    const durationMs = Math.max(
      24 * 60 * 60 * 1000,
      customUntil.getTime() - since.getTime() + 1
    );
    const previousUntil = new Date(since.getTime());
    const previousSince = new Date(since.getTime() - durationMs);
    const granularity = durationMs <= 48 * 60 * 60 * 1000 ? "hour" : "day";

    return {
      range,
      since,
      until: customUntil,
      previousSince,
      previousUntil,
      granularity,
      customFrom: formatUtcDateInputValue(since),
      customTo: formatUtcDateInputValue(customUntil),
    };
  }

  if (range === "all") {
    return {
      range,
      since: new Date("2025-01-01T00:00:00.000Z"),
      until,
      previousSince: null,
      previousUntil: null,
      granularity: "day",
      customFrom: null,
      customTo: null,
    };
  }

  const durationMsByRange: Record<
    Exclude<AnalyticsRange, "today" | "week" | "all" | "custom">,
    number
  > = {
    "24h": 24 * 60 * 60 * 1000,
    "7d": 7 * 24 * 60 * 60 * 1000,
    "30d": 30 * 24 * 60 * 60 * 1000,
    "90d": 90 * 24 * 60 * 60 * 1000,
  };

  const durationMs = durationMsByRange[range];
  const since = new Date(until.getTime() - durationMs);
  const previousUntil = new Date(since.getTime());
  const previousSince = new Date(since.getTime() - durationMs);

  return {
    range,
    since,
    until,
    previousSince,
    previousUntil,
    granularity: range === "24h" ? "hour" : "day",
    customFrom: null,
    customTo: null,
  };
}

export function computeDeltaPct(current: number, previous: number | null): number | null {
  if (previous === null) return null;
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  const raw = ((current - previous) / previous) * 100;
  return Math.round(raw * 10) / 10;
}

export function roundPct(part: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

export function normalizeAnalyticsPath(raw: string | null | undefined): string {
  if (!raw) return "/";
  let cleaned = raw.trim();
  if (!cleaned) return "/";

  // Strip full origin if passed
  if (/^https?:\/\//i.test(cleaned)) {
    try {
      const parsed = new URL(cleaned);
      cleaned = parsed.pathname;
    } catch {
      cleaned = "/";
    }
  }

  const hashIdx = cleaned.indexOf("#");
  if (hashIdx >= 0) cleaned = cleaned.slice(0, hashIdx);
  const queryIdx = cleaned.indexOf("?");
  if (queryIdx >= 0) cleaned = cleaned.slice(0, queryIdx);

  if (!cleaned.startsWith("/")) {
    cleaned = `/${cleaned}`;
  }
  cleaned = cleaned.replace(/\/{2,}/g, "/");
  if (cleaned.length > 1 && cleaned.endsWith("/")) {
    cleaned = cleaned.slice(0, -1);
  }

  return cleaned.slice(0, 240) || "/";
}

export function isExcludedAdminPath(path: string): boolean {
  const normalized = normalizeAnalyticsPath(path).toLowerCase();
  return (
    normalized === "/admin" ||
    normalized.startsWith("/admin/") ||
    normalized === "/en/admin" ||
    normalized.startsWith("/en/admin/") ||
    normalized === "/api" ||
    normalized.startsWith("/api/") ||
    normalized.startsWith("/_next/")
  );
}

export function detectLocaleFromPath(path: string): ContentLocale {
  const normalized = normalizeAnalyticsPath(path).toLowerCase();
  return normalized === "/en" || normalized.startsWith("/en/") ? "en" : "fr";
}

export function classifyRouteGroup(path: string): string {
  const normalized = normalizeAnalyticsPath(path).toLowerCase();
  const stripped =
    normalized === "/en"
      ? "/"
      : normalized.startsWith("/en/")
        ? normalized.slice(3)
        : normalized;

  if (stripped === "/" || stripped === "") return "home";
  if (stripped === "/pays" || stripped === "/countries") return "countries";
  if (stripped.startsWith("/pays/") || stripped.startsWith("/countries/")) {
    const segments = stripped.split("/").filter(Boolean);
    return segments.length >= 3 ? "programs" : "countries";
  }
  if (stripped === "/emplois" || stripped.startsWith("/emplois/") || stripped === "/jobs" || stripped.startsWith("/jobs/")) {
    return "jobs";
  }
  if (
    stripped === "/opportunites" ||
    stripped.startsWith("/opportunites/") ||
    stripped === "/opportunities" ||
    stripped.startsWith("/opportunities/")
  ) {
    return "opportunities";
  }
  if (stripped === "/procedures" || stripped.startsWith("/procedures/")) return "procedures";
  if (stripped === "/cv-studio" || stripped.startsWith("/cv-studio/")) return "cv-studio";
  if (
    stripped === "/simulateur" ||
    stripped.startsWith("/simulateur/") ||
    stripped === "/cost-calculator" ||
    stripped.startsWith("/cost-calculator/")
  ) {
    return "simulator";
  }
  if (stripped === "/blog" || stripped.startsWith("/blog/")) return "blog";
  if (
    stripped === "/tarifs" ||
    stripped.startsWith("/tarifs/") ||
    stripped === "/pricing" ||
    stripped.startsWith("/pricing/")
  ) {
    return "pricing";
  }
  if (
    stripped === "/sans-visa" ||
    stripped.startsWith("/sans-visa/") ||
    stripped === "/visa-free" ||
    stripped.startsWith("/visa-free/")
  ) {
    return "visa-free";
  }
  if (
    stripped === "/implantations" ||
    stripped.startsWith("/implantations/") ||
    stripped === "/multinationals" ||
    stripped.startsWith("/multinationals/")
  ) {
    return "multinationals";
  }
  if (
    stripped === "/mon-espace" ||
    stripped.startsWith("/mon-espace/") ||
    stripped === "/account" ||
    stripped.startsWith("/account/") ||
    stripped === "/confirmer-email" ||
    stripped === "/verify-email"
  ) {
    return "account";
  }
  if (
    stripped === "/a-propos" ||
    stripped.startsWith("/a-propos/") ||
    stripped === "/about" ||
    stripped.startsWith("/about/")
  ) {
    return "about";
  }
  return "other";
}

const BOT_UA_REGEX =
  /(googlebot|bingbot|yandexbot|baiduspider|duckduckbot|slurp|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|applebot|gptbot|oai-searchbot|chatgpt-user|claudebot|claude-searchbot|claude-user|perplexitybot|perplexity-user|headlesschrome|playwright|puppeteer|lighthouse|curl\/|wget\/|python-requests|go-http-client|axios\/|postmanruntime|bot\/|crawler|spider)/i;

export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua) return false;
  return BOT_UA_REGEX.test(ua);
}

export function parseUserAgentSummary(ua: string | null | undefined): {
  deviceType: "mobile" | "tablet" | "desktop";
  browser: string;
  os: string;
} {
  if (!ua) {
    return { deviceType: "desktop", browser: "Other", os: "Other" };
  }

  let deviceType: "mobile" | "tablet" | "desktop" = "desktop";
  if (/ipad|tablet|kindle|playbook|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) {
    deviceType = "tablet";
  } else if (/mobi|iphone|ipod|android|iemobile|opera mini|blackberry/i.test(ua)) {
    deviceType = "mobile";
  }

  let browser = "Other";
  if (/edg\//i.test(ua)) {
    browser = "Edge";
  } else if (/samsungbrowser\//i.test(ua)) {
    browser = "Samsung Internet";
  } else if (/opr\/|opera/i.test(ua)) {
    browser = "Opera";
  } else if (/firefox|fxios/i.test(ua)) {
    browser = "Firefox";
  } else if (/chrome|crios/i.test(ua)) {
    browser = "Chrome";
  } else if (/safari/i.test(ua)) {
    browser = "Safari";
  }

  let os = "Other";
  if (/iphone|ipad|ipod/i.test(ua)) {
    os = "iOS";
  } else if (/android/i.test(ua)) {
    os = "Android";
  } else if (/windows/i.test(ua)) {
    os = "Windows";
  } else if (/mac os x|macintosh/i.test(ua)) {
    os = "macOS";
  } else if (/linux/i.test(ua)) {
    os = "Linux";
  }

  return { deviceType, browser, os };
}

const INTERNAL_HOSTS = new Set([
  "nichot.com",
  "www.nichot.com",
  "nichot.vercel.app",
  "localhost",
  "127.0.0.1",
]);

export function extractReferrerHost(
  referrer: string | null | undefined,
  siteHost?: string | null
): string {
  if (!referrer) return "direct";
  const trimmed = referrer.trim();
  if (!trimmed) return "direct";

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const normalizedSiteHost = siteHost
      ? siteHost.split(":")[0].toLowerCase().replace(/^www\./, "")
      : null;

    if (
      !host ||
      host === normalizedSiteHost ||
      INTERNAL_HOSTS.has(host) ||
      INTERNAL_HOSTS.has(`www.${host}`)
    ) {
      return "internal";
    }
    return host.slice(0, 120);
  } catch {
    return "direct";
  }
}

const SENSITIVE_META_KEY_REGEX = /(password|secret|token|email|phone|card|cvv|auth)/i;

export function sanitizeEventMetadata(
  raw: Record<string, unknown> | null | undefined
): Record<string, AnalyticsMetadataValue> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const out: Record<string, AnalyticsMetadataValue> = {};
  const entries = Object.entries(raw);
  for (const [key, value] of entries) {
    if (Object.keys(out).length >= 10) break;
    const cleanKey = key.trim().slice(0, 48);
    if (!cleanKey || SENSITIVE_META_KEY_REGEX.test(cleanKey)) continue;

    if (value === null) {
      out[cleanKey] = null;
    } else if (typeof value === "boolean") {
      out[cleanKey] = value;
    } else if (typeof value === "number" && Number.isFinite(value)) {
      out[cleanKey] = value;
    } else if (typeof value === "string") {
      out[cleanKey] = value.trim().slice(0, 120);
    }
  }
  return out;
}

export function formatBucketKey(date: Date, granularity: "hour" | "day"): string {
  const iso = date.toISOString();
  return granularity === "hour" ? `${iso.slice(0, 13)}:00:00.000Z` : `${iso.slice(0, 10)}T00:00:00.000Z`;
}

export function formatBucketLabel(
  bucketIso: string,
  granularity: "hour" | "day",
  locale: ContentLocale = "fr"
): string {
  const date = new Date(bucketIso);
  if (Number.isNaN(date.getTime())) return bucketIso;

  if (granularity === "hour") {
    const h = String(date.getUTCHours()).padStart(2, "0");
    return `${h}h`;
  }
  return date.toLocaleDateString(locale === "en" ? "en-US" : "fr-FR", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

export function generateTimeBuckets(
  since: Date,
  until: Date,
  granularity: "hour" | "day",
  maxBuckets = 120
): string[] {
  const buckets: string[] = [];
  const stepMs = granularity === "hour" ? 3_600_000 : 86_400_000;
  const cursor = new Date(
    granularity === "hour"
      ? Date.UTC(since.getUTCFullYear(), since.getUTCMonth(), since.getUTCDate(), since.getUTCHours())
      : Date.UTC(since.getUTCFullYear(), since.getUTCMonth(), since.getUTCDate())
  );
  const endMs = until.getTime();

  while (cursor.getTime() <= endMs) {
    buckets.push(formatBucketKey(cursor, granularity));
    cursor.setTime(cursor.getTime() + stepMs);
  }

  if (buckets.length > maxBuckets) {
    return buckets.slice(buckets.length - maxBuckets);
  }
  return buckets;
}

const ACTION_LABELS: Record<string, { fr: string; en: string }> = {
  page_view: { fr: "Page vue", en: "Page view" },
  auth_register: { fr: "Inscription compte", en: "Account signup" },
  auth_verify_email: { fr: "E-mail vérifié (OTP)", en: "Email verified (OTP)" },
  auth_login: { fr: "Connexion utilisateur", en: "User login" },
  cv_preview: { fr: "Aperçu CV généré", en: "Resume preview generated" },
  cv_generated: { fr: "CV complet généré (payé)", en: "Full resume generated (paid)" },
  cv_exported: { fr: "Export PDF du CV", en: "Resume PDF export" },
  job_applied: { fr: "Candidature directe envoyée", en: "Direct job application sent" },
  job_external_click: { fr: "Clic lien externe offre", en: "External job link click" },
  checkout_started: { fr: "Paiement initié", en: "Checkout started" },
  checkout_paid: { fr: "Paiement confirmé", en: "Payment confirmed" },
  checkout_failed: { fr: "Paiement échoué / annulé", en: "Payment failed / cancelled" },
  procedure_step_updated: { fr: "Étape procédure mise à jour", en: "Procedure step updated" },
  opportunity_step_updated: { fr: "Étape opportunité mise à jour", en: "Opportunity step updated" },
  guided_assistant_submitted: { fr: "Guide rapide utilisé", en: "Quick assistant submitted" },
  simulator_used: { fr: "Simulateur de coûts utilisé", en: "Cost calculator used" },
  country_preference_changed: { fr: "Pays visiteur modifié", en: "Visitor country changed" },
};

export function getActionLabel(eventName: string, locale: ContentLocale): string {
  const found = ACTION_LABELS[eventName];
  if (found) return found[locale];
  return eventName.replace(/[_-]+/g, " ");
}

const ROUTE_GROUP_LABELS: Record<string, { fr: string; en: string }> = {
  home: { fr: "Accueil", en: "Home" },
  countries: { fr: "Pays", en: "Countries" },
  programs: { fr: "Programmes visa", en: "Visa programs" },
  jobs: { fr: "Emplois", en: "Jobs" },
  opportunities: { fr: "Opportunités", en: "Opportunities" },
  procedures: { fr: "Procédures", en: "Procedures" },
  "cv-studio": { fr: "CV Studio", en: "Resume Studio" },
  simulator: { fr: "Simulateur", en: "Cost calculator" },
  blog: { fr: "Blog & Guides", en: "Blog & Guides" },
  pricing: { fr: "Tarifs", en: "Pricing" },
  "visa-free": { fr: "Sans visa", en: "Visa-free" },
  multinationals: { fr: "Implantations", en: "Multinationals" },
  account: { fr: "Mon espace", en: "Account" },
  about: { fr: "À propos", en: "About" },
  other: { fr: "Autre", en: "Other" },
};

export function getRouteGroupLabel(routeGroup: string, locale: ContentLocale): string {
  const found = ROUTE_GROUP_LABELS[routeGroup];
  if (found) return found[locale];
  return routeGroup;
}

const PRODUCT_LABELS: Record<TariffProductKey, { fr: string; en: string }> = {
  cv_single: { fr: "Export CV unique", en: "Single resume export" },
  cv_pro: { fr: "Pass CV Pro", en: "Resume Pro Pass" },
  job_apply_single: { fr: "Candidature directe", en: "Single job apply" },
  simulator_single: { fr: "Détail simulateur", en: "Calculator unlock" },
  program_pack: { fr: "Pack Programme", en: "Program Pack" },
  opportunity_pack: { fr: "Pack Opportunité", en: "Opportunity Pack" },
  monthly_pass: { fr: "Abonnement Mensuel", en: "Monthly Pass" },
  horizon_pass: { fr: "Pass Horizon (3 mois)", en: "Horizon Pass (3 mo)" },
  expert_review: { fr: "Revue experte", en: "Expert review" },
};

export function getProductLabel(productType: string, locale: ContentLocale): string {
  const found = PRODUCT_LABELS[productType as TariffProductKey];
  if (found) return found[locale];
  return productType;
}

const COUNTRY_DISPLAY_BY_ISO: Record<string, { flag: string; fr: string; en: string }> = {
  CM: { flag: "🇨🇲", fr: "Cameroun", en: "Cameroon" },
  GA: { flag: "🇬🇦", fr: "Gabon", en: "Gabon" },
  CI: { flag: "🇨🇮", fr: "Côte d'Ivoire", en: "Ivory Coast" },
  SN: { flag: "🇸🇳", fr: "Sénégal", en: "Senegal" },
  FR: { flag: "🇫🇷", fr: "France", en: "France" },
  CA: { flag: "🇨🇦", fr: "Canada", en: "Canada" },
  DE: { flag: "🇩🇪", fr: "Allemagne", en: "Germany" },
  US: { flag: "🇺🇸", fr: "États-Unis", en: "United States" },
  GB: { flag: "🇬🇧", fr: "Royaume-Uni", en: "United Kingdom" },
  BE: { flag: "🇧🇪", fr: "Belgique", en: "Belgium" },
  CH: { flag: "🇨🇭", fr: "Suisse", en: "Switzerland" },
  LU: { flag: "🇱🇺", fr: "Luxembourg", en: "Luxembourg" },
  LT: { flag: "🇱🇹", fr: "Lituanie", en: "Lithuania" },
  NL: { flag: "🇳🇱", fr: "Pays-Bas", en: "Netherlands" },
  IE: { flag: "🇮🇪", fr: "Irlande", en: "Ireland" },
  MA: { flag: "🇲🇦", fr: "Maroc", en: "Morocco" },
  TN: { flag: "🇹🇳", fr: "Tunisie", en: "Tunisia" },
  DZ: { flag: "🇩🇿", fr: "Algérie", en: "Algeria" },
  BJ: { flag: "🇧🇯", fr: "Bénin", en: "Benin" },
  TG: { flag: "🇹🇬", fr: "Togo", en: "Togo" },
  CD: { flag: "🇨🇩", fr: "RD Congo", en: "DR Congo" },
  CG: { flag: "🇨🇬", fr: "Congo", en: "Congo" },
  BF: { flag: "🇧🇫", fr: "Burkina Faso", en: "Burkina Faso" },
  ML: { flag: "🇲🇱", fr: "Mali", en: "Mali" },
  GN: { flag: "🇬🇳", fr: "Guinée", en: "Guinea" },
  NG: { flag: "🇳🇬", fr: "Nigeria", en: "Nigeria" },
  GH: { flag: "🇬🇭", fr: "Ghana", en: "Ghana" },
  AE: { flag: "🇦🇪", fr: "Émirats arabes unis", en: "United Arab Emirates" },
  AU: { flag: "🇦🇺", fr: "Australie", en: "Australia" },
  NZ: { flag: "🇳🇿", fr: "Nouvelle-Zélande", en: "New Zealand" },
  PT: { flag: "🇵🇹", fr: "Portugal", en: "Portugal" },
  ES: { flag: "🇪🇸", fr: "Espagne", en: "Spain" },
  CN: { flag: "🇨🇳", fr: "Chine", en: "China" },
  RU: { flag: "🇷🇺", fr: "Russie", en: "Russia" },
};

export function getCountryDisplayFromIso(
  isoCode: string | null | undefined,
  locale: ContentLocale
): { flag: string; label: string } {
  const code = (isoCode || "UNKNOWN").toUpperCase();
  if (code === "UNKNOWN" || code === "XX") {
    return {
      flag: "",
      label: locale === "en" ? "Unknown / Local" : "Inconnu / Local",
    };
  }
  const found = COUNTRY_DISPLAY_BY_ISO[code];
  if (found) {
    return { flag: found.flag, label: found[locale] };
  }
  return { flag: "", label: code };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function csvRow(cells: Array<string | number | null | undefined>): string {
  return cells.map(escapeCsvCell).join(",");
}

export function buildAnalyticsCsv(
  payload: AdminAnalyticsPayload,
  locale: ContentLocale
): string {
  const isEn = locale === "en";
  const fp = payload.firstParty;
  const lines: string[] = [];

  lines.push(
    csvRow([
      isEn ? "Section" : "Section",
      isEn ? "Metric" : "Indicateur",
      isEn ? "Value" : "Valeur",
      isEn ? "Extra" : "Détail",
    ])
  );

  const csvRangeLabel =
    payload.range === "custom" && (payload.customFrom || fp.customFrom) && (payload.customTo || fp.customTo)
      ? `${payload.customFrom || fp.customFrom} -> ${payload.customTo || fp.customTo}`
      : payload.range;
  lines.push(csvRow(["KPI", isEn ? "Range" : "Période", csvRangeLabel, `${fp.since} -> ${fp.until}`]));
  lines.push(csvRow(["KPI", isEn ? "Page views" : "Pages vues", fp.summary.pageViews, fp.summary.pageViewsDeltaPct !== null ? `${fp.summary.pageViewsDeltaPct}%` : ""]));
  lines.push(csvRow(["KPI", isEn ? "Unique visitors" : "Visiteurs uniques", fp.summary.uniqueVisitors, fp.summary.visitorsDeltaPct !== null ? `${fp.summary.visitorsDeltaPct}%` : ""]));
  lines.push(csvRow(["KPI", isEn ? "Sessions" : "Sessions", fp.summary.sessions, `${fp.summary.pagesPerSession} p/session`]));
  lines.push(csvRow(["KPI", isEn ? "Bounce rate (%)" : "Taux de rebond (%)", fp.summary.bounceRatePct, ""]));
  lines.push(csvRow(["KPI", isEn ? "User actions" : "Actions utilisateur", fp.summary.totalActions, fp.summary.actionsDeltaPct !== null ? `${fp.summary.actionsDeltaPct}%` : ""]));
  lines.push(csvRow(["KPI", isEn ? "New accounts" : "Nouveaux comptes", fp.business.newUsersCount, `${fp.business.verifiedUsersCount} verified`]));
  lines.push(csvRow(["KPI", isEn ? "Generated CVs" : "CV générés", fp.business.cvProfilesCount, `ATS ${fp.business.avgAtsScore}%`]));
  lines.push(csvRow(["KPI", isEn ? "Job applications" : "Candidatures envoyées", fp.business.jobApplicationsCount, ""]));
  lines.push(csvRow(["KPI", isEn ? "Paid orders" : "Commandes payées", fp.business.paidOrdersCount, `${fp.business.checkoutConversionPct}%`]));
  lines.push(csvRow(["KPI", isEn ? "Revenue (FCFA)" : "Revenus (FCFA)", fp.business.revenueXaf, `${fp.business.revenueEur} EUR`]));

  if (payload.vercel.status === "connected") {
    lines.push(csvRow(["Vercel", isEn ? "Vercel pageviews" : "Pages vues Vercel", payload.vercel.summary.pageviews, ""]));
    lines.push(csvRow(["Vercel", isEn ? "Vercel visitors" : "Visiteurs Vercel", payload.vercel.summary.visitors, ""]));
  }

  lines.push("");
  lines.push(
    csvRow([
      isEn ? "Time Series Bucket" : "Série temporelle",
      isEn ? "Page views" : "Pages vues",
      isEn ? "Visitors" : "Visiteurs",
      isEn ? "Actions" : "Actions",
      isEn ? "Paid orders" : "Commandes payées",
      isEn ? "Revenue XAF" : "Revenus FCFA",
    ])
  );
  for (const pt of fp.series) {
    lines.push(csvRow([pt.bucket, pt.pageViews, pt.visitors, pt.actions, pt.paidOrders, pt.revenueXaf]));
  }

  lines.push("");
  lines.push(
    csvRow([
      isEn ? "Top Page" : "Page la plus vue",
      isEn ? "Section" : "Section",
      isEn ? "Locale" : "Langue",
      isEn ? "Views" : "Vues",
      isEn ? "Visitors" : "Visiteurs",
      isEn ? "Share %" : "Part %",
    ])
  );
  for (const p of fp.topPages) {
    lines.push(csvRow([p.path, p.routeGroup, p.locale, p.views, p.visitors, p.sharePct]));
  }

  lines.push("");
  lines.push(
    csvRow([
      isEn ? "Top Action" : "Action principale",
      isEn ? "Category" : "Catégorie",
      isEn ? "Count" : "Volume",
      isEn ? "Unique visitors" : "Visiteurs uniques",
      isEn ? "Share %" : "Part %",
    ])
  );
  for (const a of fp.topActions) {
    lines.push(csvRow([getActionLabel(a.eventName, locale), a.category, a.count, a.uniqueVisitors, a.sharePct]));
  }

  lines.push("");
  lines.push(
    csvRow([
      isEn ? "Country ISO" : "Pays ISO",
      isEn ? "Country" : "Nom pays",
      isEn ? "Visits" : "Visites",
      isEn ? "Visitors" : "Visiteurs",
      isEn ? "Share %" : "Part %",
    ])
  );
  for (const c of fp.topCountries) {
    lines.push(csvRow([c.countryCode, getCountryDisplayFromIso(c.countryCode, locale).label, c.visits, c.visitors, c.sharePct]));
  }

  lines.push("");
  lines.push(
    csvRow([
      isEn ? "Funnel Step" : "Étape entonnoir",
      isEn ? "Count" : "Volume",
      isEn ? "From previous %" : "Conversion étape %",
      isEn ? "From start %" : "Conversion globale %",
    ])
  );
  for (const f of fp.business.funnel) {
    lines.push(csvRow([f.key, f.count, f.conversionFromPrevPct ?? "", f.conversionFromStartPct]));
  }

  return lines.join("\n");
}
