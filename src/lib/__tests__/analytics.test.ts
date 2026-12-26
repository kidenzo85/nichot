// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetMemorySnapshotForTests } from "@/db/local-store";
import { clearMemoryCache } from "@/db/memory-cache";
import {
  getAnalyticsDashboardData,
  insertAnalyticsEvent,
  pruneOldAnalyticsEvents,
} from "@/db/repository";
import {
  buildAnalyticsCsv,
  classifyRouteGroup,
  computeDeltaPct,
  detectLocaleFromPath,
  extractReferrerHost,
  isBotUserAgent,
  isExcludedAdminPath,
  normalizeAnalyticsPath,
  parseUserAgentSummary,
  resolveAnalyticsDateRange,
  sanitizeEventMetadata,
} from "@/lib/analytics";
import { fetchVercelWebAnalytics } from "@/lib/vercel-analytics-api";
import type { AdminAnalyticsPayload, AnalyticsEventRecord } from "@/types/domain";

function makeEvent(overrides: Partial<AnalyticsEventRecord> = {}): AnalyticsEventRecord {
  return {
    id: `evt-${Math.random().toString(36).slice(2, 10)}`,
    eventType: "page_view",
    eventName: "page_view",
    category: "navigation",
    path: "/",
    routeGroup: "home",
    locale: "fr",
    visitorHash: "vhash-1",
    sessionId: "sess-1",
    userId: null,
    countryCode: "CM",
    referrerHost: "direct",
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    deviceType: "mobile",
    browser: "Chrome",
    os: "Android",
    metadata: {},
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("Analytics core helpers", () => {
  it("normalise les chemins, détecte la langue et exclut les routes admin/api", () => {
    expect(normalizeAnalyticsPath("https://www.nichot.com/pays/canada/?utm_source=google#top")).toBe(
      "/pays/canada"
    );
    expect(normalizeAnalyticsPath("//en//countries//canada/")).toBe("/en/countries/canada");
    expect(normalizeAnalyticsPath("")).toBe("/");

    expect(detectLocaleFromPath("/")).toBe("fr");
    expect(detectLocaleFromPath("/pays/canada")).toBe("fr");
    expect(detectLocaleFromPath("/en")).toBe("en");
    expect(detectLocaleFromPath("/en/jobs")).toBe("en");

    expect(classifyRouteGroup("/")).toBe("home");
    expect(classifyRouteGroup("/pays/canada")).toBe("countries");
    expect(classifyRouteGroup("/pays/canada/canada-entree-express")).toBe("programs");
    expect(classifyRouteGroup("/en/countries/canada/canada-entree-express")).toBe("programs");
    expect(classifyRouteGroup("/en/cost-calculator")).toBe("simulator");
    expect(classifyRouteGroup("/simulateur")).toBe("simulator");
    expect(classifyRouteGroup("/blog/mon-guide")).toBe("blog");
    expect(classifyRouteGroup("/en/blog/my-guide")).toBe("blog");
    expect(classifyRouteGroup("/tarifs")).toBe("pricing");
    expect(classifyRouteGroup("/en/pricing")).toBe("pricing");

    expect(isExcludedAdminPath("/admin")).toBe(true);
    expect(isExcludedAdminPath("/en/admin")).toBe(true);
    expect(isExcludedAdminPath("/api/v1/health")).toBe(true);
    expect(isExcludedAdminPath("/pays/canada")).toBe(false);
  });

  it("filtre les bots, analyse le User-Agent et nettoie les métadonnées PII", () => {
    expect(isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true);
    expect(isBotUserAgent("GPTBot/1.0")).toBe(true);
    expect(isBotUserAgent("curl/8.5.0")).toBe(true);
    expect(isBotUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1")).toBe(false);

    expect(
      parseUserAgentSummary(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"
      )
    ).toEqual({ deviceType: "mobile", browser: "Safari", os: "iOS" });

    expect(
      parseUserAgentSummary(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"
      )
    ).toEqual({ deviceType: "desktop", browser: "Edge", os: "Windows" });

    expect(extractReferrerHost("https://www.google.com/search?q=nichot", "www.nichot.com")).toBe(
      "google.com"
    );
    expect(extractReferrerHost("https://www.nichot.com/pays/canada", "www.nichot.com")).toBe(
      "internal"
    );
    expect(extractReferrerHost("", "www.nichot.com")).toBe("direct");

    const sanitized = sanitizeEventMetadata({
      countrySlug: "canada",
      atsScore: 84,
      isPaidExport: true,
      email: "secret@example.com",
      password: "nope",
      apiToken: "tok",
      nested: { ignored: true },
    });
    expect(sanitized).toEqual({
      countrySlug: "canada",
      atsScore: 84,
      isPaidExport: true,
    });
  });

  it("calcule les plages temporelles, les deltas et exporte un CSV valide", () => {
    const now = new Date("2026-12-20T12:00:00.000Z");
    const r24 = resolveAnalyticsDateRange("24h", now);
    expect(r24.granularity).toBe("hour");
    expect(r24.previousSince).not.toBeNull();

    const rToday = resolveAnalyticsDateRange("today", now);
    expect(rToday.since.toISOString()).toBe("2026-12-20T00:00:00.000Z");
    expect(rToday.until.toISOString()).toBe("2026-12-20T12:00:00.000Z");
    expect(rToday.granularity).toBe("hour");

    // 2026-12-20 is a Sunday -> week starts Monday 2026-12-14
    const rWeek = resolveAnalyticsDateRange("week", now);
    expect(rWeek.since.toISOString()).toBe("2026-12-14T00:00:00.000Z");
    expect(rWeek.granularity).toBe("day");

    const rCustomDay = resolveAnalyticsDateRange("custom", now, {
      from: "2026-12-10",
      to: "2026-12-10",
    });
    expect(rCustomDay.since.toISOString()).toBe("2026-12-10T00:00:00.000Z");
    expect(rCustomDay.until.toISOString()).toBe("2026-12-10T23:59:59.999Z");
    expect(rCustomDay.granularity).toBe("hour");
    expect(rCustomDay.customFrom).toBe("2026-12-10");
    expect(rCustomDay.customTo).toBe("2026-12-10");

    // Reversed custom dates are automatically normalized
    const rCustomMulti = resolveAnalyticsDateRange("custom", now, {
      from: "2026-12-18",
      to: "2026-12-12",
    });
    expect(rCustomMulti.since.toISOString()).toBe("2026-12-12T00:00:00.000Z");
    expect(rCustomMulti.until.toISOString()).toBe("2026-12-18T23:59:59.999Z");
    expect(rCustomMulti.granularity).toBe("day");
    expect(rCustomMulti.customFrom).toBe("2026-12-12");
    expect(rCustomMulti.customTo).toBe("2026-12-18");

    const rAll = resolveAnalyticsDateRange("all", now);
    expect(rAll.granularity).toBe("day");
    expect(rAll.previousSince).toBeNull();

    expect(computeDeltaPct(150, 100)).toBe(50);
    expect(computeDeltaPct(50, 100)).toBe(-50);
    expect(computeDeltaPct(10, 0)).toBe(100);
    expect(computeDeltaPct(0, 0)).toBe(0);
    expect(computeDeltaPct(10, null)).toBeNull();
  });
});

describe("Repository analytics aggregations & pruning", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    clearMemoryCache();
  });

  it("agrège les visites, visiteurs, rebond, deltas, actions, entonnoir et purge les anciens événements", async () => {
    const now = Date.now();
    // Current window events
    await insertAnalyticsEvent(
      makeEvent({
        visitorHash: "u1",
        sessionId: "s1",
        path: "/pays/canada",
        routeGroup: "countries",
        countryCode: "CM",
        referrerHost: "google.com",
        utmSource: "google",
        createdAt: new Date(now - 60 * 60_000).toISOString(),
      })
    );
    await insertAnalyticsEvent(
      makeEvent({
        visitorHash: "u1",
        sessionId: "s1",
        path: "/cv-studio",
        routeGroup: "cv-studio",
        countryCode: "CM",
        createdAt: new Date(now - 10 * 60_000).toISOString(),
      })
    );
    await insertAnalyticsEvent(
      makeEvent({
        visitorHash: "u2",
        sessionId: "s2",
        path: "/en/jobs",
        routeGroup: "jobs",
        locale: "en",
        countryCode: "FR",
        deviceType: "desktop",
        browser: "Firefox",
        os: "Linux",
        createdAt: new Date(now - 2 * 60 * 60_000).toISOString(),
      })
    );
    await insertAnalyticsEvent(
      makeEvent({
        eventType: "action",
        eventName: "cv_generated",
        category: "cv",
        visitorHash: "u1",
        sessionId: "s1",
        path: "/cv-studio",
        routeGroup: "cv-studio",
        metadata: { standardCountry: "canada", atsScore: 88 },
        createdAt: new Date(now - 5 * 60_000).toISOString(),
      })
    );

    // Previous 7d window event (9 days ago)
    await insertAnalyticsEvent(
      makeEvent({
        visitorHash: "u-old",
        sessionId: "s-old",
        path: "/",
        createdAt: new Date(now - 9 * 86_400_000).toISOString(),
      })
    );

    // Very old event (120 days ago) for pruning test
    await insertAnalyticsEvent(
      makeEvent({
        visitorHash: "u-ancient",
        sessionId: "s-ancient",
        path: "/blog/old",
        createdAt: new Date(now - 120 * 86_400_000).toISOString(),
      })
    );

    const report = await getAnalyticsDashboardData({
      range: "7d",
      localeFilter: "all",
      categoryFilter: "all",
      uiLocale: "fr",
    });

    expect(report.summary.pageViews).toBe(3);
    expect(report.summary.uniqueVisitors).toBe(2);
    expect(report.summary.sessions).toBe(2);
    expect(report.summary.totalActions).toBe(1);
    expect(report.summary.bounceRatePct).toBe(50);
    expect(report.summary.activeNowVisitors).toBe(1);
    expect(report.summary.pageViewsDeltaPct).toBe(200);
    expect(report.topPages[0].views).toBe(1);
    expect(report.topActions[0].eventName).toBe("cv_generated");
    expect(report.topCountries.map((c) => c.countryCode)).toContain("CM");
    expect(report.topUtmSources[0]?.key).toBe("google");
    expect(report.business.funnel).toHaveLength(7);

    // Filtered EN only
    const enReport = await getAnalyticsDashboardData({
      range: "7d",
      localeFilter: "en",
      categoryFilter: "all",
      uiLocale: "en",
    });
    expect(enReport.summary.pageViews).toBe(1);
    expect(enReport.topPages[0].path).toBe("/en/jobs");

    // CSV export check
    const payload: AdminAnalyticsPayload = {
      generatedAt: new Date().toISOString(),
      range: "7d",
      localeFilter: "all",
      categoryFilter: "all",
      firstParty: report,
      vercel: {
        status: "not_configured",
        configured: false,
        projectId: null,
        dashboardUrl: "https://vercel.com/dashboard",
        messageFr: "",
        messageEn: "",
        fetchedAt: new Date().toISOString(),
        summary: { pageviews: 0, visitors: 0, customEventsCount: 0, customEventsAvailable: false },
        series: [],
        topPages: [],
        topCountries: [],
        topReferrers: [],
        devices: [],
        browsers: [],
        operatingSystems: [],
        customEvents: [],
      },
    };
    const csv = buildAnalyticsCsv(payload, "fr");
    expect(csv).toContain("Pages vues");
    expect(csv).toContain("/pays/canada");
    expect(csv).toContain("CV complet généré (payé)");

    // Prune > 90 days
    const pruned = await pruneOldAnalyticsEvents(90);
    expect(pruned.deletedCount).toBe(1);
  });
});

