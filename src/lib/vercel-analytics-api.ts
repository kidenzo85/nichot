import { getOrSetMemoryCache } from "@/db/memory-cache";
import { formatBucketLabel, resolveAnalyticsDateRange } from "@/lib/analytics";
import type { AnalyticsRange, ContentLocale, VercelAnalyticsSnapshot } from "@/types/domain";

const VERCEL_API_BASE = "https://api.vercel.com/v1/query/web-analytics";

interface VercelConfig {
  token: string | null;
  projectId: string | null;
  teamId: string | null;
  teamSlug: string | null;
}

function readVercelConfig(): VercelConfig {
  const token =
    process.env.VERCEL_API_TOKEN?.trim() ||
    process.env.VERCEL_TOKEN?.trim() ||
    null;
  const projectId =
    process.env.VERCEL_PROJECT_ID?.trim() ||
    process.env.VERCEL_PROJECT_NAME?.trim() ||
    null;
  const teamId = process.env.VERCEL_TEAM_ID?.trim() || null;
  const teamSlug = process.env.VERCEL_TEAM_SLUG?.trim() || null;
  return { token, projectId, teamId, teamSlug };
}

function buildDashboardUrl(config: VercelConfig): string {
  if (config.teamSlug && config.projectId) {
    return `https://vercel.com/${encodeURIComponent(config.teamSlug)}/${encodeURIComponent(config.projectId)}/analytics`;
  }
  return "https://vercel.com/dashboard";
}

function buildEmptySnapshot(
  config: VercelConfig,
  partial: Pick<
    VercelAnalyticsSnapshot,
    "status" | "configured" | "messageFr" | "messageEn"
  >
): VercelAnalyticsSnapshot {
  return {
    status: partial.status,
    configured: partial.configured,
    projectId: config.projectId,
    dashboardUrl: buildDashboardUrl(config),
    messageFr: partial.messageFr,
    messageEn: partial.messageEn,
    fetchedAt: new Date().toISOString(),
    summary: {
      pageviews: 0,
      visitors: 0,
      customEventsCount: 0,
      customEventsAvailable: false,
    },
    series: [],
    topPages: [],
    topCountries: [],
    topReferrers: [],
    devices: [],
    browsers: [],
    operatingSystems: [],
    customEvents: [],
  };
}

class VercelHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function queryVercelEndpoint(
  endpoint: string,
  config: VercelConfig,
  params: Record<string, string | number | undefined>
): Promise<unknown> {
  const url = new URL(`${VERCEL_API_BASE}/${endpoint}`);
  if (config.projectId) {
    url.searchParams.set("projectId", config.projectId);
  }
  if (config.teamId) {
    url.searchParams.set("teamId", config.teamId);
  } else if (config.teamSlug) {
    url.searchParams.set("slug", config.teamSlug);
  }
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) {
      url.searchParams.set(k, String(v));
    }
  }

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const errJson = (await response.json()) as { error?: { message?: string }; message?: string };
      message = errJson.error?.message || errJson.message || message;
    } catch {
      // ignore JSON parse error
    }
    throw new VercelHttpError(response.status, message);
  }

  return response.json();
}

function asArray(value: unknown): Array<Record<string, unknown>> {
  if (value && typeof value === "object" && Array.isArray((value as { data?: unknown }).data)) {
    return (value as { data: Array<Record<string, unknown>> }).data;
  }
  return [];
}

function asNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function asString(value: unknown, fallback = "Unknown"): string {
  if (typeof value === "string" && value.trim()) return value.trim();
  return fallback;
}

