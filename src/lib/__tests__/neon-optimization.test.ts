import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetMemorySnapshotForTests } from "@/db/local-store";
import {
  clearMemoryCache,
  getOrSetMemoryCache,
  invalidateMemoryTag,
  isNeonQuotaError,
  isWithinDataCacheSizeLimit,
} from "@/db/memory-cache";
import {
  getBlogPostTranslations,
  getPlatformStats,
  getSitemapSnapshot,
  listBlogPostSummaries,
  listJobSyncRefs,
  listJobs,
  updateSyncSettings,
  upsertJobsBatch,
} from "@/db/repository";
import { ensureNeonBootstrap } from "@/db/neon-bootstrap";
import { runScheduledSync } from "@/lib/sync-engine";
import type { JobRecord } from "@/types/domain";

describe("Optimisations bande passante Neon", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    clearMemoryCache();
    vi.restoreAllMocks();
  });

  it("listJobSyncRefs retourne uniquement les champs légers nécessaires à la synchronisation", async () => {
    const refs = await listJobSyncRefs();
    expect(refs.length).toBeGreaterThan(0);
    const first = refs[0] as unknown as Record<string, unknown>;
    expect(first).toHaveProperty("id");
    expect(first).toHaveProperty("slug");
    expect(first).toHaveProperty("title");
    expect(first).toHaveProperty("syncedAt");
    expect(first).not.toHaveProperty("description");
    expect(first).not.toHaveProperty("requirements");
    expect(first).not.toHaveProperty("keywords");
  });

  it("upsertJobsBatch insère et met à jour plusieurs offres en lot", async () => {
    const nowIso = new Date().toISOString();
    const batch: JobRecord[] = [
      {
        id: "ext-batch-1",
        slug: "ext-batch-1-dev",
        externalId: "batch-1",
        title: "Développeur TypeScript Senior",
        company: "Acme Global",
        countrySlug: "canada",
        city: "Montréal",
        jobScope: "international",
        visaSponsorship: true,
        remoteAllowed: true,
        sector: "Technologie",
        contractType: "CDI",
        salaryLabel: "95 000 CAD / an",
        experienceLevel: "5+ ans",
        languages: ["Français", "Anglais"],
        description: "Poste ouvert avec parrainage visa.",
        requirements: ["TypeScript", "Next.js"],
        keywords: ["typescript", "canada"],
        applyUrl: "https://example.com/apply/1",
        contactEmail: "jobs@acme-global.example",
        sourceName: "BatchTest",
        isFeatured: false,
        isActive: true,
        publishedAt: nowIso,
        syncedAt: nowIso,
      },
      {
        id: "ext-batch-2",
        slug: "ext-batch-2-data",
        externalId: "batch-2",
        title: "Data Engineer",
        company: "Nordic Cloud",
        countrySlug: "allemagne",
        city: "Berlin",
        jobScope: "international",
        visaSponsorship: true,
        remoteAllowed: false,
        sector: "Technologie",
        contractType: "CDI",
        salaryLabel: "75 000 EUR / an",
        experienceLevel: "3+ ans",
        languages: ["Anglais"],
        description: "Data pipelines PostgreSQL.",
        requirements: ["SQL", "Python"],
        keywords: ["sql", "berlin"],
        applyUrl: "https://example.com/apply/2",
        contactEmail: null,
        sourceName: "BatchTest",
        isFeatured: false,
        isActive: true,
        publishedAt: nowIso,
        syncedAt: nowIso,
      },
    ];

    await upsertJobsBatch(batch);
    const jobs = await listJobs({ query: "Acme Global" });
    expect(jobs.some((j) => j.id === "ext-batch-1")).toBe(true);
  });

  it("ensureNeonBootstrap s'exécute sans erreur sans DATABASE_URL", async () => {
    await expect(ensureNeonBootstrap()).resolves.toBeUndefined();
  });

  it("ensureNeonBootstrap crée toutes les tables référencées avant les tables qui en dépendent", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "src/db/neon-bootstrap.ts"),
      "utf8"
    );
    const createRegex = /CREATE TABLE IF NOT EXISTS\s+([a-z_]+)\s*\(([\s\S]*?)\)\s*`;/g;
    const createdTables = new Set<string>();
    let match: RegExpExecArray | null;

    while ((match = createRegex.exec(source)) !== null) {
      const tableName = match[1];
      const body = match[2];
      const refRegex = /REFERENCES\s+([a-z_]+)\s*\(/g;
      let refMatch: RegExpExecArray | null;
      while ((refMatch = refRegex.exec(body)) !== null) {
        const targetTable = refMatch[1];
        expect(
          createdTables.has(targetTable),
          `La table "${tableName}" référence "${targetTable}" avant sa création.`
        ).toBe(true);
      }
      createdTables.add(tableName);
    }

    expect(createdTables.has("users")).toBe(true);
    expect(createdTables.has("job_applications")).toBe(true);
  });

  it("getOrSetMemoryCache coalesces les requêtes concurrentes et invalide par tag", async () => {
    let calls = 0;
    const loader = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 15));
      return { ok: true, count: calls };
    };

    const [a, b] = await Promise.all([
      getOrSetMemoryCache({
        key: "test-singleflight",
        tags: ["tag-a"],
        ttlMs: 10_000,
        fn: loader,
        bypassInTests: false,
      }),
      getOrSetMemoryCache({
        key: "test-singleflight",
        tags: ["tag-a"],
        ttlMs: 10_000,
        fn: loader,
        bypassInTests: false,
      }),
    ]);

    expect(calls).toBe(1);
    expect(a.count).toBe(1);
    expect(b.count).toBe(1);

    const c = await getOrSetMemoryCache({
      key: "test-singleflight",
      tags: ["tag-a"],
      ttlMs: 10_000,
      fn: loader,
      bypassInTests: false,
    });
    expect(calls).toBe(1);
    expect(c.count).toBe(1);

    invalidateMemoryTag("tag-a");
    const d = await getOrSetMemoryCache({
      key: "test-singleflight",
      tags: ["tag-a"],
      ttlMs: 10_000,
      fn: loader,
      bypassInTests: false,
    });
    expect(calls).toBe(2);
    expect(d.count).toBe(2);
  });

  it("protège Next.js Data Cache contre les entrées dépassant 1.8 Mo et détecte les erreurs quota Neon", () => {
    expect(isWithinDataCacheSizeLimit({ small: "ok" })).toBe(true);
    const oversized = { payload: "x".repeat(1_900_000) };
    expect(isWithinDataCacheSizeLimit(oversized)).toBe(false);

    expect(
      isNeonQuotaError(new Error("You have exceeded your monthly public network transfer quota"))
    ).toBe(true);
    expect(isNeonQuotaError(new Error("Connection timeout"))).toBe(false);
  });

  it("listBlogPostSummaries, getBlogPostTranslations, getPlatformStats et getSitemapSnapshot restent légers", async () => {
    const summaries = await listBlogPostSummaries(false, "fr");
    expect(summaries.length).toBeGreaterThan(0);
    for (const post of summaries) {
      expect(post.contentMarkdown).toBe("");
      expect(post.title.length).toBeGreaterThan(5);
      expect(post.excerpt.length).toBeGreaterThan(10);
    }

    const firstGroup = summaries[0].translationGroup;
    const pair = await getBlogPostTranslations(firstGroup);
    expect(pair.fr?.slug).toBe(summaries[0].slug);
    expect(pair.en?.translationGroup).toBe(firstGroup);

    const stats = await getPlatformStats();
    expect(stats.countriesCount).toBeGreaterThanOrEqual(16);
    expect(stats.programsCount).toBeGreaterThanOrEqual(10);
    expect(stats.jobsCount).toBeGreaterThan(0);

    const sitemap = await getSitemapSnapshot();
    expect(sitemap.countries.length).toBe(stats.countriesCount);
    expect(sitemap.posts.length).toBeGreaterThanOrEqual(summaries.length * 2);
  });

  it("runScheduledSync ignore les offres déjà synchronisées récemment et évite de toucher les tables statiques en cron auto", async () => {
    const nowIso = new Date().toISOString();
    await upsertJobsBatch([
      {
        id: "ext-an-unchanged-job",
        slug: "ext-unchanged-job",
        externalId: "arbeitnow:unchanged-job",
        title: "Cloud Platform Engineer",
        company: "Berlin Cloud GmbH",
        countrySlug: "allemagne",
        city: "Berlin, Germany",
        jobScope: "international",
        visaSponsorship: true,
        remoteAllowed: true,
        sector: "Informatique & Tech",
        contractType: "CDI / Temps plein",
        salaryLabel: "Selon profil",
        experienceLevel: "2+ ans",
        languages: ["Anglais"],
        description: "Cloud role.",
        requirements: ["Cloud"],
        keywords: ["Cloud"],
        applyUrl: "https://example.com/unchanged",
        contactEmail: "jobs@berlincloud.example",
        sourceName: "Arbeitnow Live Feed",
        isFeatured: false,
        isActive: true,
        publishedAt: nowIso,
        syncedAt: nowIso,
      },
    ]);

    await updateSyncSettings({
      autoSyncEnabled: true,
      syncJobsEnabled: true,
      syncProgramsEnabled: true,
      nextSyncAt: new Date(Date.now() - 5_000).toISOString(),
      nextWeeklySyncAt: new Date(Date.now() + 5 * 86_400_000).toISOString(),
    });

    vi.spyOn(global, "fetch").mockImplementation(async (input) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      if (url.includes("arbeitnow.com")) {
        return new Response(
          JSON.stringify({
            data: [
              {
                slug: "unchanged-job",
                title: "Cloud Platform Engineer",
                company_name: "Berlin Cloud GmbH",
                location: "Berlin, Germany",
                remote: true,
                tags: ["Cloud"],
                url: "https://example.com/unchanged",
              },
            ],
          }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({ jobs: [], content: [] }), { status: 200 });
    });

    const result = await runScheduledSync({ triggerType: "cron", force: false });
    expect(result.executed).toBe(true);
    expect(result.log?.itemsAdded).toBe(0);
    expect(result.log?.details.jobsUpserted).toBe(0);
    expect(result.log?.details.jobsSkippedUnchanged).toBe(1);
    expect(result.log?.details.programsAndCountriesRefreshed).toBeUndefined();
    expect(result.log?.details.isrRevalidated).toBeUndefined();
  });
});
