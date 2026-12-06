import { revalidatePath } from "next/cache";
import {
  appendSyncLog,
  createOrUpdateJob,
  getSyncSettings,
  listJobs,
  touchProgramsAndCountriesSyncTimestamp,
  updateSyncSettings,
} from "@/db/repository";
import type { JobRecord, SyncLogRecord, SyncSettingsRecord } from "@/types/domain";

export interface SyncExecutionResult {
  executed: boolean;
  reason?: "auto_sync_disabled" | "interval_not_elapsed";
  settings: SyncSettingsRecord;
  log?: SyncLogRecord;
}

interface ArbeitnowApiJob {
  slug?: string;
  company_name?: string;
  title?: string;
  description?: string;
  remote?: boolean;
  url?: string;
  tags?: string[];
  job_types?: string[];
  location?: string;
  created_at?: number;
}

function mapLocationToCountrySlug(location: string): string {
  const lower = location.toLowerCase();
  if (lower.includes("germany") || lower.includes("berlin") || lower.includes("munich")) {
    return "allemagne";
  }
  if (lower.includes("france") || lower.includes("paris") || lower.includes("lyon")) {
    return "france";
  }
  if (lower.includes("canada") || lower.includes("toronto") || lower.includes("montreal")) {
    return "canada";
  }
  if (lower.includes("lithuania") || lower.includes("vilnius") || lower.includes("kaunas")) {
    return "lituanie";
  }
  if (lower.includes("china") || lower.includes("shanghai") || lower.includes("shenzhen")) {
    return "chine";
  }
  if (lower.includes("russia") || lower.includes("moscow")) {
    return "russie";
  }
  if (lower.includes("cameroon") || lower.includes("douala") || lower.includes("yaounde")) {
    return "cameroun";
  }
  if (lower.includes("united states") || lower.includes("usa") || lower.includes("austin")) {
    return "usa";
  }
  return "allemagne";
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 420);
}

async function fetchExternalArbeitnowJobs(): Promise<JobRecord[]> {
  try {
    const response = await fetch("https://www.arbeitnow.com/api/job-board-api", {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { data?: ArbeitnowApiJob[] };
    const items = payload.data ?? [];
    const nowIso = new Date().toISOString();

    return items.slice(0, 6).map((item, idx) => {
      const slugBase = (item.slug || `ext-arbeitnow-${idx}`)
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "-")
        .slice(0, 72);
      const location = item.location || "Europe";
      const countrySlug = mapLocationToCountrySlug(location);
      const tags = (item.tags ?? []).slice(0, 5);
      const descriptionText = stripHtmlTags(item.description || "");
      const hasVisaKeyword =
        descriptionText.toLowerCase().includes("visa") ||
        tags.some((t) => t.toLowerCase().includes("visa"));

      return {
        id: `ext-an-${slugBase}`,
        slug: `ext-${slugBase}`,
        externalId: `arbeitnow:${item.slug || idx}`,
        title: item.title || "Poste International Tech & Opérations",
        company: item.company_name || "Entreprise Partenaire Europe",
        countrySlug,
        city: location,
        jobScope: "international",
        visaSponsorship: hasVisaKeyword || Boolean(item.remote),
        remoteAllowed: Boolean(item.remote),
        sector: tags[0] || "Informatique & Tech",
        contractType: item.job_types?.[0] || "CDI",
        salaryLabel: "Selon profil et barème local",
        experienceLevel: "2+ ans",
        languages: ["Anglais"],
        description:
          descriptionText ||
          "Opportunité internationale synchronisée automatiquement via flux partenaire.",
        requirements: tags.length > 0 ? tags : ["Expérience confirmée", "Anglais B2"],
        keywords: tags.length > 0 ? tags : ["International", "Europe"],
        applyUrl: item.url || "https://www.arbeitnow.com/",
        sourceName: "Arbeitnow Live Feed",
        isFeatured: false,
        isActive: true,
        publishedAt: item.created_at
          ? new Date(item.created_at * 1000).toISOString()
          : nowIso,
        syncedAt: nowIso,
      } satisfies JobRecord;
    });
  } catch {
    return [];
  }
}

function safeRevalidatePaths(): void {
  const paths = [
    "/",
    "/pays",
    "/emplois",
    "/blog",
    "/procedures",
    "/simulateur",
    "/sans-visa",
    "/implantations",
    "/a-propos",
    "/sitemap.xml",
    "/llms.txt",
  ];
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {
      // Ignoré hors contexte serveur Next.js (ex: tests unitaires Vitest)
    }
  }
}

/**
 * Exécute la mise à jour périodique configurée toutes les "X minutes" dans l'admin panel.
 */
export async function runScheduledSync(options: {
  triggerType: "cron" | "manual" | "startup";
  force?: boolean;
}): Promise<SyncExecutionResult> {
  const startedAt = Date.now();
  const settings = await getSyncSettings();

  if (!options.force && !settings.autoSyncEnabled) {
    return { executed: false, reason: "auto_sync_disabled", settings };
  }

  const nextDueMs = new Date(settings.nextSyncAt).getTime();
  if (!options.force && Date.now() < nextDueMs) {
    return { executed: false, reason: "interval_not_elapsed", settings };
  }

  let itemsAdded = 0;
  let itemsUpdated = 0;
  const details: Record<string, unknown> = {
    intervalMinutes: settings.intervalMinutes,
  };
  let status: "success" | "partial" | "error" = "success";

  try {
    if (settings.syncJobsEnabled) {
      const existingBefore = await listJobs();
      const existingExternalIds = new Set(
        existingBefore.map((j) => j.externalId).filter(Boolean)
      );
      const fetchedJobs = await fetchExternalArbeitnowJobs();
      for (const job of fetchedJobs) {
        if (job.externalId && !existingExternalIds.has(job.externalId)) {
          itemsAdded += 1;
        } else {
          itemsUpdated += 1;
        }
        await createOrUpdateJob(job);
      }
      details.externalJobsFetched = fetchedJobs.length;
    }

    if (settings.syncProgramsEnabled) {
      const touched = await touchProgramsAndCountriesSyncTimestamp();
      itemsUpdated += touched;
      details.programsAndCountriesRefreshed = touched;
    }

    if (settings.syncBlogCacheEnabled) {
      safeRevalidatePaths();
      details.isrRevalidated = true;
    }
  } catch (err) {
    status = "partial";
    details.error = err instanceof Error ? err.message : "Erreur de synchronisation";
  }

  const nowIso = new Date().toISOString();
  const nextIso = new Date(
    Date.now() + settings.intervalMinutes * 60_000
  ).toISOString();

  const updatedSettings = await updateSyncSettings({
    lastSyncAt: nowIso,
    nextSyncAt: nextIso,
    lastStatus: status,
  });

  const durationMs = Date.now() - startedAt;
  const log: SyncLogRecord = {
    id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    triggerType: options.triggerType,
    status,
    itemsAdded,
    itemsUpdated,
    durationMs,
    summary: `Synchro ${options.triggerType} : +${itemsAdded} ajout(s), ${itemsUpdated} mise(s) à jour en ${durationMs} ms (prochain cycle dans ${updatedSettings.intervalMinutes} min).`,
    details,
    createdAt: nowIso,
  };

  await appendSyncLog(log);

  return {
    executed: true,
    settings: updatedSettings,
    log,
  };
}
