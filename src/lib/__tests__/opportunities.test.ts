// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn(() => undefined),
    set: vi.fn(),
    delete: vi.fn(),
  })),
}));

import { resetMemorySnapshotForTests } from "@/db/local-store";
import { INITIAL_OPPORTUNITIES } from "@/db/seed-opportunities";
import {
  getSyncSettings,
  listOpportunities,
  listSyncLogs,
  updateSyncSettings,
} from "@/db/repository";
import { refreshSeasonalOpportunityCatalog } from "@/lib/opportunity-feeds";
import { runWeeklyOpportunitiesSync } from "@/lib/sync-engine";
import { GET as weeklyCronGet } from "@/app/api/v1/cron/weekly-opportunities/route";
import { GET as opportunitiesApiGet } from "@/app/api/v1/opportunities/route";

describe("Catalogue Opportunités (Études, Bourses, Visiteur, Affaires)", () => {
  it("couvre les 4 catégories et respecte les budgets SEO & protocole Zéro Trace d'IA", () => {
    expect(INITIAL_OPPORTUNITIES.length).toBeGreaterThanOrEqual(16);

    const categories = new Set(INITIAL_OPPORTUNITIES.map((o) => o.category));
    expect(categories).toEqual(new Set(["etudes", "bourse", "visiteur", "affaires"]));

    const emojiRegex = /[✨🚀🤖💡🎯🔥⚡🧭🧮💰📄⏱]/u;
    for (const opp of INITIAL_OPPORTUNITIES) {
      expect(opp.seoTitle.length, `FR seoTitle (${opp.slug})`).toBeGreaterThanOrEqual(42);
      expect(opp.seoTitle.length, `FR seoTitle (${opp.slug})`).toBeLessThanOrEqual(64);
      expect(opp.seoTitleEn.length, `EN seoTitle (${opp.slug})`).toBeGreaterThanOrEqual(42);
      expect(opp.seoTitleEn.length, `EN seoTitle (${opp.slug})`).toBeLessThanOrEqual(64);

      expect(opp.seoDescription.length, `FR seoDescription (${opp.slug})`).toBeGreaterThanOrEqual(120);
      expect(opp.seoDescription.length, `FR seoDescription (${opp.slug})`).toBeLessThanOrEqual(160);
      expect(opp.seoDescriptionEn.length, `EN seoDescription (${opp.slug})`).toBeGreaterThanOrEqual(120);
      expect(opp.seoDescriptionEn.length, `EN seoDescription (${opp.slug})`).toBeLessThanOrEqual(160);

      const allText = [
        opp.title,
        opp.titleEn,
        opp.shortSummary,
        opp.shortSummaryEn,
        opp.arrivalSupportNote,
        opp.arrivalSupportNoteEn,
        ...opp.steps.map((s) => `${s.title} ${s.description} ${s.tip}`),
        ...opp.stepsEn.map((s) => `${s.title} ${s.description} ${s.tip}`),
      ].join(" ");
      expect(allText, `Tiret cadratin dans ${opp.slug}`).not.toContain("—");
      expect(allText, `Emoji décoratif dans ${opp.slug}`).not.toMatch(emojiRegex);
    }
  });

  it("calcule automatiquement les fenêtres saisonnières selon le mois de l'année", () => {
    const december = new Date("2026-12-14T10:00:00.000Z");
    const decCatalog = refreshSeasonalOpportunityCatalog(december);
    const cscDec = decCatalog.find((o) => o.slug === "bourse-gouvernementale-chine-csc");
    const daadDec = decCatalog.find((o) => o.slug === "bourse-allemagne-daad-epos");
    expect(cscDec?.status).toBe("ouvert");
    expect(daadDec?.status).toBe("selectif");

    const september = new Date("2026-09-15T10:00:00.000Z");
    const sepCatalog = refreshSeasonalOpportunityCatalog(september);
    const cscSep = sepCatalog.find((o) => o.slug === "bourse-gouvernementale-chine-csc");
    const daadSep = sepCatalog.find((o) => o.slug === "bourse-allemagne-daad-epos");
    expect(cscSep?.status).toBe("selectif");
    expect(daadSep?.status).toBe("ouvert");
  });
});