describe("Vercel Web Analytics REST API client", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    clearMemoryCache();
    delete process.env.VERCEL_API_TOKEN;
    delete process.env.VERCEL_TOKEN;
    delete process.env.VERCEL_PROJECT_ID;
    delete process.env.VERCEL_PROJECT_NAME;
    delete process.env.VERCEL_TEAM_ID;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("retourne not_configured si les variables Vercel API sont absentes", async () => {
    const snap = await fetchVercelWebAnalytics({ range: "7d" });
    expect(snap.status).toBe("not_configured");
    expect(snap.configured).toBe(false);
  });

  it("se connecte à l'API Vercel Web Analytics et gère un 402 sur events/aggregate", async () => {
    process.env.VERCEL_API_TOKEN = "test-vercel-token";
    process.env.VERCEL_PROJECT_ID = "prj_test_123";
    process.env.VERCEL_TEAM_ID = "team_test_123";

    vi.spyOn(global, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/visits/count")) {
        return new Response(JSON.stringify({ data: { pageviews: 420, visitors: 210 } }), {
          status: 200,
        });
      }
      if (url.includes("/events/aggregate")) {
        return new Response(JSON.stringify({ error: { message: "Pro plan required" } }), {
          status: 402,
        });
      }
      if (url.includes("by=day")) {
        return new Response(
          JSON.stringify({
            data: [{ timestamp: "2026-12-19T00:00:00.000Z", pageviews: 120, visitors: 60 }],
          }),
          { status: 200 }
        );
      }
      if (url.includes("by=requestPath")) {
        return new Response(
          JSON.stringify({
            data: [{ requestPath: "/pays/canada", pageviews: 90, visitors: 45 }],
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    });

    const snap = await fetchVercelWebAnalytics({ range: "7d", bypassCache: true });
    expect(snap.status).toBe("connected");
    expect(snap.summary.pageviews).toBe(420);
    expect(snap.summary.visitors).toBe(210);
    expect(snap.summary.customEventsAvailable).toBe(false);
    expect(snap.topPages[0]?.path).toBe("/pays/canada");
  });

  it("mappe les erreurs 401/403 vers auth_error", async () => {
    process.env.VERCEL_API_TOKEN = "bad-token";
    process.env.VERCEL_PROJECT_ID = "prj_test_123";

    vi.spyOn(global, "fetch").mockImplementation(async () => {
      return new Response(JSON.stringify({ error: { message: "Unauthorized" } }), {
        status: 401,
      });
    });

    const snap = await fetchVercelWebAnalytics({ range: "7d", bypassCache: true });
    expect(snap.status).toBe("auth_error");
  });
});