export async function fetchVercelWebAnalytics(options: {
  range: AnalyticsRange;
  from?: string | null;
  to?: string | null;
  uiLocale?: ContentLocale;
  bypassCache?: boolean;
}): Promise<VercelAnalyticsSnapshot> {
  const config = readVercelConfig();
  if (!config.token || !config.projectId) {
    return buildEmptySnapshot(config, {
      status: "not_configured",
      configured: false,
      messageFr:
        "Le script @vercel/analytics est actif sur le site. Pour afficher directement les métriques edge Vercel ici, ajoutez VERCEL_API_TOKEN et VERCEL_PROJECT_ID (ainsi que VERCEL_TEAM_ID si projet en équipe) dans les variables d'environnement Vercel.",
      messageEn:
        "The @vercel/analytics tracker is active on the site. To pull Vercel edge metrics directly into this panel, configure VERCEL_API_TOKEN and VERCEL_PROJECT_ID (plus VERCEL_TEAM_ID for team projects) in Vercel environment variables.",
    });
  }

  const uiLocale = options.uiLocale ?? "fr";
  const loader = async (): Promise<VercelAnalyticsSnapshot> => {
    const resolved = resolveAnalyticsDateRange(options.range, new Date(), {
      from: options.from,
      to: options.to,
    });
    const sinceParam = resolved.since.toISOString();
    const untilParam = resolved.until.toISOString();

    try {
      const [
        countRes,
        seriesRes,
        pagesRes,
        countriesRes,
        referrersRes,
        devicesRes,
        browsersRes,
        osRes,
        eventsRes,
      ] = await Promise.allSettled([
        queryVercelEndpoint("visits/count", config, {
          since: sinceParam,
          until: untilParam,
        }),
        queryVercelEndpoint("visits/aggregate", config, {
          since: sinceParam,
          until: untilParam,
          by: resolved.granularity,
          limit: 100,
        }),
        queryVercelEndpoint("visits/aggregate", config, {
          since: sinceParam,
          until: untilParam,
          by: "requestPath",
          limit: 20,
        }),
        queryVercelEndpoint("visits/aggregate", config, {
          since: sinceParam,
          until: untilParam,
          by: "country",
          limit: 15,
        }),
        queryVercelEndpoint("visits/aggregate", config, {
          since: sinceParam,
          until: untilParam,
          by: "referrerHostname",
          limit: 15,
        }),
        queryVercelEndpoint("visits/aggregate", config, {
          since: sinceParam,
          until: untilParam,
          by: "deviceType",
          limit: 10,
        }),
        queryVercelEndpoint("visits/aggregate", config, {
          since: sinceParam,
          until: untilParam,
          by: "browserName",
          limit: 10,
        }),
        queryVercelEndpoint("visits/aggregate", config, {
          since: sinceParam,
          until: untilParam,
          by: "osName",
          limit: 10,
        }),
        queryVercelEndpoint("events/aggregate", config, {
          since: sinceParam,
          until: untilParam,
          by: "eventName",
          limit: 20,
        }),
      ]);

      // Check core visits endpoints for auth/plan errors
      const coreResults = [countRes, seriesRes];
      for (const r of coreResults) {
        if (r.status === "rejected" && r.reason instanceof VercelHttpError) {
          if (r.reason.status === 401 || r.reason.status === 403) {
            return buildEmptySnapshot(config, {
              status: "auth_error",
              configured: true,
              messageFr:
                "Accès refusé par l'API Vercel Web Analytics (401/403). Vérifiez VERCEL_API_TOKEN, VERCEL_PROJECT_ID et VERCEL_TEAM_ID.",
              messageEn:
                "Vercel Web Analytics API denied access (401/403). Verify VERCEL_API_TOKEN, VERCEL_PROJECT_ID, and VERCEL_TEAM_ID.",
            });
          }
          if (r.reason.status === 402) {
            return buildEmptySnapshot(config, {
              status: "plan_limited",
              configured: true,
              messageFr:
                "Votre forfait Vercel actuel limite l'accès API à cette plage de données (402). Les statistiques first-party Neon restent disponibles en intégralité.",
              messageEn:
                "Your current Vercel plan limits API access for this query window (402). First-party Neon analytics remain fully available.",
            });
          }
        }
      }

      if (countRes.status === "rejected" && seriesRes.status === "rejected") {
        throw countRes.reason;
      }

      const countData =
        countRes.status === "fulfilled" && countRes.value && typeof countRes.value === "object"
          ? ((countRes.value as { data?: Record<string, unknown> }).data ?? {})
          : {};

      const seriesRows = seriesRes.status === "fulfilled" ? asArray(seriesRes.value) : [];
      const series = seriesRows.map((row) => {
        const ts = asString(row.timestamp, new Date().toISOString());
        return {
          timestamp: ts,
          label: formatBucketLabel(ts, resolved.granularity, uiLocale),
          pageviews: asNumber(row.pageviews),
          visitors: asNumber(row.visitors),
        };
      });

      const pageviews =
        countRes.status === "fulfilled"
          ? asNumber(countData.pageviews)
          : series.reduce((sum, s) => sum + s.pageviews, 0);
      const visitors =
        countRes.status === "fulfilled"
          ? asNumber(countData.visitors)
          : series.reduce((sum, s) => sum + s.visitors, 0);

      const topPages =
        pagesRes.status === "fulfilled"
          ? asArray(pagesRes.value).map((row) => ({
              path: asString(row.requestPath, "/"),
              pageviews: asNumber(row.pageviews),
              visitors: asNumber(row.visitors),
            }))
          : [];

      const topCountries =
        countriesRes.status === "fulfilled"
          ? asArray(countriesRes.value).map((row) => ({
              country: asString(row.country, "UNKNOWN").toUpperCase(),
              pageviews: asNumber(row.pageviews),
              visitors: asNumber(row.visitors),
            }))
          : [];

      const topReferrers =
        referrersRes.status === "fulfilled"
          ? asArray(referrersRes.value).map((row) => ({
              referrer: asString(row.referrerHostname, "direct"),
              pageviews: asNumber(row.pageviews),
              visitors: asNumber(row.visitors),
            }))
          : [];

      const devices =
        devicesRes.status === "fulfilled"
          ? asArray(devicesRes.value).map((row) => ({
              device: asString(row.deviceType, "desktop"),
              pageviews: asNumber(row.pageviews),
              visitors: asNumber(row.visitors),
            }))
          : [];

      const browsers =
        browsersRes.status === "fulfilled"
          ? asArray(browsersRes.value).map((row) => ({
              browser: asString(row.browserName, "Other"),
              pageviews: asNumber(row.pageviews),
              visitors: asNumber(row.visitors),
            }))
          : [];

      const operatingSystems =
        osRes.status === "fulfilled"
          ? asArray(osRes.value).map((row) => ({
              os: asString(row.osName, "Other"),
              pageviews: asNumber(row.pageviews),
              visitors: asNumber(row.visitors),
            }))
          : [];

      const customEventsAvailable = eventsRes.status === "fulfilled";
      const customEvents =
        eventsRes.status === "fulfilled"
          ? asArray(eventsRes.value).map((row) => ({
              eventName: asString(row.eventName, "event"),
              count: asNumber(row.count),
              visitors: asNumber(row.visitors),
            }))
          : [];
      const customEventsCount = customEvents.reduce((sum, item) => sum + item.count, 0);

      return {
        status: "connected",
        configured: true,
        projectId: config.projectId,
        dashboardUrl: buildDashboardUrl(config),
        messageFr: customEventsAvailable
          ? "Connecté à l'API Vercel Web Analytics (pages vues + événements personnalisés)."
          : "Connecté à l'API Vercel Web Analytics (pages vues). Les événements personnalisés Vercel nécessitent un forfait Pro/Enterprise ; les actions détaillées sont suivies par Nichot First-Party.",
        messageEn: customEventsAvailable
          ? "Connected to Vercel Web Analytics API (pageviews + custom events)."
          : "Connected to Vercel Web Analytics API (pageviews). Vercel custom events require a Pro/Enterprise plan; detailed actions are tracked by Nichot First-Party.",
        fetchedAt: new Date().toISOString(),
        summary: {
          pageviews,
          visitors,
          customEventsCount,
          customEventsAvailable,
        },
        series,
        topPages,
        topCountries,
        topReferrers,
        devices,
        browsers,
        operatingSystems,
        customEvents,
      };
    } catch {
      return buildEmptySnapshot(config, {
        status: "error",
        configured: true,
        messageFr:
          "Impossible de joindre l'API Vercel Web Analytics pour le moment. Les données Nichot First-Party restent pleinement opérationnelles.",
        messageEn:
          "Unable to reach the Vercel Web Analytics API right now. Nichot First-Party analytics remain fully operational.",
      });
    }
  };

  if (options.bypassCache) {
    return loader();
  }

  return getOrSetMemoryCache({
    key: `vercel-analytics:${options.range}:${options.from ?? ""}:${options.to ?? ""}:${uiLocale}`,
    tags: ["nichot-analytics"],
    ttlMs: 5 * 60_000,
    fn: loader,
  });
}