describe("Moteur de mise à jour automatique hebdomadaire des opportunités", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    vi.restoreAllMocks();
  });

  it("ignore le cron avant 7 jours puis synchronise les flux GOV.UK et Open Canada à l'échéance", async () => {
    const earlyRun = await runWeeklyOpportunitiesSync({
      triggerType: "cron",
      force: false,
    });
    expect(earlyRun.executed).toBe(false);
    expect(earlyRun.reason).toBe("interval_not_elapsed");

    // Simuler 7 jours écoulés
    await updateSyncSettings({
      weeklyIntervalDays: 7,
      syncOpportunitiesEnabled: true,
      nextWeeklySyncAt: new Date(Date.now() - 10_000).toISOString(),
    });

    vi.spyOn(global, "fetch").mockImplementation(async (input) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      if (url.includes("gov.uk/api/search.json")) {
        return new Response(
          JSON.stringify({
            results: [
              {
                title: "Standard Visitor visa",
                description: "Visit the UK for tourism, business meetings, or short study.",
                link: "/standard-visitor",
                public_timestamp: "2026-12-10T10:00:00Z",
              },
              {
                title: "Student visa",
                description: "Apply for a Student visa to study at a UK licensed university.",
                link: "/student-visa",
                public_timestamp: "2026-12-11T10:00:00Z",
              },
            ],
          }),
          { status: 200 }
        );
      }

      if (url.includes("open.canada.ca")) {
        return new Response(
          JSON.stringify({
            success: true,
            result: {
              results: [
                {
                  id: "ca-intl-scholarships-2026",
                  name: "international-scholarships-canada-2026",
                  title: "International Scholarships Program Canada",
                  notes: "Official Global Affairs Canada scholarships for foreign students.",
                  metadata_modified: "2026-12-12T08:00:00Z",
                },
              ],
            },
          }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({}), { status: 200 });
    });

    const dueRun = await runWeeklyOpportunitiesSync({
      triggerType: "cron",
      force: false,
    });
    expect(dueRun.executed).toBe(true);
    expect(dueRun.log?.itemsAdded).toBe(3);
    expect(dueRun.log?.itemsUpdated).toBe(INITIAL_OPPORTUNITIES.length);

    const all = await listOpportunities();
    expect(all.some((o) => o.slug === "ext-uk-standard-visitor")).toBe(true);
    expect(all.some((o) => o.slug === "ext-uk-student-visa")).toBe(true);
    expect(
      all.some((o) => o.slug === "ext-ca-international-scholarships-canada-2026")
    ).toBe(true);

    const updatedSettings = await getSyncSettings();
    const diffDays = Math.round(
      (new Date(updatedSettings.nextWeeklySyncAt!).getTime() -
        new Date(updatedSettings.lastWeeklySyncAt!).getTime()) /
        86_400_000
    );
    expect(diffDays).toBe(7);

    const logs = await listSyncLogs(5);
    expect(logs[0]?.summary).toContain("Synchro hebdo opportunités");
  });

  it("expose les endpoints /api/v1/opportunities et /api/v1/cron/weekly-opportunities", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ results: [], result: { results: [] } }), { status: 200 })
    );

    const apiRes = await opportunitiesApiGet(
      new Request("http://localhost/api/v1/opportunities?category=visiteur&country=emirats")
    );
    expect(apiRes.status).toBe(200);
    const apiJson = await apiRes.json();
    expect(apiJson.success).toBe(true);
    expect(
      apiJson.data.some((o: { slug: string }) => o.slug === "visa-visiteur-dubai-emirats-30-60-jours")
    ).toBe(true);

    const cronRes = await weeklyCronGet(
      new Request("http://localhost/api/v1/cron/weekly-opportunities?force=true")
    );
    expect(cronRes.status).toBe(200);
    const cronJson = await cronRes.json();
    expect(cronJson.success).toBe(true);
    expect(cronJson.data.executed).toBe(true);
  });
});
