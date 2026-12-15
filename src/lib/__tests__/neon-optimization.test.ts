import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { resetMemorySnapshotForTests } from "@/db/local-store";
import {
  listJobSyncRefs,
  listJobs,
  upsertJobsBatch,
} from "@/db/repository";
import { ensureNeonBootstrap } from "@/db/neon-bootstrap";
import type { JobRecord } from "@/types/domain";

describe("Optimisations bande passante Neon", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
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
});
