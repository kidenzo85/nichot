import { revalidatePath } from "next/cache";
import {
  appendSyncLog,
  backfillAllJobContactEmails,
  deactivateJobsByIds,
  deactivateOpportunitiesByIds,
  getSyncSettings,
  listJobSyncRefs,
  listOpportunitySyncRefs,
  purgeStaleDeactivatedExternalJobs,
  touchProgramsAndCountriesSyncTimestamp,
  updateSyncSettings,
  upsertJobsBatch,
  upsertOpportunitiesBatch,
} from "@/db/repository";
import {
  fetchAllMultiCountryJobFeeds,
  isExcludedEarlyCareerOrRestrictedTitle,
} from "@/lib/job-feeds";
import { fetchWeeklyOpportunityUpdates } from "@/lib/opportunity-feeds";
import { isJobExpired } from "@/lib/job-program-matcher";
import { STATIC_ROUTE_PAIRS } from "@/lib/i18n/routes";
import type { JobRecord, SyncLogRecord, SyncSettingsRecord } from "@/types/domain";

export interface SyncExecutionResult {
  executed: boolean;
  reason?: "auto_sync_disabled" | "interval_not_elapsed";
  settings: SyncSettingsRecord;
  log?: SyncLogRecord;
}

const EXTERNAL_JOB_MAX_AGE_MS = 7 * 86_400_000;
const JOB_REUPSERT_MIN_AGE_MS = 10 * 3_600_000;
const EXTERNAL_OPP_MAX_AGE_MS = 30 * 86_400_000;

function safeRevalidatePaths(): void {
  const paths = [
    ...STATIC_ROUTE_PAIRS.filter((p) => p.indexable).flatMap((p) => [p.fr, p.en]),
    "/sitemap.xml",
    "/llms.txt",
    "/llms-full.txt",
  ];
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {
      // Ignored outside Next.js server request context (e.g. Vitest unit tests)
    }
  }
}

async function syncWeeklyOpportunitiesInternal(): Promise<{
  added: number;
  updated: number;
  deactivated: number;
  sources: Record<string, number>;
  categories: Record<string, number>;
  errors: string[];
}> {
  const existingBefore = await listOpportunitySyncRefs();
  const existingExternalIds = new Set(
    existingBefore.map((o) => o.externalId).filter(Boolean)
  );
  const existingSlugs = new Set(existingBefore.map((o) => o.slug));

  const feedResult = await fetchWeeklyOpportunityUpdates();
  const refreshedIds = new Set(feedResult.opportunities.map((o) => o.id));

  let added = 0;
  let updated = 0;
  for (const opp of feedResult.opportunities) {
    const isNew =
      (!opp.externalId || !existingExternalIds.has(opp.externalId)) &&
      !existingSlugs.has(opp.slug);
    if (isNew) {
      added += 1;
    } else {
      updated += 1;
    }
  }

  await upsertOpportunitiesBatch(feedResult.opportunities);

  const staleIds = existingBefore
    .filter((o) => {
      if (!o.id.startsWith("ext-") || refreshedIds.has(o.id)) return false;
      const ageMs = Date.now() - new Date(o.syncedAt).getTime();
      return Number.isFinite(ageMs) && ageMs > EXTERNAL_OPP_MAX_AGE_MS;
    })
    .map((o) => o.id);

  const deactivated = await deactivateOpportunitiesByIds(staleIds);

  return {
    added,
    updated,
    deactivated,
    sources: feedResult.sourceBreakdown,
    categories: feedResult.categoryBreakdown,
    errors: feedResult.errors,
  };
}

/**
 * Exécute la mise à jour hebdomadaire dédiée aux opportunités
 * (Études, Bourses, Visa Visiteur, Visa d'Affaires).
 */
export async function runWeeklyOpportunitiesSync(options: {
  triggerType: "cron" | "manual" | "startup";
  force?: boolean;
}): Promise<SyncExecutionResult> {
  const startedAt = Date.now();
  const settings = await getSyncSettings({ bypassCache: true });

  if (!options.force && settings.syncOpportunitiesEnabled === false) {
    return { executed: false, reason: "auto_sync_disabled", settings };
  }

  const nextWeeklyMs = settings.nextWeeklySyncAt
    ? new Date(settings.nextWeeklySyncAt).getTime()
    : 0;
  if (!options.force && nextWeeklyMs > 0 && Date.now() < nextWeeklyMs) {
    return { executed: false, reason: "interval_not_elapsed", settings };
  }

  let itemsAdded = 0;
  let itemsUpdated = 0;
  let status: "success" | "partial" | "error" = "success";
  const weeklyDays = Math.max(1, settings.weeklyIntervalDays ?? 7);
  const details: Record<string, unknown> = {
    scope: "weekly_opportunities",
    weeklyIntervalDays: weeklyDays,
  };

  try {
    const res = await syncWeeklyOpportunitiesInternal();
    itemsAdded = res.added;
    itemsUpdated = res.updated;
    details.opportunitySources = res.sources;
    details.opportunityCategories = res.categories;
    details.deactivatedStaleOpportunities = res.deactivated;
    if (res.errors.length > 0) {
      details.opportunityFeedErrors = res.errors;
    }
    if (res.added > 0 || res.deactivated > 0 || options.force) {
      safeRevalidatePaths();
    }
  } catch (err) {
    status = "partial";
    details.error =
      err instanceof Error ? err.message : "Erreur de synchronisation hebdomadaire";
  }

  const nowIso = new Date().toISOString();
  const nextWeeklyIso = new Date(Date.now() + weeklyDays * 86_400_000).toISOString();

  const updatedSettings = await updateSyncSettings({
    lastWeeklySyncAt: nowIso,
    nextWeeklySyncAt: nextWeeklyIso,
    lastStatus: status,
  });

  const durationMs = Date.now() - startedAt;
  const log: SyncLogRecord = {
    id: `sync-weekly-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    triggerType: options.triggerType,
    status,
    itemsAdded,
    itemsUpdated,
    durationMs,
    summary: `Synchro hebdo opportunités (${options.triggerType}) : +${itemsAdded} ajout(s), ${itemsUpdated} mise(s) à jour en ${durationMs} ms (prochain cycle dans ${weeklyDays} j).`,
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

/**
 * Exécute la mise à jour périodique configurée toutes les "X minutes" dans l'admin panel,
 * et déclenche la synchro hebdomadaire des opportunités si son échéance est atteinte.
 * Optimisée pour minimiser les écritures et la bande passante Neon :
 * - N'upsert que les offres nouvelles, modifiées ou non rafraîchies depuis 6h
 * - N'invalide les caches publics que si des contenus ont réellement changé
 * - Ne scanne pas les tables statiques/emails à chaque cycle automatique
 */
export async function runScheduledSync(options: {
  triggerType: "cron" | "manual" | "startup";
  force?: boolean;
  includeWeeklyOpportunities?: boolean;
}): Promise<SyncExecutionResult> {
  const startedAt = Date.now();
  const settings = await getSyncSettings({ bypassCache: true });

  if (!options.force && !settings.autoSyncEnabled) {
    return { executed: false, reason: "auto_sync_disabled", settings };
  }

  const nextDueMs = new Date(settings.nextSyncAt).getTime();
  if (!options.force && Date.now() < nextDueMs) {
    return { executed: false, reason: "interval_not_elapsed", settings };
  }

  let itemsAdded = 0;
  let itemsUpdated = 0;
  let deactivatedCount = 0;
  let weeklyChanged = false;
  let syncedCountriesCount = 0;
  const details: Record<string, unknown> = {
    intervalMinutes: settings.intervalMinutes,
  };
  let status: "success" | "partial" | "error" = "success";
  let weeklyRanAtIso: string | undefined;
  let nextWeeklyIso: string | undefined;

  const weeklyDue =
    Boolean(options.includeWeeklyOpportunities) ||
    (settings.syncOpportunitiesEnabled !== false &&
      Boolean(settings.nextWeeklySyncAt) &&
      Date.now() >= new Date(settings.nextWeeklySyncAt!).getTime());

  try {
    if (settings.syncJobsEnabled) {
      const existingBefore = await listJobSyncRefs();
      const existingByExternalId = new Map(
        existingBefore
          .filter((j) => Boolean(j.externalId))
          .map((j) => [j.externalId as string, j])
      );
      const existingBySlug = new Map(existingBefore.map((j) => [j.slug, j]));

      const feedResult = await fetchAllMultiCountryJobFeeds();
      const refreshedIds = new Set(feedResult.jobs.map((j) => j.id));
      const jobsToUpsert: JobRecord[] = [];
      let skippedUnchanged = 0;
      const nowMs = Date.now();

      for (const job of feedResult.jobs) {
        const existingRef =
          (job.externalId ? existingByExternalId.get(job.externalId) : undefined) ??
          existingBySlug.get(job.slug);

        if (!existingRef) {
          itemsAdded += 1;
          jobsToUpsert.push(job);
          continue;
        }

        const ageSinceSyncMs = nowMs - new Date(existingRef.syncedAt).getTime();
        const titleChanged = existingRef.title !== job.title;
        if (options.force || titleChanged || !Number.isFinite(ageSinceSyncMs) || ageSinceSyncMs >= JOB_REUPSERT_MIN_AGE_MS) {
          itemsUpdated += 1;
          jobsToUpsert.push(job);
        } else {
          skippedUnchanged += 1;
        }
      }

      if (jobsToUpsert.length > 0) {
        await upsertJobsBatch(jobsToUpsert);
      }

      const staleIds = existingBefore
        .filter((j) => {
          if (j.id.startsWith("ext-") && isJobExpired(j.expiresAt, nowMs)) return true;
          if (!j.id.startsWith("ext-") || refreshedIds.has(j.id)) return false;
          if (isExcludedEarlyCareerOrRestrictedTitle(j.title)) return true;
          const ageMs = nowMs - new Date(j.syncedAt).getTime();
          return Number.isFinite(ageMs) && ageMs > EXTERNAL_JOB_MAX_AGE_MS;
        })
        .map((j) => j.id);

      deactivatedCount = await deactivateJobsByIds(staleIds);

      if (weeklyDue || deactivatedCount > 0) {
        const purgedCount = await purgeStaleDeactivatedExternalJobs(30);
        if (purgedCount > 0) {
          details.purgedInactiveJobs = purgedCount;
        }
      }

      if (options.triggerType === "manual" || options.force) {
        const emailBackfill = await backfillAllJobContactEmails();
        details.contactEmailsBackfilled = emailBackfill.updated;
      }

      syncedCountriesCount = Object.keys(feedResult.countryBreakdown).length;
      details.externalJobsFetched = feedResult.jobs.length;
      details.jobsUpserted = jobsToUpsert.length;
      details.jobsSkippedUnchanged = skippedUnchanged;
      details.sources = feedResult.sourceBreakdown;
      details.countries = feedResult.countryBreakdown;
      details.deactivatedStaleJobs = deactivatedCount;
      if (feedResult.errors.length > 0) {
        details.feedErrors = feedResult.errors;
        if (feedResult.jobs.length === 0) {
          status = "partial";
        }
      }
    }

    if (
      settings.syncProgramsEnabled &&
      (options.triggerType === "manual" || options.force || weeklyDue)
    ) {
      const touched = await touchProgramsAndCountriesSyncTimestamp();
      itemsUpdated += touched;
      details.programsAndCountriesRefreshed = touched;
    }

    if (weeklyDue && settings.syncOpportunitiesEnabled !== false) {
      const weeklyRes = await syncWeeklyOpportunitiesInternal();
      itemsAdded += weeklyRes.added;
      itemsUpdated += weeklyRes.updated;
      weeklyChanged = weeklyRes.added > 0 || weeklyRes.deactivated > 0;
      details.weeklyOpportunitiesRefreshed = weeklyRes.updated + weeklyRes.added;
      details.opportunityCategories = weeklyRes.categories;
      weeklyRanAtIso = new Date().toISOString();
      const weeklyDays = Math.max(1, settings.weeklyIntervalDays ?? 7);
      nextWeeklyIso = new Date(Date.now() + weeklyDays * 86_400_000).toISOString();
    }

    if (
      settings.syncBlogCacheEnabled &&
      (itemsAdded > 0 || deactivatedCount > 0 || weeklyChanged || options.force)
    ) {
      safeRevalidatePaths();
      details.isrRevalidated = true;
    }

    if (!settings.syncJobsEnabled && (options.triggerType === "manual" || options.force)) {
      const emailBackfill = await backfillAllJobContactEmails();
      details.contactEmailsBackfilled = emailBackfill.updated;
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
    ...(weeklyRanAtIso ? { lastWeeklySyncAt: weeklyRanAtIso } : {}),
    ...(nextWeeklyIso ? { nextWeeklySyncAt: nextWeeklyIso } : {}),
    lastStatus: status,
  });

  const durationMs = Date.now() - startedAt;
  const countriesSuffix =
    syncedCountriesCount > 0 ? ` sur ${syncedCountriesCount} pays` : "";
  const log: SyncLogRecord = {
    id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    triggerType: options.triggerType,
    status,
    itemsAdded,
    itemsUpdated,
    durationMs,
    summary: `Synchro ${options.triggerType} : +${itemsAdded} ajout(s), ${itemsUpdated} mise(s) à jour${countriesSuffix} en ${durationMs} ms (prochain cycle dans ${updatedSettings.intervalMinutes} min).`,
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
