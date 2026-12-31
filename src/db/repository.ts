import { and, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { revalidateTag, unstable_cache } from "next/cache";
import { getNeonDb, getNeonSqlClient, isNeonConfigured } from "./index";
import {
  backfillMissingNeonJobContactEmails,
  ensureNeonBootstrap,
} from "./neon-bootstrap";
import {
  getOrSetMemoryCache,
  invalidateMemoryTag,
  isNeonQuotaCircuitOpen,
  isWithinDataCacheSizeLimit,
  tripNeonQuotaCircuit,
} from "./memory-cache";
import {
  analyticsEvents,
  blogPosts,
  countries,
  cvProfiles,
  immigrationPrograms,
  jobApplications,
  jobs,
  multinationalAlerts,
  opportunities,
  orders,
  pricingSettings,
  procedureProgress,
  supportSettings,
  syncLogs,
  syncSettings,
  users,
} from "./schema";
import { readLocalSnapshot, writeLocalSnapshot } from "./local-store";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "./seed-countries";
import { INITIAL_JOBS } from "./seed-jobs";
import { INITIAL_BLOG_POSTS } from "./seed-blog";
import { INITIAL_MULTINATIONAL_ALERTS } from "./seed-multinationals";
import { INITIAL_OPPORTUNITIES } from "./seed-opportunities";
import {
  computeDeltaPct,
  formatBucketKey,
  formatBucketLabel,
  generateTimeBuckets,
  resolveAnalyticsDateRange,
  roundPct,
} from "@/lib/analytics";
import { resolveJobContactEmail } from "@/lib/job-email";
import {
  inferEligibleProgramSlugs,
  isJobExpired,
  resolveJobExpiresAt,
} from "@/lib/job-program-matcher";
import {
  INITIAL_SUPER_ADMIN_EMAIL,
  isValidUserRole,
  type UserRole,
} from "@/lib/roles";
import {
  cloneDefaultPlatformPricing,
  normalizePricingConfig,
} from "@/lib/pricing-defaults";
import {
  cloneDefaultSupportSettings,
  normalizeSupportSettings,
} from "@/lib/support-config";
import type {
  AnalyticsActionItem,
  AnalyticsBreakdownItem,
  AnalyticsCountryItem,
  AnalyticsEventCategory,
  AnalyticsEventRecord,
  AnalyticsFunnelStep,
  AnalyticsMetadataValue,
  AnalyticsProductRevenueItem,
  AnalyticsRange,
  AnalyticsRouteGroupItem,
  AnalyticsTimeSeriesPoint,
  AnalyticsTopPageItem,
  BlogPostRecord,
  ContentLocale,
  CountryRecord,
  CvProfileRecord,
  ExchangeRatesConfig,
  FirstPartyAnalyticsReport,
  ImmigrationProgramRecord,
  JobApplicationRecord,
  JobRecord,
  JobScope,
  MultinationalAlertRecord,
  OpportunityCategory,
  OpportunityRecord,
  OrderRecord,
  PlatformPricingConfig,
  PremiumActionKey,
  PremiumActionsConfig,
  ProcedureProgressRecord,
  ProductTariffConfig,
  SupportSettingsRecord,
  SyncLogRecord,
  SyncSettingsRecord,
  TariffProductKey,
  UserRecord,
} from "@/types/domain";
import { PREMIUM_ACTION_KEYS } from "@/lib/premium-actions";

export const CACHE_TAGS = {
  countries: "nichot-countries",
  programs: "nichot-programs",
  opportunities: "nichot-opportunities",
  jobs: "nichot-jobs",
  blog: "nichot-blog",
  multinationals: "nichot-multinationals",
  syncSettings: "nichot-sync-settings",
  pricing: "nichot-pricing-settings",
  support: "nichot-support-settings",
  analytics: "nichot-analytics",
  stats: "nichot-stats",
  sitemap: "nichot-sitemap",
} as const;

export function userCacheTag(userId: string): string {
  return `nichot-user-${userId}`;
}

const ACTIVE_JOBS_LIMIT = 250;
const SITEMAP_JOBS_LIMIT = 500;

async function withDataCache<T>(
  fn: () => Promise<T>,
  keyParts: string[],
  tags: string[],
  revalidate: number,
  memoryTtlSeconds?: number
): Promise<T> {
  if (process.env.VITEST || !isNeonConfigured()) {
    return fn();
  }

  const l1TtlMs = Math.max(1, memoryTtlSeconds ?? Math.min(revalidate, 900)) * 1000;
  return getOrSetMemoryCache({
    key: keyParts.join(":"),
    tags,
    ttlMs: l1TtlMs,
    fn: async () => {
      try {
        const cached = unstable_cache(
          async () => {
            const value = await fn();
            if (!isWithinDataCacheSizeLimit(value)) {
              throw new Error("DATA_CACHE_SIZE_LIMIT_EXCEEDED");
            }
            return value;
          },
          keyParts,
          { tags, revalidate }
        );
        return await cached();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg.includes("incrementalCache") || msg.includes("DATA_CACHE_SIZE_LIMIT_EXCEEDED")) {
          return fn();
        }
        throw err;
      }
    },
  });
}

async function withSeedFallback<T>(label: string, fn: () => Promise<T>, fallback: () => T): Promise<T> {
  if (!process.env.VITEST && isNeonQuotaCircuitOpen()) {
    return fallback();
  }
  try {
    return await fn();
  } catch (err) {
    tripNeonQuotaCircuit(err);
    console.warn(`[Nichot DB] Fallback statique activé (${label}):`, err instanceof Error ? err.message : err);
    return fallback();
  }
}

function safeRevalidateTag(tag: string): void {
  invalidateMemoryTag(tag);
  if (process.env.VITEST) return;
  try {
    revalidateTag(tag, "max");
  } catch {
    // Ignoré hors contexte serveur Next.js
  }
}

function toIso(d: Date | string): string {
  return d instanceof Date ? d.toISOString() : d;
}

export interface JobQueryFilters {
  countrySlug?: string;
  jobScope?: JobScope | "all";
  sector?: string;
  programSlug?: string;
  visaOnly?: boolean;
  includeExpired?: boolean;
  query?: string;
}

export async function listCountries(): Promise<CountryRecord[]> {
  if (!isNeonConfigured()) {
    return [...readLocalSnapshot().countries].sort((a, b) => a.sortOrder - b.sortOrder);
  }
  return withSeedFallback(
    "listCountries",
    () =>
      withDataCache(
        async () => {
          await ensureNeonBootstrap();
          const db = getNeonDb();
          const rows = await db.select().from(countries);
          return rows
            .map((r) => ({
              ...r,
              region: r.region as CountryRecord["region"],
              openStatus: r.openStatus as CountryRecord["openStatus"],
              cvStandardCode: r.cvStandardCode as CountryRecord["cvStandardCode"],
              syncedAt: toIso(r.syncedAt),
              updatedAt: toIso(r.updatedAt),
            }))
            .sort((a, b) => a.sortOrder - b.sortOrder);
        },
        ["countries-all"],
        [CACHE_TAGS.countries],
        86400,
        1800
      ),
    () => [...INITIAL_COUNTRIES].sort((a, b) => a.sortOrder - b.sortOrder)
  );
}

export async function getCountryBySlug(slug: string): Promise<CountryRecord | null> {
  const all = await listCountries();
  return all.find((c) => c.slug === slug) ?? null;
}

export async function listPrograms(
  countrySlug?: string,
  options: { bypassCache?: boolean } = {}
): Promise<ImmigrationProgramRecord[]> {
  if (!isNeonConfigured()) {
    const all = readLocalSnapshot().programs;
    return countrySlug ? all.filter((p) => p.countrySlug === countrySlug) : all;
  }
  const fetchPrograms = async (): Promise<ImmigrationProgramRecord[]> => {
    await ensureNeonBootstrap();
    const db = getNeonDb();
    const rows = await db.select().from(immigrationPrograms);
    return rows.map((r) => ({
      ...r,
      status: r.status as ImmigrationProgramRecord["status"],
      syncedAt: toIso(r.syncedAt),
      updatedAt: toIso(r.updatedAt),
    }));
  };
  const all = options.bypassCache
    ? await fetchPrograms()
    : await withSeedFallback(
        "listPrograms",
        () =>
          withDataCache(
            fetchPrograms,
            ["programs-all"],
            [CACHE_TAGS.programs],
            86400,
            1800
          ),
        () => INITIAL_PROGRAMS
      );
  return countrySlug ? all.filter((p) => p.countrySlug === countrySlug) : all;
}

export async function getProgramBySlug(
  slug: string,
  options: { bypassCache?: boolean } = {}
): Promise<ImmigrationProgramRecord | null> {
  const all = await listPrograms(undefined, options);
  return all.find((p) => p.slug === slug) ?? null;
}

function normalizeJobRecord(job: JobRecord): JobRecord {
  const publishedAt = toIso(job.publishedAt);
  const expiresAt = resolveJobExpiresAt(publishedAt, job.expiresAt ?? null, 30);
  const programSlugs =
    Array.isArray(job.programSlugs) && job.programSlugs.length > 0
      ? job.programSlugs
      : inferEligibleProgramSlugs(job);
  return {
    ...job,
    contactEmail: job.contactEmail ?? null,
    publishedAt,
    expiresAt,
    programSlugs,
    syncedAt: toIso(job.syncedAt),
  };
}

export async function listJobs(
  filters: JobQueryFilters = {},
  options: { bypassCache?: boolean } = {}
): Promise<JobRecord[]> {
  let rows: JobRecord[];
  if (!isNeonConfigured()) {
    rows = readLocalSnapshot().jobs.filter((j) => j.isActive).map(normalizeJobRecord);
  } else {
    const fetchActiveJobs = async (): Promise<JobRecord[]> => {
      await ensureNeonBootstrap();
      const db = getNeonDb();
      const dbRows = await db
        .select()
        .from(jobs)
        .where(eq(jobs.isActive, true))
        .orderBy(desc(jobs.isFeatured), desc(jobs.publishedAt))
        .limit(ACTIVE_JOBS_LIMIT);
      return dbRows.map((r) =>
        normalizeJobRecord({
          ...r,
          jobScope: r.jobScope as JobScope,
          contactEmail: r.contactEmail ?? null,
          publishedAt: toIso(r.publishedAt),
          expiresAt: r.expiresAt ? toIso(r.expiresAt) : null,
          programSlugs: Array.isArray(r.programSlugs) ? r.programSlugs : [],
          syncedAt: toIso(r.syncedAt),
        })
      );
    };
    rows = options.bypassCache
      ? await fetchActiveJobs()
      : await withSeedFallback(
          "listJobs",
          () => withDataCache(fetchActiveJobs, ["jobs-active"], [CACHE_TAGS.jobs], 1800, 600),
          () => INITIAL_JOBS.filter((j) => j.isActive).map(normalizeJobRecord)
        );
  }

  const nowMs = Date.now();
  return rows.filter((job) => {
    if (!filters.includeExpired && isJobExpired(job.expiresAt, nowMs)) {
      return false;
    }
    if (filters.countrySlug && filters.countrySlug !== "all" && job.countrySlug !== filters.countrySlug) {
      return false;
    }
    if (filters.jobScope && filters.jobScope !== "all" && job.jobScope !== filters.jobScope) {
      return false;
    }
    if (filters.sector && filters.sector !== "all" && job.sector !== filters.sector) {
      return false;
    }
    if (
      filters.programSlug &&
      filters.programSlug !== "all" &&
      !(job.programSlugs ?? []).includes(filters.programSlug)
    ) {
      return false;
    }
    if (filters.visaOnly && !job.visaSponsorship) {
      return false;
    }
    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      const haystack = [
        job.title,
        job.company,
        job.city,
        job.sector,
        job.description,
        ...job.keywords,
        ...(job.programSlugs ?? []),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export async function getJobBySlugOrId(slugOrId: string): Promise<JobRecord | null> {
  if (!isNeonConfigured()) {
    const all = await listJobs({ includeExpired: true });
    return all.find((j) => j.slug === slugOrId || j.id === slugOrId) ?? null;
  }
  return withSeedFallback(
    "getJobBySlugOrId",
    () =>
      withDataCache(
        async () => {
          await ensureNeonBootstrap();
          const db = getNeonDb();
          const rows = await db
            .select()
            .from(jobs)
            .where(and(eq(jobs.isActive, true), or(eq(jobs.slug, slugOrId), eq(jobs.id, slugOrId))))
            .limit(1);
          const r = rows[0];
          if (!r) return null;
          return normalizeJobRecord({
            ...r,
            jobScope: r.jobScope as JobScope,
            contactEmail: r.contactEmail ?? null,
            publishedAt: toIso(r.publishedAt),
            expiresAt: r.expiresAt ? toIso(r.expiresAt) : null,
            programSlugs: Array.isArray(r.programSlugs) ? r.programSlugs : [],
            syncedAt: toIso(r.syncedAt),
          });
        },
        ["job-detail", slugOrId],
        [CACHE_TAGS.jobs],
        3600,
        900
      ),
    () => {
      const found = INITIAL_JOBS.find((j) => j.isActive && (j.slug === slugOrId || j.id === slugOrId));
      return found ? normalizeJobRecord(found) : null;
    }
  );
}

export async function createOrUpdateJob(job: JobRecord): Promise<JobRecord> {
  const normalizedJob = normalizeJobRecord({
    ...job,
    contactEmail:
      job.contactEmail?.trim() ||
      resolveJobContactEmail({
        company: job.company,
        applyUrl: job.applyUrl,
        countrySlug: job.countrySlug,
        description: job.description,
      }),
  });

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.jobs.findIndex(
      (j) =>
        j.id === normalizedJob.id ||
        j.slug === normalizedJob.slug ||
        Boolean(normalizedJob.externalId && j.externalId === normalizedJob.externalId)
    );
    if (idx >= 0) {
      snap.jobs[idx] = normalizedJob;
    } else {
      snap.jobs.unshift(normalizedJob);
    }
    writeLocalSnapshot(snap);
    return normalizedJob;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .insert(jobs)
    .values({
      ...normalizedJob,
      publishedAt: new Date(normalizedJob.publishedAt),
      expiresAt: normalizedJob.expiresAt ? new Date(normalizedJob.expiresAt) : null,
      programSlugs: normalizedJob.programSlugs ?? [],
      syncedAt: new Date(normalizedJob.syncedAt),
    })
    .onConflictDoUpdate({
      target: jobs.slug,
      set: {
        title: normalizedJob.title,
        company: normalizedJob.company,
        countrySlug: normalizedJob.countrySlug,
        city: normalizedJob.city,
        jobScope: normalizedJob.jobScope,
        visaSponsorship: normalizedJob.visaSponsorship,
        remoteAllowed: normalizedJob.remoteAllowed,
        sector: normalizedJob.sector,
        contractType: normalizedJob.contractType,
        salaryLabel: normalizedJob.salaryLabel,
        experienceLevel: normalizedJob.experienceLevel,
        languages: normalizedJob.languages,
        description: normalizedJob.description,
        requirements: normalizedJob.requirements,
        keywords: normalizedJob.keywords,
        applyUrl: normalizedJob.applyUrl,
        contactEmail: normalizedJob.contactEmail,
        sourceName: normalizedJob.sourceName,
        isFeatured: normalizedJob.isFeatured,
        isActive: normalizedJob.isActive,
        expiresAt: normalizedJob.expiresAt ? new Date(normalizedJob.expiresAt) : null,
        programSlugs: normalizedJob.programSlugs ?? [],
        syncedAt: new Date(normalizedJob.syncedAt),
      },
    });
  safeRevalidateTag(CACHE_TAGS.jobs);
  safeRevalidateTag(CACHE_TAGS.stats);
  safeRevalidateTag(CACHE_TAGS.sitemap);
  return normalizedJob;
}

export interface JobSyncRef {
  id: string;
  slug: string;
  externalId: string | null;
  title: string;
  expiresAt: string | null;
  syncedAt: string;
}

export async function listJobSyncRefs(): Promise<JobSyncRef[]> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot()
      .jobs.filter((j) => j.isActive)
      .map((j) => ({
        id: j.id,
        slug: j.slug,
        externalId: j.externalId ?? null,
        title: j.title,
        expiresAt: j.expiresAt ?? null,
        syncedAt: j.syncedAt,
      }));
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select({
      id: jobs.id,
      slug: jobs.slug,
      externalId: jobs.externalId,
      title: jobs.title,
      expiresAt: jobs.expiresAt,
      syncedAt: jobs.syncedAt,
    })
    .from(jobs)
    .where(eq(jobs.isActive, true));
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    externalId: r.externalId ?? null,
    title: r.title,
    expiresAt: r.expiresAt ? toIso(r.expiresAt) : null,
    syncedAt: toIso(r.syncedAt),
  }));
}

export async function upsertJobsBatch(jobsList: JobRecord[]): Promise<void> {
  if (jobsList.length === 0) return;

  const normalized = jobsList.map((job) =>
    normalizeJobRecord({
      ...job,
      contactEmail:
        job.contactEmail?.trim() ||
        resolveJobContactEmail({
          company: job.company,
          applyUrl: job.applyUrl,
          countrySlug: job.countrySlug,
          description: job.description,
        }),
    })
  );

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    for (const normalizedJob of normalized) {
      const idx = snap.jobs.findIndex(
        (j) =>
          j.id === normalizedJob.id ||
          j.slug === normalizedJob.slug ||
          Boolean(normalizedJob.externalId && j.externalId === normalizedJob.externalId)
      );
      if (idx >= 0) {
        snap.jobs[idx] = normalizedJob;
      } else {
        snap.jobs.unshift(normalizedJob);
      }
    }
    writeLocalSnapshot(snap);
    return;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  const chunkSize = 100;
  for (let i = 0; i < normalized.length; i += chunkSize) {
    const chunk = normalized.slice(i, i + chunkSize).map((j) => ({
      ...j,
      publishedAt: new Date(j.publishedAt),
      expiresAt: j.expiresAt ? new Date(j.expiresAt) : null,
      programSlugs: j.programSlugs ?? [],
      syncedAt: new Date(j.syncedAt),
    }));
    await db
      .insert(jobs)
      .values(chunk)
      .onConflictDoUpdate({
        target: jobs.slug,
        set: {
          title: sql`excluded.title`,
          company: sql`excluded.company`,
          countrySlug: sql`excluded.country_slug`,
          city: sql`excluded.city`,
          jobScope: sql`excluded.job_scope`,
          visaSponsorship: sql`excluded.visa_sponsorship`,
          remoteAllowed: sql`excluded.remote_allowed`,
          sector: sql`excluded.sector`,
          contractType: sql`excluded.contract_type`,
          salaryLabel: sql`excluded.salary_label`,
          experienceLevel: sql`excluded.experience_level`,
          languages: sql`excluded.languages`,
          description: sql`excluded.description`,
          requirements: sql`excluded.requirements`,
          keywords: sql`excluded.keywords`,
          applyUrl: sql`excluded.apply_url`,
          contactEmail: sql`COALESCE(NULLIF(jobs.contact_email, ''), excluded.contact_email)`,
          sourceName: sql`excluded.source_name`,
          isFeatured: sql`excluded.is_featured`,
          isActive: sql`excluded.is_active`,
          expiresAt: sql`COALESCE(excluded.expires_at, jobs.expires_at)`,
          programSlugs: sql`excluded.program_slugs`,
          syncedAt: sql`excluded.synced_at`,
        },
      });
  }
  safeRevalidateTag(CACHE_TAGS.jobs);
  safeRevalidateTag(CACHE_TAGS.stats);
  safeRevalidateTag(CACHE_TAGS.sitemap);
}

export async function backfillAllJobContactEmails(): Promise<{
  total: number;
  updated: number;
}> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    let updated = 0;
    snap.jobs = snap.jobs.map((job) => {
      if (job.contactEmail && job.contactEmail.trim()) return job;
      updated += 1;
      return {
        ...job,
        contactEmail: resolveJobContactEmail({
          company: job.company,
          applyUrl: job.applyUrl,
          countrySlug: job.countrySlug,
          description: job.description,
        }),
      };
    });
    if (updated > 0) {
      writeLocalSnapshot(snap);
    }
    return { total: snap.jobs.length, updated };
  }

  await ensureNeonBootstrap();
  const sqlClient = getNeonSqlClient();
  const [countRows, backfill] = await Promise.all([
    sqlClient`SELECT COUNT(*)::int AS cnt FROM jobs`,
    backfillMissingNeonJobContactEmails(sqlClient),
  ]);
  const total = Number(countRows[0]?.cnt ?? 0);
  if (backfill.updated > 0) {
    safeRevalidateTag(CACHE_TAGS.jobs);
  }
  return { total, updated: backfill.updated };
}

export async function deactivateJobsByIds(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const idSet = new Set(ids);

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    let changed = 0;
    snap.jobs = snap.jobs.map((j) => {
      if (idSet.has(j.id) && j.isActive) {
        changed += 1;
        return { ...j, isActive: false };
      }
      return j;
    });
    if (changed > 0) {
      writeLocalSnapshot(snap);
    }
    return changed;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db.update(jobs).set({ isActive: false }).where(inArray(jobs.id, ids));
  safeRevalidateTag(CACHE_TAGS.jobs);
  safeRevalidateTag(CACHE_TAGS.stats);
  safeRevalidateTag(CACHE_TAGS.sitemap);
  return ids.length;
}

export async function purgeStaleDeactivatedExternalJobs(maxInactiveDays = 30): Promise<number> {
  const cutoffIso = new Date(Date.now() - maxInactiveDays * 86_400_000).toISOString();
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const before = snap.jobs.length;
    snap.jobs = snap.jobs.filter(
      (j) => !(j.id.startsWith("ext-") && !j.isActive && j.syncedAt < cutoffIso)
    );
    const removed = before - snap.jobs.length;
    if (removed > 0) {
      writeLocalSnapshot(snap);
    }
    return removed;
  }

  await ensureNeonBootstrap();
  const sqlClient = getNeonSqlClient();
  const deleted = (await sqlClient`
    DELETE FROM jobs
    WHERE id LIKE 'ext-%'
      AND is_active = FALSE
      AND synced_at < ${cutoffIso}::timestamptz
    RETURNING id
  `) as Array<{ id: string }>;
  return deleted.length;
}

export async function listBlogPostSummaries(
  includeDrafts = false,
  locale?: ContentLocale
): Promise<BlogPostRecord[]> {
  if (!isNeonConfigured()) {
    const posts = readLocalSnapshot().blogPosts.map((p) => ({
      ...p,
      contentMarkdown: "",
      locale: (p.locale === "en" ? "en" : "fr") as ContentLocale,
      translationGroup: p.translationGroup || p.slug,
      secondaryKeywords: Array.isArray(p.secondaryKeywords) ? p.secondaryKeywords : [],
      coverImageUrl: p.coverImageUrl ?? null,
      coverImageAlt: p.coverImageAlt ?? null,
    }));
    return posts.filter(
      (p) => (includeDrafts || p.isPublished) && (!locale || p.locale === locale)
    );
  }

  const fetchSummaries = async (): Promise<BlogPostRecord[]> => {
    await ensureNeonBootstrap();
    const db = getNeonDb();
    const selectedCols = {
      id: blogPosts.id,
      slug: blogPosts.slug,
      locale: blogPosts.locale,
      translationGroup: blogPosts.translationGroup,
      title: blogPosts.title,
      excerpt: blogPosts.excerpt,
      aioSummary: blogPosts.aioSummary,
      category: blogPosts.category,
      countrySlug: blogPosts.countrySlug,
      authorName: blogPosts.authorName,
      authorRole: blogPosts.authorRole,
      readingTimeMinutes: blogPosts.readingTimeMinutes,
      primaryKeyword: blogPosts.primaryKeyword,
      secondaryKeywords: blogPosts.secondaryKeywords,
      faq: blogPosts.faq,
      affiliateLinks: blogPosts.affiliateLinks,
      seoTitle: blogPosts.seoTitle,
      seoDescription: blogPosts.seoDescription,
      coverImageUrl: blogPosts.coverImageUrl,
      coverImageAlt: blogPosts.coverImageAlt,
      isPublished: blogPosts.isPublished,
      publishedAt: blogPosts.publishedAt,
      updatedAt: blogPosts.updatedAt,
    };
    const rows = includeDrafts
      ? await db.select(selectedCols).from(blogPosts).orderBy(desc(blogPosts.publishedAt))
      : await db
          .select(selectedCols)
          .from(blogPosts)
          .where(eq(blogPosts.isPublished, true))
          .orderBy(desc(blogPosts.publishedAt));

    return rows.map((r) => ({
      ...r,
      contentMarkdown: "",
      locale: (r.locale === "en" ? "en" : "fr") as ContentLocale,
      translationGroup: r.translationGroup || r.slug,
      secondaryKeywords: Array.isArray(r.secondaryKeywords) ? r.secondaryKeywords : [],
      coverImageUrl: r.coverImageUrl ?? null,
      coverImageAlt: r.coverImageAlt ?? null,
      publishedAt: toIso(r.publishedAt),
      updatedAt: toIso(r.updatedAt),
    }));
  };

  const all = includeDrafts
    ? await fetchSummaries()
    : await withSeedFallback(
        "listBlogPostSummaries",
        () =>
          withDataCache(
            fetchSummaries,
            ["blog-summaries-published"],
            [CACHE_TAGS.blog],
            21600,
            900
          ),
        () =>
          INITIAL_BLOG_POSTS.filter((p) => p.isPublished).map((p) => ({
            ...p,
            contentMarkdown: "",
          }))
      );

  return all.filter((p) => !locale || p.locale === locale);
}

export async function listBlogPosts(
  includeDrafts = false,
  locale?: ContentLocale
): Promise<BlogPostRecord[]> {
  if (!isNeonConfigured()) {
    const posts = readLocalSnapshot().blogPosts.map((p) => ({
      ...p,
      locale: (p.locale === "en" ? "en" : "fr") as ContentLocale,
      translationGroup: p.translationGroup || p.slug,
      secondaryKeywords: Array.isArray(p.secondaryKeywords) ? p.secondaryKeywords : [],
      coverImageUrl: p.coverImageUrl ?? null,
      coverImageAlt: p.coverImageAlt ?? null,
    }));
    return posts.filter(
      (p) => (includeDrafts || p.isPublished) && (!locale || p.locale === locale)
    );
  }
  const fetchPosts = async (): Promise<BlogPostRecord[]> => {
    await ensureNeonBootstrap();
    const db = getNeonDb();
    const rows = includeDrafts
      ? await db.select().from(blogPosts).orderBy(desc(blogPosts.publishedAt))
      : await db
          .select()
          .from(blogPosts)
          .where(eq(blogPosts.isPublished, true))
          .orderBy(desc(blogPosts.publishedAt));
    return rows.map((r) => ({
      ...r,
      locale: (r.locale === "en" ? "en" : "fr") as ContentLocale,
      translationGroup: r.translationGroup || r.slug,
      secondaryKeywords: Array.isArray(r.secondaryKeywords) ? r.secondaryKeywords : [],
      coverImageUrl: r.coverImageUrl ?? null,
      coverImageAlt: r.coverImageAlt ?? null,
      publishedAt: toIso(r.publishedAt),
      updatedAt: toIso(r.updatedAt),
    }));
  };

  const all = includeDrafts
    ? await fetchPosts()
    : await withSeedFallback(
        "listBlogPosts",
        () => withDataCache(fetchPosts, ["blog-posts-published"], [CACHE_TAGS.blog], 21600, 900),
        () => INITIAL_BLOG_POSTS.filter((p) => p.isPublished)
      );

  return all.filter((p) => !locale || p.locale === locale);
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPostRecord | null> {
  if (!isNeonConfigured()) {
    const posts = await listBlogPosts(true);
    return posts.find((p) => p.slug === slug) ?? null;
  }
  return withSeedFallback(
    "getBlogPostBySlug",
    () =>
      withDataCache(
        async () => {
          await ensureNeonBootstrap();
          const db = getNeonDb();
          const rows = await db
            .select()
            .from(blogPosts)
            .where(eq(blogPosts.slug, slug))
            .limit(1);
          const r = rows[0];
          if (!r) return null;
          return {
            ...r,
            locale: (r.locale === "en" ? "en" : "fr") as ContentLocale,
            translationGroup: r.translationGroup || r.slug,
            secondaryKeywords: Array.isArray(r.secondaryKeywords) ? r.secondaryKeywords : [],
            coverImageUrl: r.coverImageUrl ?? null,
            coverImageAlt: r.coverImageAlt ?? null,
            publishedAt: toIso(r.publishedAt),
            updatedAt: toIso(r.updatedAt),
          };
        },
        ["blog-post", slug],
        [CACHE_TAGS.blog],
        21600,
        900
      ),
    () => INITIAL_BLOG_POSTS.find((p) => p.slug === slug) ?? null
  );
}

export interface BlogTranslationRef {
  id: string;
  slug: string;
  locale: ContentLocale;
  translationGroup: string;
  title: string;
}

export async function getBlogPostTranslations(
  translationGroup: string
): Promise<Partial<Record<ContentLocale, BlogTranslationRef>>> {
  if (!isNeonConfigured()) {
    const posts = readLocalSnapshot().blogPosts.filter(
      (p) => p.isPublished && p.translationGroup === translationGroup
    );
    const pair: Partial<Record<ContentLocale, BlogTranslationRef>> = {};
    for (const post of posts) {
      const loc = (post.locale === "en" ? "en" : "fr") as ContentLocale;
      pair[loc] = {
        id: post.id,
        slug: post.slug,
        locale: loc,
        translationGroup: post.translationGroup || post.slug,
        title: post.title,
      };
    }
    return pair;
  }

  return withSeedFallback(
    "getBlogPostTranslations",
    () =>
      withDataCache(
        async () => {
          await ensureNeonBootstrap();
          const db = getNeonDb();
          const rows = await db
            .select({
              id: blogPosts.id,
              slug: blogPosts.slug,
              locale: blogPosts.locale,
              translationGroup: blogPosts.translationGroup,
              title: blogPosts.title,
            })
            .from(blogPosts)
            .where(
              and(
                eq(blogPosts.isPublished, true),
                eq(blogPosts.translationGroup, translationGroup)
              )
            );
          const pair: Partial<Record<ContentLocale, BlogTranslationRef>> = {};
          for (const row of rows) {
            const loc = (row.locale === "en" ? "en" : "fr") as ContentLocale;
            pair[loc] = {
              id: row.id,
              slug: row.slug,
              locale: loc,
              translationGroup: row.translationGroup || row.slug,
              title: row.title,
            };
          }
          return pair;
        },
        ["blog-translations", translationGroup],
        [CACHE_TAGS.blog],
        21600,
        900
      ),
    () => {
      const pair: Partial<Record<ContentLocale, BlogTranslationRef>> = {};
      for (const p of INITIAL_BLOG_POSTS) {
        if (p.isPublished && p.translationGroup === translationGroup) {
          pair[p.locale] = {
            id: p.id,
            slug: p.slug,
            locale: p.locale,
            translationGroup: p.translationGroup,
            title: p.title,
          };
        }
      }
      return pair;
    }
  );
}

export async function upsertBlogPost(post: BlogPostRecord): Promise<BlogPostRecord> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.blogPosts.findIndex((p) => p.slug === post.slug || p.id === post.id);
    if (idx >= 0) {
      snap.blogPosts[idx] = post;
    } else {
      snap.blogPosts.unshift(post);
    }
    writeLocalSnapshot(snap);
    return post;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .insert(blogPosts)
    .values({
      ...post,
      coverImageUrl: post.coverImageUrl ?? null,
      coverImageAlt: post.coverImageAlt ?? null,
      publishedAt: new Date(post.publishedAt),
      updatedAt: new Date(post.updatedAt),
    })
    .onConflictDoUpdate({
      target: blogPosts.slug,
      set: {
        locale: post.locale,
        translationGroup: post.translationGroup,
        title: post.title,
        excerpt: post.excerpt,
        aioSummary: post.aioSummary,
        contentMarkdown: post.contentMarkdown,
        category: post.category,
        countrySlug: post.countrySlug,
        readingTimeMinutes: post.readingTimeMinutes,
        primaryKeyword: post.primaryKeyword,
        secondaryKeywords: post.secondaryKeywords,
        faq: post.faq,
        affiliateLinks: post.affiliateLinks,
        seoTitle: post.seoTitle,
        seoDescription: post.seoDescription,
        coverImageUrl: post.coverImageUrl ?? null,
        coverImageAlt: post.coverImageAlt ?? null,
        isPublished: post.isPublished,
        updatedAt: new Date(post.updatedAt),
      },
    });
  safeRevalidateTag(CACHE_TAGS.blog);
  safeRevalidateTag(CACHE_TAGS.stats);
  safeRevalidateTag(CACHE_TAGS.sitemap);
  return post;
}

function toNullableIso(d: Date | string | null | undefined): string | null {
  if (!d) return null;
  return d instanceof Date ? d.toISOString() : d;
}

function mapNeonUserRow(row: typeof users.$inferSelect): UserRecord {
  return {
    ...row,
    role: isValidUserRole(row.role) ? row.role : "user",
    emailVerified: Boolean(row.emailVerified),
    emailVerifiedAt: toNullableIso(row.emailVerifiedAt),
    verificationTokenHash: row.verificationTokenHash ?? null,
    verificationTokenExpiresAt: toNullableIso(row.verificationTokenExpiresAt),
    verificationSentAt: toNullableIso(row.verificationSentAt),
    verificationAttempts: Number(row.verificationAttempts ?? 0),
    verificationResendCount: Number(row.verificationResendCount ?? 0),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

const ROLE_SORT_ORDER: Record<UserRole, number> = {
  super_admin: 0,
  admin: 1,
  user: 2,
};

export async function listUsers(): Promise<UserRecord[]> {
  if (!isNeonConfigured()) {
    return [...readLocalSnapshot().users].sort((a, b) => {
      const roleDiff = ROLE_SORT_ORDER[a.role] - ROLE_SORT_ORDER[b.role];
      if (roleDiff !== 0) return roleDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db.select().from(users).orderBy(desc(users.createdAt));
  return rows.map(mapNeonUserRow).sort((a, b) => {
    const roleDiff = ROLE_SORT_ORDER[a.role] - ROLE_SORT_ORDER[b.role];
    if (roleDiff !== 0) return roleDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export async function countSuperAdmins(): Promise<number> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot().users.filter((u) => u.role === "super_admin").length;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db.select({ id: users.id }).from(users).where(eq(users.role, "super_admin"));
  return rows.length;
}

export async function hasAnySuperAdmin(): Promise<boolean> {
  return (await countSuperAdmins()) > 0;
}

export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<UserRecord | null> {
  const nowIso = new Date().toISOString();
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.users.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    snap.users[idx] = {
      ...snap.users[idx],
      role,
      updatedAt: nowIso,
    };
    writeLocalSnapshot(snap);
    return snap.users[idx];
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .update(users)
    .set({
      role,
      updatedAt: new Date(nowIso),
    })
    .where(eq(users.id, userId));
  safeRevalidateTag(userCacheTag(userId));
  return getUserById(userId, { bypassCache: true });
}

export async function ensureInitialSuperAdminForUser(
  user: UserRecord
): Promise<UserRecord> {
  if (
    user.email.trim().toLowerCase() !== INITIAL_SUPER_ADMIN_EMAIL ||
    user.role === "super_admin"
  ) {
    return user;
  }
  if (await hasAnySuperAdmin()) {
    return user;
  }
  return (await updateUserRole(user.id, "super_admin")) ?? user;
}

export async function getUserByEmail(email: string): Promise<UserRecord | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (!isNeonConfigured()) {
    return (
      readLocalSnapshot().users.find((u) => u.email.toLowerCase() === cleanEmail) ?? null
    );
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db.select().from(users).where(eq(users.email, cleanEmail));
  const row = rows[0];
  if (!row) return null;
  return mapNeonUserRow(row);
}

export async function getUserById(
  userId: string,
  options: { bypassCache?: boolean } = {}
): Promise<UserRecord | null> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot().users.find((u) => u.id === userId) ?? null;
  }
  const fetchUser = async (): Promise<UserRecord | null> => {
    await ensureNeonBootstrap();
    const db = getNeonDb();
    const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const row = rows[0];
    if (!row) return null;
    return mapNeonUserRow(row);
  };
  if (options.bypassCache) {
    return fetchUser();
  }
  if (!process.env.VITEST && isNeonQuotaCircuitOpen()) {
    return null;
  }
  return withDataCache(fetchUser, ["user-by-id", userId], [userCacheTag(userId)], 300, 120);
}

export async function getUserByVerificationTokenHash(
  tokenHash: string
): Promise<UserRecord | null> {
  if (!tokenHash) return null;
  if (!isNeonConfigured()) {
    return (
      readLocalSnapshot().users.find((u) => u.verificationTokenHash === tokenHash) ?? null
    );
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.verificationTokenHash, tokenHash));
  const row = rows[0];
  if (!row) return null;
  return mapNeonUserRow(row);
}

export async function createUser(user: UserRecord): Promise<UserRecord> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    snap.users.push(user);
    writeLocalSnapshot(snap);
    return user;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db.insert(users).values({
    ...user,
    email: user.email.toLowerCase(),
    emailVerifiedAt: user.emailVerifiedAt ? new Date(user.emailVerifiedAt) : null,
    verificationTokenExpiresAt: user.verificationTokenExpiresAt
      ? new Date(user.verificationTokenExpiresAt)
      : null,
    verificationSentAt: user.verificationSentAt ? new Date(user.verificationSentAt) : null,
    createdAt: new Date(user.createdAt),
    updatedAt: new Date(user.updatedAt),
  });
  safeRevalidateTag(userCacheTag(user.id));
  return user;
}

export async function markUserEmailVerified(userId: string): Promise<UserRecord | null> {
  const nowIso = new Date().toISOString();
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.users.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    snap.users[idx] = {
      ...snap.users[idx],
      emailVerified: true,
      emailVerifiedAt: snap.users[idx].emailVerifiedAt ?? nowIso,
      verificationTokenHash: null,
      verificationTokenExpiresAt: null,
      verificationAttempts: 0,
      verificationResendCount: 0,
      updatedAt: nowIso,
    };
    writeLocalSnapshot(snap);
    return snap.users[idx];
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const now = new Date(nowIso);
  await db
    .update(users)
    .set({
      emailVerified: true,
      emailVerifiedAt: now,
      verificationTokenHash: null,
      verificationTokenExpiresAt: null,
      verificationAttempts: 0,
      verificationResendCount: 0,
      updatedAt: now,
    })
    .where(eq(users.id, userId));
  safeRevalidateTag(userCacheTag(userId));
  return getUserById(userId, { bypassCache: true });
}

export async function setUserVerificationToken(
  userId: string,
  params: {
    tokenHash: string | null;
    expiresAt: string | null;
    sentAt: string | null;
    attempts?: number;
    resendCount?: number;
  }
): Promise<UserRecord | null> {
  const nowIso = new Date().toISOString();
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.users.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    snap.users[idx] = {
      ...snap.users[idx],
      verificationTokenHash: params.tokenHash,
      verificationTokenExpiresAt: params.expiresAt,
      verificationSentAt: params.sentAt,
      ...(typeof params.attempts === "number" ? { verificationAttempts: params.attempts } : {}),
      ...(typeof params.resendCount === "number"
        ? { verificationResendCount: params.resendCount }
        : {}),
      updatedAt: nowIso,
    };
    writeLocalSnapshot(snap);
    return snap.users[idx];
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .update(users)
    .set({
      verificationTokenHash: params.tokenHash,
      verificationTokenExpiresAt: params.expiresAt ? new Date(params.expiresAt) : null,
      verificationSentAt: params.sentAt ? new Date(params.sentAt) : null,
      ...(typeof params.attempts === "number" ? { verificationAttempts: params.attempts } : {}),
      ...(typeof params.resendCount === "number"
        ? { verificationResendCount: params.resendCount }
        : {}),
      updatedAt: new Date(nowIso),
    })
    .where(eq(users.id, userId));
  safeRevalidateTag(userCacheTag(userId));
  return getUserById(userId, { bypassCache: true });
}

export async function incrementUserVerificationAttempts(
  userId: string,
  invalidateCode: boolean
): Promise<UserRecord | null> {
  const nowIso = new Date().toISOString();
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.users.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    snap.users[idx] = {
      ...snap.users[idx],
      verificationAttempts: (snap.users[idx].verificationAttempts ?? 0) + 1,
      ...(invalidateCode
        ? { verificationTokenHash: null, verificationTokenExpiresAt: null }
        : {}),
      updatedAt: nowIso,
    };
    writeLocalSnapshot(snap);
    return snap.users[idx];
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .update(users)
    .set({
      verificationAttempts: sql`${users.verificationAttempts} + 1`,
      ...(invalidateCode
        ? { verificationTokenHash: null, verificationTokenExpiresAt: null }
        : {}),
      updatedAt: new Date(nowIso),
    })
    .where(eq(users.id, userId));
  safeRevalidateTag(userCacheTag(userId));
  return getUserById(userId, { bypassCache: true });
}

export async function deleteUserById(userId: string): Promise<void> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    snap.users = snap.users.filter((u) => u.id !== userId);
    writeLocalSnapshot(snap);
    return;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db.delete(users).where(eq(users.id, userId));
  safeRevalidateTag(userCacheTag(userId));
}

export async function updateUserProfile(
  userId: string,
  patch: Partial<
    Pick<
      UserRecord,
      | "fullName"
      | "originCountry"
      | "targetCountry"
      | "profession"
      | "experienceYears"
      | "languages"
      | "cvCredits"
      | "hasAllAccessPass"
      | "unlockedProgramSlugs"
    >
  >
): Promise<UserRecord | null> {
  const nowIso = new Date().toISOString();
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.users.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    snap.users[idx] = { ...snap.users[idx], ...patch, updatedAt: nowIso };
    writeLocalSnapshot(snap);
    return snap.users[idx];
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .update(users)
    .set({ ...patch, updatedAt: new Date(nowIso) })
    .where(eq(users.id, userId));
  safeRevalidateTag(userCacheTag(userId));
  return getUserById(userId, { bypassCache: true });
}

export async function decrementUserCvCredits(
  userId: string
): Promise<UserRecord | null> {
  const nowIso = new Date().toISOString();
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.users.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    if ((snap.users[idx].cvCredits ?? 0) <= 0) return null;
    snap.users[idx] = {
      ...snap.users[idx],
      cvCredits: snap.users[idx].cvCredits - 1,
      updatedAt: nowIso,
    };
    writeLocalSnapshot(snap);
    return snap.users[idx];
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .update(users)
    .set({
      cvCredits: sql`${users.cvCredits} - 1`,
      updatedAt: new Date(nowIso),
    })
    .where(and(eq(users.id, userId), sql`${users.cvCredits} > 0`))
    .returning();
  if (rows.length === 0) return null;
  safeRevalidateTag(userCacheTag(userId));
  return mapNeonUserRow(rows[0]);
}

function mapCvProfileRow(r: typeof cvProfiles.$inferSelect): CvProfileRecord {
  return {
    ...r,
    orderId: r.orderId ?? null,
    standardCountry: r.standardCountry as CvProfileRecord["standardCountry"],
    mode: (r.mode as CvProfileRecord["mode"]) ?? "free",
    templateId: (r.templateId as CvProfileRecord["templateId"]) ?? "canadien-ats",
    accentColor: (r.accentColor as CvProfileRecord["accentColor"]) ?? "navy",
    cvLanguage: (r.cvLanguage as CvProfileRecord["cvLanguage"]) ?? "fr",
    targetPages: r.targetPages === 2 ? 2 : 1,
    targetProgramSlug: r.targetProgramSlug ?? null,
    certifications: Array.isArray(r.certifications) ? r.certifications : [],
    programMeta: r.programMeta ?? undefined,
    showReferencesFooter: r.showReferencesFooter ?? true,
    fingerprint: r.fingerprint ?? null,
    identitySignature: r.identitySignature ?? null,
    guestAccessHash: r.guestAccessHash ?? null,
    revisionsUsed: r.revisionsUsed ?? 0,
    isLocked: r.isLocked ?? false,
    createdAt: toIso(r.createdAt),
    updatedAt: toIso(r.updatedAt),
  };
}

export async function saveCvProfile(profile: CvProfileRecord): Promise<CvProfileRecord> {
  const normalized: CvProfileRecord = {
    ...profile,
    orderId: profile.orderId ?? null,
    mode: profile.mode ?? "free",
    templateId: profile.templateId ?? "canadien-ats",
    accentColor: profile.accentColor ?? "navy",
    cvLanguage: profile.cvLanguage ?? "fr",
    targetPages: profile.targetPages === 2 ? 2 : 1,
    targetProgramSlug: profile.targetProgramSlug ?? null,
    certifications: profile.certifications ?? [],
    showReferencesFooter: profile.showReferencesFooter ?? true,
    fingerprint: profile.fingerprint ?? null,
    identitySignature: profile.identitySignature ?? null,
    guestAccessHash: profile.guestAccessHash ?? null,
    revisionsUsed: profile.revisionsUsed ?? 0,
    isLocked: profile.isLocked ?? false,
  };

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.cvProfiles.findIndex((c) => c.id === normalized.id);
    if (idx >= 0) {
      snap.cvProfiles[idx] = normalized;
    } else {
      snap.cvProfiles.unshift(normalized);
    }
    writeLocalSnapshot(snap);
    return normalized;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .insert(cvProfiles)
    .values({
      ...normalized,
      createdAt: new Date(normalized.createdAt),
      updatedAt: new Date(normalized.updatedAt),
    })
    .onConflictDoUpdate({
      target: cvProfiles.id,
      set: {
        userId: normalized.userId,
        orderId: normalized.orderId ?? null,
        title: normalized.title,
        standardCountry: normalized.standardCountry,
        mode: normalized.mode ?? "free",
        templateId: normalized.templateId ?? "canadien-ats",
        accentColor: normalized.accentColor ?? "navy",
        cvLanguage: normalized.cvLanguage ?? "fr",
        targetPages: normalized.targetPages ?? 1,
        targetJobId: normalized.targetJobId,
        targetJobTitle: normalized.targetJobTitle,
        targetProgramSlug: normalized.targetProgramSlug ?? null,
        atsScore: normalized.atsScore,
        fullName: normalized.fullName,
        email: normalized.email,
        phone: normalized.phone,
        location: normalized.location,
        headline: normalized.headline,
        summary: normalized.summary,
        experiences: normalized.experiences,
        education: normalized.education,
        skills: normalized.skills,
        certifications: normalized.certifications ?? [],
        languages: normalized.languages,
        programMeta: normalized.programMeta ?? null,
        showReferencesFooter: normalized.showReferencesFooter ?? true,
        coverLetter: normalized.coverLetter,
        isPaidExport: normalized.isPaidExport,
        fingerprint: normalized.fingerprint ?? null,
        identitySignature: normalized.identitySignature ?? null,
        guestAccessHash: normalized.guestAccessHash ?? null,
        revisionsUsed: normalized.revisionsUsed ?? 0,
        isLocked: normalized.isLocked ?? false,
        updatedAt: new Date(normalized.updatedAt),
      },
    });
  return normalized;
}

export async function getCvProfileById(id: string): Promise<CvProfileRecord | null> {
  const cleanId = id.trim();
  if (!cleanId) return null;
  if (!isNeonConfigured()) {
    return readLocalSnapshot().cvProfiles.find((c) => c.id === cleanId) ?? null;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(cvProfiles)
    .where(eq(cvProfiles.id, cleanId))
    .limit(1);
  return rows[0] ? mapCvProfileRow(rows[0]) : null;
}

export async function getCvProfileByOrderId(orderId: string): Promise<CvProfileRecord | null> {
  const cleanId = orderId.trim();
  if (!cleanId) return null;
  if (!isNeonConfigured()) {
    return readLocalSnapshot().cvProfiles.find((c) => c.orderId === cleanId) ?? null;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(cvProfiles)
    .where(eq(cvProfiles.orderId, cleanId))
    .orderBy(desc(cvProfiles.updatedAt))
    .limit(1);
  return rows[0] ? mapCvProfileRow(rows[0]) : null;
}

export async function listCvProfilesByUser(userId: string): Promise<CvProfileRecord[]> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot().cvProfiles.filter((c) => c.userId === userId);
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(cvProfiles)
    .where(eq(cvProfiles.userId, userId))
    .orderBy(desc(cvProfiles.updatedAt));
  return rows.map(mapCvProfileRow);
}

export async function listCvProfilesByOrderIds(
  orderIds: string[]
): Promise<CvProfileRecord[]> {
  const cleanIds = Array.from(new Set(orderIds.map((id) => id.trim()).filter(Boolean)));
  if (cleanIds.length === 0) return [];
  if (!isNeonConfigured()) {
    return readLocalSnapshot().cvProfiles.filter(
      (c) => Boolean(c.orderId && cleanIds.includes(c.orderId))
    );
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(cvProfiles)
    .where(inArray(cvProfiles.orderId, cleanIds))
    .orderBy(desc(cvProfiles.updatedAt));
  return rows.map(mapCvProfileRow);
}

export async function listCvProfilesByGuestHashes(
  hashes: string[]
): Promise<CvProfileRecord[]> {
  const cleanHashes = Array.from(new Set(hashes.map((h) => h.trim()).filter(Boolean)));
  if (cleanHashes.length === 0) return [];
  if (!isNeonConfigured()) {
    return readLocalSnapshot().cvProfiles.filter(
      (c) => Boolean(c.guestAccessHash && cleanHashes.includes(c.guestAccessHash))
    );
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(cvProfiles)
    .where(inArray(cvProfiles.guestAccessHash, cleanHashes))
    .orderBy(desc(cvProfiles.updatedAt));
  return rows.map(mapCvProfileRow);
}

export async function incrementCvProfileRevisionIfAllowed(params: {
  id: string;
  maxRevisions: number;
  expectedIdentitySignature: string;
  patch: Partial<CvProfileRecord>;
}): Promise<CvProfileRecord | null> {
  const nowIso = new Date().toISOString();
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.cvProfiles.findIndex((c) => c.id === params.id);
    if (idx < 0) return null;
    const existing = snap.cvProfiles[idx];
    if (existing.isLocked) return null;
    const used = existing.revisionsUsed ?? 0;
    if (used >= params.maxRevisions) return null;
    if (
      existing.identitySignature &&
      existing.identitySignature !== params.expectedIdentitySignature
    ) {
      return null;
    }
    const nextUsed = used + 1;
    const updated: CvProfileRecord = {
      ...existing,
      ...params.patch,
      revisionsUsed: nextUsed,
      isLocked: nextUsed >= params.maxRevisions,
      updatedAt: nowIso,
    };
    snap.cvProfiles[idx] = updated;
    writeLocalSnapshot(snap);
    return updated;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  const setFields: Partial<typeof cvProfiles.$inferInsert> = {
    updatedAt: new Date(nowIso),
  };
  if (params.patch.title !== undefined) setFields.title = params.patch.title;
  if (params.patch.mode !== undefined) setFields.mode = params.patch.mode;
  if (params.patch.templateId !== undefined) setFields.templateId = params.patch.templateId;
  if (params.patch.accentColor !== undefined) setFields.accentColor = params.patch.accentColor;
  if (params.patch.cvLanguage !== undefined) setFields.cvLanguage = params.patch.cvLanguage;
  if (params.patch.targetPages !== undefined) setFields.targetPages = params.patch.targetPages;
  if (params.patch.targetJobId !== undefined) setFields.targetJobId = params.patch.targetJobId;
  if (params.patch.targetJobTitle !== undefined) setFields.targetJobTitle = params.patch.targetJobTitle;
  if (params.patch.targetProgramSlug !== undefined) setFields.targetProgramSlug = params.patch.targetProgramSlug;
  if (params.patch.atsScore !== undefined) setFields.atsScore = params.patch.atsScore;
  if (params.patch.location !== undefined) setFields.location = params.patch.location;
  if (params.patch.headline !== undefined) setFields.headline = params.patch.headline;
  if (params.patch.summary !== undefined) setFields.summary = params.patch.summary;
  if (params.patch.experiences !== undefined) setFields.experiences = params.patch.experiences;
  if (params.patch.education !== undefined) setFields.education = params.patch.education;
  if (params.patch.skills !== undefined) setFields.skills = params.patch.skills;
  if (params.patch.certifications !== undefined) setFields.certifications = params.patch.certifications;
  if (params.patch.languages !== undefined) setFields.languages = params.patch.languages;
  if (params.patch.programMeta !== undefined) setFields.programMeta = params.patch.programMeta;
  if (params.patch.showReferencesFooter !== undefined) {
    setFields.showReferencesFooter = params.patch.showReferencesFooter;
  }
  if (params.patch.coverLetter !== undefined) setFields.coverLetter = params.patch.coverLetter;
  if (params.patch.fingerprint !== undefined) setFields.fingerprint = params.patch.fingerprint;

  const rows = await db
    .update(cvProfiles)
    .set({
      ...setFields,
      revisionsUsed: sql`${cvProfiles.revisionsUsed} + 1`,
      isLocked: sql`CASE WHEN ${cvProfiles.revisionsUsed} + 1 >= ${params.maxRevisions} THEN TRUE ELSE ${cvProfiles.isLocked} END`,
    })
    .where(
      and(
        eq(cvProfiles.id, params.id),
        eq(cvProfiles.isLocked, false),
        sql`${cvProfiles.revisionsUsed} < ${params.maxRevisions}`,
        or(
          isNull(cvProfiles.identitySignature),
          eq(cvProfiles.identitySignature, params.expectedIdentitySignature)
        )
      )
    )
    .returning();

  return rows[0] ? mapCvProfileRow(rows[0]) : null;
}

export async function lockCvProfile(id: string): Promise<void> {
  const cleanId = id.trim();
  if (!cleanId) return;
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.cvProfiles.findIndex((c) => c.id === cleanId);
    if (idx >= 0) {
      snap.cvProfiles[idx] = { ...snap.cvProfiles[idx], isLocked: true };
      writeLocalSnapshot(snap);
    }
    return;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db.update(cvProfiles).set({ isLocked: true }).where(eq(cvProfiles.id, cleanId));
}

export async function claimGuestCvProfilesForUser(params: {
  userId: string;
  orderIds: string[];
  guestHashes: string[];
}): Promise<number> {
  const cleanOrderIds = Array.from(
    new Set(params.orderIds.map((v) => v.trim()).filter(Boolean))
  );
  const cleanHashes = Array.from(
    new Set(params.guestHashes.map((v) => v.trim()).filter(Boolean))
  );
  if (cleanOrderIds.length === 0 && cleanHashes.length === 0) return 0;

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    let count = 0;
    snap.cvProfiles = snap.cvProfiles.map((c) => {
      if (c.userId) return c;
      const matchOrder = c.orderId && cleanOrderIds.includes(c.orderId);
      const matchHash = c.guestAccessHash && cleanHashes.includes(c.guestAccessHash);
      if (matchOrder || matchHash) {
        count += 1;
        return { ...c, userId: params.userId };
      }
      return c;
    });
    if (count > 0) writeLocalSnapshot(snap);
    return count;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  const conditions = [];
  if (cleanOrderIds.length > 0) {
    conditions.push(inArray(cvProfiles.orderId, cleanOrderIds));
  }
  if (cleanHashes.length > 0) {
    conditions.push(inArray(cvProfiles.guestAccessHash, cleanHashes));
  }
  const rows = await db
    .update(cvProfiles)
    .set({ userId: params.userId })
    .where(and(isNull(cvProfiles.userId), or(...conditions)))
    .returning();
  return rows.length;
}

export async function getProcedureProgress(
  userId: string,
  programSlug: string
): Promise<ProcedureProgressRecord | null> {
  if (!isNeonConfigured()) {
    return (
      readLocalSnapshot().procedureProgress.find(
        (p) => p.userId === userId && p.programSlug === programSlug
      ) ?? null
    );
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(procedureProgress)
    .where(eq(procedureProgress.userId, userId));
  const found = rows.find((r) => r.programSlug === programSlug);
  if (!found) return null;
  return { ...found, updatedAt: toIso(found.updatedAt) };
}

export async function saveProcedureProgress(
  userId: string,
  programSlug: string,
  completedSteps: number[],
  notes = ""
): Promise<ProcedureProgressRecord> {
  const nowIso = new Date().toISOString();
  const id = `prog-${userId}-${programSlug}`;
  const record: ProcedureProgressRecord = {
    id,
    userId,
    programSlug,
    completedSteps: Array.from(new Set(completedSteps)).sort((a, b) => a - b),
    notes,
    updatedAt: nowIso,
  };

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.procedureProgress.findIndex(
      (p) => p.userId === userId && p.programSlug === programSlug
    );
    if (idx >= 0) {
      snap.procedureProgress[idx] = record;
    } else {
      snap.procedureProgress.push(record);
    }
    writeLocalSnapshot(snap);
    return record;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .insert(procedureProgress)
    .values({ ...record, updatedAt: new Date(nowIso) })
    .onConflictDoUpdate({
      target: procedureProgress.id,
      set: {
        completedSteps: record.completedSteps,
        notes: record.notes,
        updatedAt: new Date(nowIso),
      },
    });
  return record;
}

function mapOrderRow(r: typeof orders.$inferSelect): OrderRecord {
  return {
    ...r,
    productType: r.productType as OrderRecord["productType"],
    currency: r.currency as OrderRecord["currency"],
    paymentMethod: r.paymentMethod as OrderRecord["paymentMethod"],
    provider: (r.provider as OrderRecord["provider"]) ?? "simulation",
    status: r.status as OrderRecord["status"],
    externalSessionId: r.externalSessionId ?? null,
    externalTransactionId: r.externalTransactionId ?? null,
    externalReference: r.externalReference ?? null,
    checkoutUrl: r.checkoutUrl ?? null,
    checkoutNonceHash: r.checkoutNonceHash ?? null,
    boundCvProfileId: r.boundCvProfileId ?? null,
    draftCvSnapshot: r.draftCvSnapshot ?? null,
    consumedCredits: r.consumedCredits ?? 0,
    paidAt: r.paidAt ? toIso(r.paidAt) : null,
    createdAt: toIso(r.createdAt),
  };
}

export async function listOrders(userId?: string): Promise<OrderRecord[]> {
  if (!isNeonConfigured()) {
    const all = readLocalSnapshot().orders;
    return userId ? all.filter((o) => o.userId === userId) : all;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = userId
    ? await db
        .select()
        .from(orders)
        .where(eq(orders.userId, userId))
        .orderBy(desc(orders.createdAt))
    : await db.select().from(orders).orderBy(desc(orders.createdAt));

  return rows.map(mapOrderRow);
}

export async function listRecentOrders(limit = 20): Promise<OrderRecord[]> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot().orders.slice(0, limit);
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(limit);

  return rows.map(mapOrderRow);
}

export async function listPendingOrders(limit = 25): Promise<OrderRecord[]> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot()
      .orders.filter((o) => o.status === "pending")
      .slice(0, limit);
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.status, "pending"))
    .orderBy(desc(orders.createdAt))
    .limit(limit);

  return rows.map(mapOrderRow);
}

export async function getOrderById(orderId: string): Promise<OrderRecord | null> {
  const cleanId = orderId.trim();
  if (!cleanId) return null;
  if (!isNeonConfigured()) {
    return readLocalSnapshot().orders.find((o) => o.id === cleanId) ?? null;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db.select().from(orders).where(eq(orders.id, cleanId)).limit(1);
  return rows[0] ? mapOrderRow(rows[0]) : null;
}

export async function getOrderByReferenceCode(
  referenceCode: string
): Promise<OrderRecord | null> {
  const code = referenceCode.trim();
  if (!code) return null;
  if (!isNeonConfigured()) {
    return readLocalSnapshot().orders.find((o) => o.referenceCode === code) ?? null;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.referenceCode, code))
    .limit(1);
  return rows[0] ? mapOrderRow(rows[0]) : null;
}

export async function getOrderByExternalSessionId(
  sessionId: string
): Promise<OrderRecord | null> {
  const id = sessionId.trim();
  if (!id) return null;
  if (!isNeonConfigured()) {
    return readLocalSnapshot().orders.find((o) => o.externalSessionId === id) ?? null;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.externalSessionId, id))
    .limit(1);
  return rows[0] ? mapOrderRow(rows[0]) : null;
}

export async function getOrderByExternalTransactionId(
  transactionId: string
): Promise<OrderRecord | null> {
  const id = transactionId.trim();
  if (!id) return null;
  if (!isNeonConfigured()) {
    return readLocalSnapshot().orders.find((o) => o.externalTransactionId === id) ?? null;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.externalTransactionId, id))
    .limit(1);
  return rows[0] ? mapOrderRow(rows[0]) : null;
}

export async function createOrder(order: OrderRecord): Promise<OrderRecord> {
  const normalized: OrderRecord = {
    ...order,
    provider: order.provider ?? "simulation",
    externalSessionId: order.externalSessionId ?? null,
    externalTransactionId: order.externalTransactionId ?? null,
    externalReference: order.externalReference ?? null,
    checkoutUrl: order.checkoutUrl ?? null,
    checkoutNonceHash: order.checkoutNonceHash ?? null,
    boundCvProfileId: order.boundCvProfileId ?? null,
    draftCvSnapshot: order.draftCvSnapshot ?? null,
    consumedCredits: order.consumedCredits ?? 0,
    paidAt: order.paidAt ?? null,
  };
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    snap.orders.unshift(normalized);
    writeLocalSnapshot(snap);
    return normalized;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db.insert(orders).values({
    ...normalized,
    paidAt: normalized.paidAt ? new Date(normalized.paidAt) : null,
    createdAt: new Date(normalized.createdAt),
  });
  safeRevalidateTag(CACHE_TAGS.stats);
  return normalized;
}

export async function transitionOrderStatus(params: {
  orderId: string;
  nextStatus: OrderRecord["status"];
  onlyFrom?: OrderRecord["status"][];
  externalTransactionId?: string | null;
  externalReference?: string | null;
  paidAt?: string | null;
}): Promise<{ order: OrderRecord | null; transitioned: boolean }> {
  const allowedFrom = params.onlyFrom?.length ? params.onlyFrom : ["pending"];

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.orders.findIndex((o) => o.id === params.orderId);
    if (idx < 0) return { order: null, transitioned: false };
    const existing = snap.orders[idx];
    if (!allowedFrom.includes(existing.status)) {
      return { order: existing, transitioned: false };
    }
    const updated: OrderRecord = {
      ...existing,
      status: params.nextStatus,
      externalTransactionId:
        params.externalTransactionId !== undefined
          ? params.externalTransactionId
          : existing.externalTransactionId ?? null,
      externalReference:
        params.externalReference !== undefined
          ? params.externalReference
          : existing.externalReference ?? null,
      paidAt:
        params.paidAt !== undefined
          ? params.paidAt
          : params.nextStatus === "paid"
            ? new Date().toISOString()
            : existing.paidAt ?? null,
    };
    snap.orders[idx] = updated;
    writeLocalSnapshot(snap);
    return { order: updated, transitioned: true };
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  const setPatch: Partial<typeof orders.$inferInsert> = {
    status: params.nextStatus,
  };
  if (params.externalTransactionId !== undefined) {
    setPatch.externalTransactionId = params.externalTransactionId;
  }
  if (params.externalReference !== undefined) {
    setPatch.externalReference = params.externalReference;
  }
  if (params.paidAt !== undefined) {
    setPatch.paidAt = params.paidAt ? new Date(params.paidAt) : null;
  } else if (params.nextStatus === "paid") {
    setPatch.paidAt = new Date();
  }

  const updatedRows = await db
    .update(orders)
    .set(setPatch)
    .where(and(eq(orders.id, params.orderId), inArray(orders.status, allowedFrom)))
    .returning();

  if (updatedRows.length > 0) {
    safeRevalidateTag(CACHE_TAGS.stats);
    return { order: mapOrderRow(updatedRows[0]), transitioned: true };
  }

  const currentRows = await db
    .select()
    .from(orders)
    .where(eq(orders.id, params.orderId))
    .limit(1);
  return {
    order: currentRows[0] ? mapOrderRow(currentRows[0]) : null,
    transitioned: false,
  };
}

export async function listPaidOrdersByReferenceCodes(
  referenceCodes: string[]
): Promise<OrderRecord[]> {
  const cleanCodes = Array.from(
    new Set(referenceCodes.map((c) => c.trim()).filter(Boolean))
  );
  if (cleanCodes.length === 0) return [];
  if (!isNeonConfigured()) {
    return readLocalSnapshot().orders.filter(
      (o) => o.status === "paid" && cleanCodes.includes(o.referenceCode)
    );
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(orders)
    .where(and(eq(orders.status, "paid"), inArray(orders.referenceCode, cleanCodes)))
    .orderBy(desc(orders.createdAt));
  return rows.map(mapOrderRow);
}

export async function listPaidOrdersByCheckoutNonceHashes(
  hashes: string[]
): Promise<OrderRecord[]> {
  const cleanHashes = Array.from(new Set(hashes.map((h) => h.trim()).filter(Boolean)));
  if (cleanHashes.length === 0) return [];
  if (!isNeonConfigured()) {
    return readLocalSnapshot().orders.filter(
      (o) =>
        o.status === "paid" &&
        Boolean(o.checkoutNonceHash && cleanHashes.includes(o.checkoutNonceHash))
    );
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(orders)
    .where(
      and(
        eq(orders.status, "paid"),
        inArray(orders.checkoutNonceHash, cleanHashes)
      )
    )
    .orderBy(desc(orders.createdAt));
  return rows.map(mapOrderRow);
}

export async function listUnclaimedPaidOrdersByEmail(
  email: string
): Promise<OrderRecord[]> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return [];
  if (!isNeonConfigured()) {
    return readLocalSnapshot().orders.filter(
      (o) =>
        o.status === "paid" &&
        !o.userId &&
        o.email.trim().toLowerCase() === cleanEmail
    );
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(orders)
    .where(
      and(
        eq(orders.status, "paid"),
        isNull(orders.userId),
        sql`LOWER(${orders.email}) = ${cleanEmail}`
      )
    )
    .orderBy(desc(orders.createdAt));
  return rows.map(mapOrderRow);
}

export async function markOrderClaimedByUser(
  orderId: string,
  userId: string
): Promise<boolean> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.orders.findIndex((o) => o.id === orderId && !o.userId);
    if (idx < 0) return false;
    snap.orders[idx] = { ...snap.orders[idx], userId };
    writeLocalSnapshot(snap);
    return true;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .update(orders)
    .set({ userId })
    .where(and(eq(orders.id, orderId), isNull(orders.userId)))
    .returning();
  return rows.length > 0;
}

export async function bindOrderCvProfile(params: {
  orderId: string;
  cvProfileId: string;
}): Promise<boolean> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.orders.findIndex((o) => o.id === params.orderId);
    if (idx < 0) return false;
    const current = snap.orders[idx].boundCvProfileId;
    if (current && current !== params.cvProfileId) return false;
    snap.orders[idx] = { ...snap.orders[idx], boundCvProfileId: params.cvProfileId };
    writeLocalSnapshot(snap);
    return true;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .update(orders)
    .set({ boundCvProfileId: params.cvProfileId })
    .where(
      and(
        eq(orders.id, params.orderId),
        or(
          isNull(orders.boundCvProfileId),
          eq(orders.boundCvProfileId, params.cvProfileId)
        )
      )
    )
    .returning();
  return rows.length > 0;
}

export async function incrementOrderConsumedCredits(
  orderId: string,
  maxGrantedCredits: number
): Promise<boolean> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return false;
    const used = snap.orders[idx].consumedCredits ?? 0;
    if (used >= maxGrantedCredits) return false;
    snap.orders[idx] = { ...snap.orders[idx], consumedCredits: used + 1 };
    writeLocalSnapshot(snap);
    return true;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .update(orders)
    .set({ consumedCredits: sql`${orders.consumedCredits} + 1` })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.status, "paid"),
        sql`${orders.consumedCredits} < ${maxGrantedCredits}`
      )
    )
    .returning();
  return rows.length > 0;
}

export async function getSyncSettings(
  options: { bypassCache?: boolean } = {}
): Promise<SyncSettingsRecord> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot().syncSettings;
  }
  const fetchSettings = async (): Promise<SyncSettingsRecord> => {
    await ensureNeonBootstrap();
    const db = getNeonDb();
    const rows = await db
      .select()
      .from(syncSettings)
      .where(eq(syncSettings.id, "default"));
    const row = rows[0];
    if (!row) {
      const nowIso = new Date().toISOString();
      return {
        id: "default",
        intervalMinutes: 720,
        autoSyncEnabled: true,
        syncJobsEnabled: true,
        syncProgramsEnabled: true,
        syncBlogCacheEnabled: true,
        syncOpportunitiesEnabled: true,
        weeklyIntervalDays: 7,
        lastWeeklySyncAt: nowIso,
        nextWeeklySyncAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
        lastSyncAt: nowIso,
        nextSyncAt: new Date(Date.now() + 720 * 60_000).toISOString(),
        lastStatus: "success",
        updatedAt: nowIso,
      };
    }
    return {
      ...row,
      syncOpportunitiesEnabled: row.syncOpportunitiesEnabled ?? true,
      weeklyIntervalDays: row.weeklyIntervalDays ?? 7,
      lastWeeklySyncAt: row.lastWeeklySyncAt ? toIso(row.lastWeeklySyncAt) : toIso(row.lastSyncAt),
      nextWeeklySyncAt: row.nextWeeklySyncAt
        ? toIso(row.nextWeeklySyncAt)
        : new Date(Date.now() + 7 * 86_400_000).toISOString(),
      lastSyncAt: toIso(row.lastSyncAt),
      nextSyncAt: toIso(row.nextSyncAt),
      lastStatus: row.lastStatus as SyncSettingsRecord["lastStatus"],
      updatedAt: toIso(row.updatedAt),
    };
  };

  return options.bypassCache
    ? fetchSettings()
    : withSeedFallback(
        "getSyncSettings",
        () => withDataCache(fetchSettings, ["sync-settings"], [CACHE_TAGS.syncSettings], 1800, 300),
        () => {
          const nowIso = new Date().toISOString();
          return {
            id: "default",
            intervalMinutes: 720,
            autoSyncEnabled: true,
            syncJobsEnabled: true,
            syncProgramsEnabled: true,
            syncBlogCacheEnabled: true,
            syncOpportunitiesEnabled: true,
            weeklyIntervalDays: 7,
            lastWeeklySyncAt: nowIso,
            nextWeeklySyncAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
            lastSyncAt: nowIso,
            nextSyncAt: new Date(Date.now() + 720 * 60_000).toISOString(),
            lastStatus: "success",
            updatedAt: nowIso,
          };
        }
      );
}

export async function updateSyncSettings(
  patch: Partial<
    Pick<
      SyncSettingsRecord,
      | "intervalMinutes"
      | "autoSyncEnabled"
      | "syncJobsEnabled"
      | "syncProgramsEnabled"
      | "syncBlogCacheEnabled"
      | "syncOpportunitiesEnabled"
      | "weeklyIntervalDays"
      | "lastWeeklySyncAt"
      | "nextWeeklySyncAt"
      | "lastSyncAt"
      | "nextSyncAt"
      | "lastStatus"
    >
  >
): Promise<SyncSettingsRecord> {
  const current = await getSyncSettings({ bypassCache: true });
  const nowIso = new Date().toISOString();
  const intervalMinutes = Math.max(1, Math.min(1440, patch.intervalMinutes ?? current.intervalMinutes));
  const weeklyIntervalDays = Math.max(
    1,
    Math.min(30, patch.weeklyIntervalDays ?? current.weeklyIntervalDays ?? 7)
  );
  const lastSyncAt = patch.lastSyncAt ?? current.lastSyncAt;
  const nextSyncAt =
    patch.nextSyncAt ??
    new Date(new Date(lastSyncAt).getTime() + intervalMinutes * 60_000).toISOString();
  const lastWeeklySyncAt = patch.lastWeeklySyncAt ?? current.lastWeeklySyncAt ?? nowIso;
  const nextWeeklySyncAt =
    patch.nextWeeklySyncAt ??
    new Date(new Date(lastWeeklySyncAt).getTime() + weeklyIntervalDays * 86_400_000).toISOString();

  const updated: SyncSettingsRecord = {
    ...current,
    ...patch,
    intervalMinutes,
    weeklyIntervalDays,
    syncOpportunitiesEnabled:
      patch.syncOpportunitiesEnabled ?? current.syncOpportunitiesEnabled ?? true,
    lastWeeklySyncAt,
    nextWeeklySyncAt,
    lastSyncAt,
    nextSyncAt,
    updatedAt: nowIso,
  };

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    snap.syncSettings = updated;
    writeLocalSnapshot(snap);
    return updated;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .update(syncSettings)
    .set({
      intervalMinutes: updated.intervalMinutes,
      autoSyncEnabled: updated.autoSyncEnabled,
      syncJobsEnabled: updated.syncJobsEnabled,
      syncProgramsEnabled: updated.syncProgramsEnabled,
      syncBlogCacheEnabled: updated.syncBlogCacheEnabled,
      syncOpportunitiesEnabled: updated.syncOpportunitiesEnabled ?? true,
      weeklyIntervalDays: updated.weeklyIntervalDays ?? 7,
      lastWeeklySyncAt: new Date(updated.lastWeeklySyncAt ?? nowIso),
      nextWeeklySyncAt: new Date(updated.nextWeeklySyncAt ?? nowIso),
      lastSyncAt: new Date(updated.lastSyncAt),
      nextSyncAt: new Date(updated.nextSyncAt),
      lastStatus: updated.lastStatus,
      updatedAt: new Date(nowIso),
    })
    .where(eq(syncSettings.id, "default"));

  safeRevalidateTag(CACHE_TAGS.syncSettings);
  return updated;
}

export async function listSyncLogs(limit = 20): Promise<SyncLogRecord[]> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot().syncLogs.slice(0, limit);
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select()
    .from(syncLogs)
    .orderBy(desc(syncLogs.createdAt))
    .limit(limit);
  return rows.map((r) => ({
    ...r,
    triggerType: r.triggerType as SyncLogRecord["triggerType"],
    status: r.status as SyncLogRecord["status"],
    createdAt: toIso(r.createdAt),
  }));
}

export async function appendSyncLog(log: SyncLogRecord): Promise<void> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    snap.syncLogs.unshift(log);
    snap.syncLogs = snap.syncLogs.slice(0, 50);
    writeLocalSnapshot(snap);
    return;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db.insert(syncLogs).values({
    ...log,
    createdAt: new Date(log.createdAt),
  });
}

export async function touchProgramsAndCountriesSyncTimestamp(): Promise<number> {
  const nowIso = new Date().toISOString();
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    snap.countries = snap.countries.map((c) => ({ ...c, syncedAt: nowIso }));
    snap.programs = snap.programs.map((p) => ({ ...p, syncedAt: nowIso }));
    writeLocalSnapshot(snap);
    return snap.countries.length + snap.programs.length;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const now = new Date(nowIso);
  await db.update(countries).set({ syncedAt: now });
  await db.update(immigrationPrograms).set({ syncedAt: now });
  const [cRows, pRows] = await Promise.all([
    db.select({ cnt: sql<number>`count(*)::int` }).from(countries),
    db.select({ cnt: sql<number>`count(*)::int` }).from(immigrationPrograms),
  ]);
  safeRevalidateTag(CACHE_TAGS.countries);
  safeRevalidateTag(CACHE_TAGS.programs);
  safeRevalidateTag(CACHE_TAGS.sitemap);
  return Number(cRows[0]?.cnt ?? 0) + Number(pRows[0]?.cnt ?? 0);
}

export async function listMultinationalAlerts(
  countrySlug?: string
): Promise<MultinationalAlertRecord[]> {
  let rows: MultinationalAlertRecord[];
  if (!isNeonConfigured()) {
    rows = readLocalSnapshot().multinationalAlerts;
  } else {
    rows = await withSeedFallback(
      "listMultinationalAlerts",
      () =>
        withDataCache(
          async () => {
            await ensureNeonBootstrap();
            const db = getNeonDb();
            const dbRows = await db
              .select()
              .from(multinationalAlerts)
              .orderBy(desc(multinationalAlerts.publishedAt));
            return dbRows.map((r) => ({
              ...r,
              status: r.status as MultinationalAlertRecord["status"],
              publishedAt: toIso(r.publishedAt),
              updatedAt: toIso(r.updatedAt),
            }));
          },
          ["multinational-alerts"],
          [CACHE_TAGS.multinationals],
          86400,
          1800
        ),
      () => INITIAL_MULTINATIONAL_ALERTS
    );
  }

  if (countrySlug && countrySlug !== "all") {
    return rows.filter((item) => item.targetCountrySlug === countrySlug);
  }
  return rows;
}

export async function upsertMultinationalAlert(
  alert: MultinationalAlertRecord
): Promise<MultinationalAlertRecord> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.multinationalAlerts.findIndex(
      (a) => a.slug === alert.slug || a.id === alert.id
    );
    if (idx >= 0) {
      snap.multinationalAlerts[idx] = alert;
    } else {
      snap.multinationalAlerts.unshift(alert);
    }
    writeLocalSnapshot(snap);
    return alert;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .insert(multinationalAlerts)
    .values({
      ...alert,
      publishedAt: new Date(alert.publishedAt),
      updatedAt: new Date(alert.updatedAt),
    })
    .onConflictDoUpdate({
      target: multinationalAlerts.slug,
      set: {
        companyName: alert.companyName,
        originCountry: alert.originCountry,
        targetCountrySlug: alert.targetCountrySlug,
        city: alert.city,
        sector: alert.sector,
        investmentSummary: alert.investmentSummary,
        estimatedJobsCount: alert.estimatedJobsCount,
        hiringTimeline: alert.hiringTimeline,
        targetProfiles: alert.targetProfiles,
        status: alert.status,
        sourceLabel: alert.sourceLabel,
        sourceUrl: alert.sourceUrl,
        updatedAt: new Date(alert.updatedAt),
      },
    });
  safeRevalidateTag(CACHE_TAGS.multinationals);
  safeRevalidateTag(CACHE_TAGS.stats);
  return alert;
}

export async function createJobApplication(
  application: JobApplicationRecord
): Promise<JobApplicationRecord> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    if (!Array.isArray(snap.jobApplications)) {
      snap.jobApplications = [];
    }
    snap.jobApplications.unshift(application);
    writeLocalSnapshot(snap);
    return application;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db.insert(jobApplications).values({
    ...application,
    createdAt: new Date(application.createdAt),
  });
  return application;
}

export async function listJobApplicationsByUser(
  userId?: string,
  email?: string
): Promise<JobApplicationRecord[]> {
  const cleanEmail = email?.trim().toLowerCase();
  if (!isNeonConfigured()) {
    const all = readLocalSnapshot().jobApplications ?? [];
    return all.filter(
      (item) =>
        (userId && item.userId === userId) ||
        (cleanEmail && item.candidateEmail.toLowerCase() === cleanEmail)
    );
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = userId
    ? await db
        .select()
        .from(jobApplications)
        .where(eq(jobApplications.userId, userId))
        .orderBy(desc(jobApplications.createdAt))
    : cleanEmail
      ? await db
          .select()
          .from(jobApplications)
          .where(eq(jobApplications.candidateEmail, cleanEmail))
          .orderBy(desc(jobApplications.createdAt))
      : await db.select().from(jobApplications).orderBy(desc(jobApplications.createdAt));

  return rows.map((r) => ({
    ...r,
    emailDeliveryMode: r.emailDeliveryMode as JobApplicationRecord["emailDeliveryMode"],
    status: r.status as JobApplicationRecord["status"],
    createdAt: toIso(r.createdAt),
  }));
}

export interface OpportunityQueryFilters {
  countrySlug?: string;
  category?: OpportunityCategory | "all";
  query?: string;
}

export async function listOpportunities(
  filters: OpportunityQueryFilters = {},
  options: { bypassCache?: boolean } = {}
): Promise<OpportunityRecord[]> {
  let rows: OpportunityRecord[];
  if (!isNeonConfigured()) {
    rows = readLocalSnapshot().opportunities.filter((o) => o.isActive);
  } else {
    const fetchActive = async (): Promise<OpportunityRecord[]> => {
      await ensureNeonBootstrap();
      const db = getNeonDb();
      const dbRows = await db
        .select()
        .from(opportunities)
        .where(eq(opportunities.isActive, true))
        .orderBy(desc(opportunities.isFeatured), desc(opportunities.updatedAt));
      return dbRows.map((r) => ({
        ...r,
        externalId: r.externalId ?? null,
        category: r.category as OpportunityCategory,
        status: r.status as OpportunityRecord["status"],
        syncedAt: toIso(r.syncedAt),
        updatedAt: toIso(r.updatedAt),
      }));
    };
    rows = options.bypassCache
      ? await fetchActive()
      : await withSeedFallback(
          "listOpportunities",
          () =>
            withDataCache(
              fetchActive,
              ["opportunities-active"],
              [CACHE_TAGS.opportunities],
              21600,
              900
            ),
          () => INITIAL_OPPORTUNITIES.filter((o) => o.isActive)
        );
  }

  return rows.filter((opp) => {
    if (
      filters.countrySlug &&
      filters.countrySlug !== "all" &&
      opp.countrySlug !== filters.countrySlug
    ) {
      return false;
    }
    if (filters.category && filters.category !== "all" && opp.category !== filters.category) {
      return false;
    }
    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim().toLowerCase();
      const haystack = [
        opp.title,
        opp.titleEn,
        opp.shortSummary,
        opp.shortSummaryEn,
        opp.countrySlug,
        opp.category,
        opp.sourceName,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export async function getOpportunityBySlug(
  slug: string,
  options: { bypassCache?: boolean } = {}
): Promise<OpportunityRecord | null> {
  const all = await listOpportunities({}, options);
  return all.find((o) => o.slug === slug || o.id === slug) ?? null;
}

export interface OpportunitySyncRef {
  id: string;
  slug: string;
  externalId: string | null;
  syncedAt: string;
}

export async function listOpportunitySyncRefs(): Promise<OpportunitySyncRef[]> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot()
      .opportunities.filter((o) => o.isActive)
      .map((o) => ({
        id: o.id,
        slug: o.slug,
        externalId: o.externalId ?? null,
        syncedAt: o.syncedAt,
      }));
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db
    .select({
      id: opportunities.id,
      slug: opportunities.slug,
      externalId: opportunities.externalId,
      syncedAt: opportunities.syncedAt,
    })
    .from(opportunities)
    .where(eq(opportunities.isActive, true));
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    externalId: r.externalId ?? null,
    syncedAt: toIso(r.syncedAt),
  }));
}

export async function upsertOpportunitiesBatch(
  items: OpportunityRecord[]
): Promise<void> {
  if (items.length === 0) return;

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    for (const item of items) {
      const idx = snap.opportunities.findIndex(
        (o) =>
          o.id === item.id ||
          o.slug === item.slug ||
          Boolean(item.externalId && o.externalId === item.externalId)
      );
      if (idx >= 0) {
        snap.opportunities[idx] = item;
      } else {
        snap.opportunities.unshift(item);
      }
    }
    writeLocalSnapshot(snap);
    return;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  const chunkSize = 50;
  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize).map((o) => ({
      ...o,
      syncedAt: new Date(o.syncedAt),
      updatedAt: new Date(o.updatedAt),
    }));
    await db
      .insert(opportunities)
      .values(chunk)
      .onConflictDoUpdate({
        target: opportunities.slug,
        set: {
          status: sql`excluded.status`,
          title: sql`excluded.title`,
          titleEn: sql`excluded.title_en`,
          shortSummary: sql`excluded.short_summary`,
          shortSummaryEn: sql`excluded.short_summary_en`,
          fundingOrBudgetLabel: sql`excluded.funding_or_budget_label`,
          fundingOrBudgetLabelEn: sql`excluded.funding_or_budget_label_en`,
          intakeWindowLabel: sql`excluded.intake_window_label`,
          intakeWindowLabelEn: sql`excluded.intake_window_label_en`,
          processingTimeLabel: sql`excluded.processing_time_label`,
          processingTimeLabelEn: sql`excluded.processing_time_label_en`,
          officialUrl: sql`excluded.official_url`,
          sourceName: sql`excluded.source_name`,
          isActive: sql`excluded.is_active`,
          syncedAt: sql`excluded.synced_at`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
  }
  safeRevalidateTag(CACHE_TAGS.opportunities);
  safeRevalidateTag(CACHE_TAGS.stats);
  safeRevalidateTag(CACHE_TAGS.sitemap);
}

export async function deactivateOpportunitiesByIds(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const idSet = new Set(ids);

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    let changed = 0;
    snap.opportunities = snap.opportunities.map((o) => {
      if (idSet.has(o.id) && o.isActive) {
        changed += 1;
        return { ...o, isActive: false };
      }
      return o;
    });
    if (changed > 0) {
      writeLocalSnapshot(snap);
    }
    return changed;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .update(opportunities)
    .set({ isActive: false })
    .where(inArray(opportunities.id, ids));
  safeRevalidateTag(CACHE_TAGS.opportunities);
  safeRevalidateTag(CACHE_TAGS.stats);
  safeRevalidateTag(CACHE_TAGS.sitemap);
  return ids.length;
}

export interface PlatformStats {
  countriesCount: number;
  programsCount: number;
  opportunitiesCount: number;
  jobsCount: number;
  blogPostsCount: number;
  publishedBlogPostsCount: number;
  ordersCount: number;
  totalRevenueEur: number;
  totalRevenueXaf: number;
}

export async function getPlatformStats(): Promise<PlatformStats> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const paidOrders = snap.orders.filter((o) => o.status === "paid");
    return {
      countriesCount: snap.countries.length,
      programsCount: snap.programs.length,
      opportunitiesCount: snap.opportunities.filter((o) => o.isActive).length,
      jobsCount: snap.jobs.filter((j) => j.isActive).length,
      blogPostsCount: snap.blogPosts.length,
      publishedBlogPostsCount: snap.blogPosts.filter((b) => b.isPublished).length,
      ordersCount: snap.orders.length,
      totalRevenueEur: paidOrders.reduce((s, o) => s + o.amountEur, 0),
      totalRevenueXaf: paidOrders.reduce((s, o) => s + o.amountXaf, 0),
    };
  }

  return withSeedFallback(
    "getPlatformStats",
    () =>
      withDataCache(
        async () => {
          await ensureNeonBootstrap();
          const sqlClient = getNeonSqlClient();
          const rows = (await sqlClient`
            SELECT
              (SELECT COUNT(*)::int FROM countries) AS countries_count,
              (SELECT COUNT(*)::int FROM immigration_programs) AS programs_count,
              (SELECT COUNT(*)::int FROM opportunities WHERE is_active = TRUE) AS opportunities_count,
              (SELECT COUNT(*)::int FROM jobs WHERE is_active = TRUE) AS jobs_count,
              (SELECT COUNT(*)::int FROM blog_posts) AS blog_posts_count,
              (SELECT COUNT(*)::int FROM blog_posts WHERE is_published = TRUE) AS published_blog_posts_count,
              (SELECT COUNT(*)::int FROM orders) AS orders_count,
              (SELECT COALESCE(SUM(CASE WHEN status = 'paid' THEN amount_eur ELSE 0 END), 0)::int FROM orders) AS total_revenue_eur,
              (SELECT COALESCE(SUM(CASE WHEN status = 'paid' THEN amount_xaf ELSE 0 END), 0)::int FROM orders) AS total_revenue_xaf
          `) as Array<Record<string, unknown>>;
          const row = rows[0] ?? {};
          return {
            countriesCount: Number(row.countries_count ?? 0),
            programsCount: Number(row.programs_count ?? 0),
            opportunitiesCount: Number(row.opportunities_count ?? 0),
            jobsCount: Number(row.jobs_count ?? 0),
            blogPostsCount: Number(row.blog_posts_count ?? 0),
            publishedBlogPostsCount: Number(row.published_blog_posts_count ?? 0),
            ordersCount: Number(row.orders_count ?? 0),
            totalRevenueEur: Number(row.total_revenue_eur ?? 0),
            totalRevenueXaf: Number(row.total_revenue_xaf ?? 0),
          };
        },
        ["platform-stats"],
        [CACHE_TAGS.stats],
        1800,
        600
      ),
    () => ({
      countriesCount: INITIAL_COUNTRIES.length,
      programsCount: INITIAL_PROGRAMS.length,
      opportunitiesCount: INITIAL_OPPORTUNITIES.filter((o) => o.isActive).length,
      jobsCount: INITIAL_JOBS.filter((j) => j.isActive).length,
      blogPostsCount: INITIAL_BLOG_POSTS.length,
      publishedBlogPostsCount: INITIAL_BLOG_POSTS.filter((b) => b.isPublished).length,
      ordersCount: 0,
      totalRevenueEur: 0,
      totalRevenueXaf: 0,
    })
  );
}

export interface SitemapSnapshot {
  countries: Array<{ slug: string; updatedAt: string }>;
  programs: Array<{ slug: string; countrySlug: string; updatedAt: string }>;
  opportunities: Array<{ slug: string; updatedAt: string }>;
  jobs: Array<{ slug: string; syncedAt: string }>;
  posts: Array<{
    slug: string;
    locale: ContentLocale;
    translationGroup: string;
    updatedAt: string;
  }>;
}

export async function getSitemapSnapshot(): Promise<SitemapSnapshot> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    return {
      countries: snap.countries.map((c) => ({ slug: c.slug, updatedAt: c.updatedAt })),
      programs: snap.programs.map((p) => ({
        slug: p.slug,
        countrySlug: p.countrySlug,
        updatedAt: p.updatedAt,
      })),
      opportunities: snap.opportunities
        .filter((o) => o.isActive)
        .map((o) => ({ slug: o.slug, updatedAt: o.updatedAt })),
      jobs: snap.jobs
        .filter((j) => j.isActive)
        .slice(0, SITEMAP_JOBS_LIMIT)
        .map((j) => ({ slug: j.slug, syncedAt: j.syncedAt })),
      posts: snap.blogPosts
        .filter((b) => b.isPublished)
        .map((b) => ({
          slug: b.slug,
          locale: (b.locale === "en" ? "en" : "fr") as ContentLocale,
          translationGroup: b.translationGroup || b.slug,
          updatedAt: b.updatedAt,
        })),
    };
  }

  return withSeedFallback(
    "getSitemapSnapshot",
    () =>
      withDataCache(
        async () => {
          await ensureNeonBootstrap();
          const db = getNeonDb();
          const [countryRows, programRows, oppRows, jobRows, postRows] = await Promise.all([
            db
              .select({ slug: countries.slug, updatedAt: countries.updatedAt })
              .from(countries),
            db
              .select({
                slug: immigrationPrograms.slug,
                countrySlug: immigrationPrograms.countrySlug,
                updatedAt: immigrationPrograms.updatedAt,
              })
              .from(immigrationPrograms),
            db
              .select({ slug: opportunities.slug, updatedAt: opportunities.updatedAt })
              .from(opportunities)
              .where(eq(opportunities.isActive, true)),
            db
              .select({ slug: jobs.slug, syncedAt: jobs.syncedAt })
              .from(jobs)
              .where(eq(jobs.isActive, true))
              .orderBy(desc(jobs.isFeatured), desc(jobs.publishedAt))
              .limit(SITEMAP_JOBS_LIMIT),
            db
              .select({
                slug: blogPosts.slug,
                locale: blogPosts.locale,
                translationGroup: blogPosts.translationGroup,
                updatedAt: blogPosts.updatedAt,
              })
              .from(blogPosts)
              .where(eq(blogPosts.isPublished, true)),
          ]);

          return {
            countries: countryRows.map((c) => ({
              slug: c.slug,
              updatedAt: toIso(c.updatedAt),
            })),
            programs: programRows.map((p) => ({
              slug: p.slug,
              countrySlug: p.countrySlug,
              updatedAt: toIso(p.updatedAt),
            })),
            opportunities: oppRows.map((o) => ({
              slug: o.slug,
              updatedAt: toIso(o.updatedAt),
            })),
            jobs: jobRows.map((j) => ({
              slug: j.slug,
              syncedAt: toIso(j.syncedAt),
            })),
            posts: postRows.map((b) => ({
              slug: b.slug,
              locale: (b.locale === "en" ? "en" : "fr") as ContentLocale,
              translationGroup: b.translationGroup || b.slug,
              updatedAt: toIso(b.updatedAt),
            })),
          };
        },
        ["sitemap-snapshot"],
        [CACHE_TAGS.sitemap],
        3600,
        1800
      ),
    () => ({
      countries: INITIAL_COUNTRIES.map((c) => ({ slug: c.slug, updatedAt: c.updatedAt })),
      programs: INITIAL_PROGRAMS.map((p) => ({
        slug: p.slug,
        countrySlug: p.countrySlug,
        updatedAt: p.updatedAt,
      })),
      opportunities: INITIAL_OPPORTUNITIES.filter((o) => o.isActive).map((o) => ({
        slug: o.slug,
        updatedAt: o.updatedAt,
      })),
      jobs: INITIAL_JOBS.filter((j) => j.isActive).map((j) => ({
        slug: j.slug,
        syncedAt: j.syncedAt,
      })),
      posts: INITIAL_BLOG_POSTS.filter((b) => b.isPublished).map((b) => ({
        slug: b.slug,
        locale: b.locale,
        translationGroup: b.translationGroup,
        updatedAt: b.updatedAt,
      })),
    })
  );
}

export async function getPlatformPricingConfig(
  options: { bypassCache?: boolean } = {}
): Promise<PlatformPricingConfig> {
  if (!isNeonConfigured()) {
    return normalizePricingConfig(readLocalSnapshot().pricingSettings);
  }

  const fetchPricing = async (): Promise<PlatformPricingConfig> => {
    await ensureNeonBootstrap();
    const db = getNeonDb();
    const rows = await db
      .select()
      .from(pricingSettings)
      .where(eq(pricingSettings.id, "default"))
      .limit(1);
    const row = rows[0];
    if (!row) {
      return cloneDefaultPlatformPricing();
    }
    return normalizePricingConfig({
      id: row.id,
      products: row.products,
      exchangeRates: row.exchangeRates,
      premiumActions: row.premiumActions,
      updatedBy: row.updatedBy ?? null,
      updatedAt: toIso(row.updatedAt),
    });
  };

  if (options.bypassCache) {
    return normalizePricingConfig(await fetchPricing());
  }

  const cached = await withSeedFallback(
    "getPlatformPricingConfig",
    () =>
      withDataCache(
        fetchPricing,
        ["pricing-settings-v3"],
        [CACHE_TAGS.pricing],
        3600,
        600
      ),
    () => cloneDefaultPlatformPricing()
  );
  return normalizePricingConfig(cached);
}

export async function updatePlatformPricingConfig(params: {
  products?: Partial<Record<TariffProductKey, Partial<ProductTariffConfig>>>;
  exchangeRates?: Partial<ExchangeRatesConfig>;
  premiumActions?: Partial<Record<PremiumActionKey, boolean>>;
  updatedBy?: string | null;
}): Promise<PlatformPricingConfig> {
  const current = await getPlatformPricingConfig({ bypassCache: true });
  const nowIso = new Date().toISOString();

  const mergedProducts: Partial<Record<TariffProductKey, Partial<ProductTariffConfig>>> = {
    cv_single: { ...current.products.cv_single, ...(params.products?.cv_single ?? {}) },
    cv_pro: { ...current.products.cv_pro, ...(params.products?.cv_pro ?? {}) },
    job_apply_single: {
      ...current.products.job_apply_single,
      ...(params.products?.job_apply_single ?? {}),
    },
    simulator_single: {
      ...current.products.simulator_single,
      ...(params.products?.simulator_single ?? {}),
    },
    monthly_pass: {
      ...current.products.monthly_pass,
      ...(params.products?.monthly_pass ?? {}),
    },
    horizon_pass: { ...current.products.horizon_pass, ...(params.products?.horizon_pass ?? {}) },
    expert_review: { ...current.products.expert_review, ...(params.products?.expert_review ?? {}) },
    program_pack: { ...current.products.program_pack, ...(params.products?.program_pack ?? {}) },
    opportunity_pack: {
      ...current.products.opportunity_pack,
      ...(params.products?.opportunity_pack ?? {}),
    },
  };

  const mergedPremiumActions: PremiumActionsConfig = {
    cv_export: { ...current.premiumActions.cv_export },
    job_apply: { ...current.premiumActions.job_apply },
    simulator_breakdown: { ...current.premiumActions.simulator_breakdown },
    program_guides: { ...current.premiumActions.program_guides },
    opportunity_guides: { ...current.premiumActions.opportunity_guides },
  };
  if (params.premiumActions) {
    for (const key of PREMIUM_ACTION_KEYS) {
      const nextVal = params.premiumActions[key];
      if (typeof nextVal !== "boolean") continue;
      if (nextVal !== current.premiumActions[key].isPremium) {
        mergedPremiumActions[key] = {
          key,
          isPremium: nextVal,
          updatedAt: nowIso,
          updatedBy: params.updatedBy ?? null,
        };
      }
    }
  }

  const next = normalizePricingConfig({
    id: "default",
    products: mergedProducts,
    exchangeRates: {
      ...current.exchangeRates,
      ...(params.exchangeRates ?? {}),
      EUR: 1,
    },
    premiumActions: mergedPremiumActions,
    updatedBy: params.updatedBy ?? current.updatedBy ?? null,
    updatedAt: nowIso,
  });

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    snap.pricingSettings = next;
    writeLocalSnapshot(snap);
    return next;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .insert(pricingSettings)
    .values({
      id: "default",
      products: next.products,
      exchangeRates: next.exchangeRates,
      premiumActions: next.premiumActions,
      updatedBy: next.updatedBy ?? null,
      updatedAt: new Date(nowIso),
    })
    .onConflictDoUpdate({
      target: pricingSettings.id,
      set: {
        products: next.products,
        exchangeRates: next.exchangeRates,
        premiumActions: next.premiumActions,
        updatedBy: next.updatedBy ?? null,
        updatedAt: new Date(nowIso),
      },
    });

  safeRevalidateTag(CACHE_TAGS.pricing);
  return next;
}

export async function getSupportSettings(
  options: { bypassCache?: boolean } = {}
): Promise<SupportSettingsRecord> {
  if (!isNeonConfigured()) {
    return normalizeSupportSettings(readLocalSnapshot().supportSettings);
  }

  const fetchSupport = async (): Promise<SupportSettingsRecord> => {
    await ensureNeonBootstrap();
    const db = getNeonDb();
    const rows = await db
      .select()
      .from(supportSettings)
      .where(eq(supportSettings.id, "default"))
      .limit(1);
    const row = rows[0];
    if (!row) {
      return cloneDefaultSupportSettings();
    }
    return normalizeSupportSettings({
      id: row.id,
      whatsappEnabled: row.whatsappEnabled,
      whatsappPhone: row.whatsappPhone,
      supportTeamNameFr: row.supportTeamNameFr,
      supportTeamNameEn: row.supportTeamNameEn,
      responseTimeLabelFr: row.responseTimeLabelFr,
      responseTimeLabelEn: row.responseTimeLabelEn,
      welcomeMessageFr: row.welcomeMessageFr,
      welcomeMessageEn: row.welcomeMessageEn,
      defaultPrefillFr: row.defaultPrefillFr,
      defaultPrefillEn: row.defaultPrefillEn,
      updatedBy: row.updatedBy ?? null,
      updatedAt: toIso(row.updatedAt),
    });
  };

  if (options.bypassCache) {
    return normalizeSupportSettings(await fetchSupport());
  }

  const cached = await withSeedFallback(
    "getSupportSettings",
    () =>
      withDataCache(
        fetchSupport,
        ["support-settings-v1"],
        [CACHE_TAGS.support],
        3600,
        600
      ),
    () => cloneDefaultSupportSettings()
  );
  return normalizeSupportSettings(cached);
}

export async function updateSupportSettings(
  patch: Partial<Omit<SupportSettingsRecord, "id" | "updatedAt">>
): Promise<SupportSettingsRecord> {
  const current = await getSupportSettings({ bypassCache: true });
  const nowIso = new Date().toISOString();

  const next = normalizeSupportSettings({
    ...current,
    ...patch,
    id: "default",
    updatedBy: patch.updatedBy ?? current.updatedBy ?? null,
    updatedAt: nowIso,
  });

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    snap.supportSettings = next;
    writeLocalSnapshot(snap);
    return next;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .insert(supportSettings)
    .values({
      id: "default",
      whatsappEnabled: next.whatsappEnabled,
      whatsappPhone: next.whatsappPhone,
      supportTeamNameFr: next.supportTeamNameFr,
      supportTeamNameEn: next.supportTeamNameEn,
      responseTimeLabelFr: next.responseTimeLabelFr,
      responseTimeLabelEn: next.responseTimeLabelEn,
      welcomeMessageFr: next.welcomeMessageFr,
      welcomeMessageEn: next.welcomeMessageEn,
      defaultPrefillFr: next.defaultPrefillFr,
      defaultPrefillEn: next.defaultPrefillEn,
      updatedBy: next.updatedBy ?? null,
      updatedAt: new Date(nowIso),
    })
    .onConflictDoUpdate({
      target: supportSettings.id,
      set: {
        whatsappEnabled: next.whatsappEnabled,
        whatsappPhone: next.whatsappPhone,
        supportTeamNameFr: next.supportTeamNameFr,
        supportTeamNameEn: next.supportTeamNameEn,
        responseTimeLabelFr: next.responseTimeLabelFr,
        responseTimeLabelEn: next.responseTimeLabelEn,
        welcomeMessageFr: next.welcomeMessageFr,
        welcomeMessageEn: next.welcomeMessageEn,
        defaultPrefillFr: next.defaultPrefillFr,
        defaultPrefillEn: next.defaultPrefillEn,
        updatedBy: next.updatedBy ?? null,
        updatedAt: new Date(nowIso),
      },
    });

  safeRevalidateTag(CACHE_TAGS.support);
  return next;
}

export async function updateProgramPricing(
  slug: string,
  patch: {
    isPaidGuide?: boolean;
    guidePriceEur?: number;
    guidePriceXaf?: number;
  }
): Promise<ImmigrationProgramRecord | null> {
  const nowIso = new Date().toISOString();

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.programs.findIndex((p) => p.slug === slug);
    if (idx < 0) return null;
    const current = snap.programs[idx];
    const updated: ImmigrationProgramRecord = {
      ...current,
      isPaidGuide:
        typeof patch.isPaidGuide === "boolean" ? patch.isPaidGuide : current.isPaidGuide,
      guidePriceEur:
        typeof patch.guidePriceEur === "number"
          ? Math.max(0, Math.round(patch.guidePriceEur))
          : current.guidePriceEur,
      guidePriceXaf:
        typeof patch.guidePriceXaf === "number"
          ? Math.max(0, Math.round(patch.guidePriceXaf))
          : current.guidePriceXaf,
      updatedAt: nowIso,
    };
    snap.programs[idx] = updated;
    writeLocalSnapshot(snap);
    return updated;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  const existingRows = await db
    .select()
    .from(immigrationPrograms)
    .where(eq(immigrationPrograms.slug, slug))
    .limit(1);
  const existing = existingRows[0];
  if (!existing) return null;

  const nextIsPaid =
    typeof patch.isPaidGuide === "boolean" ? patch.isPaidGuide : existing.isPaidGuide;
  const nextEur =
    typeof patch.guidePriceEur === "number"
      ? Math.max(0, Math.round(patch.guidePriceEur))
      : existing.guidePriceEur;
  const nextXaf =
    typeof patch.guidePriceXaf === "number"
      ? Math.max(0, Math.round(patch.guidePriceXaf))
      : existing.guidePriceXaf;

  const updatedRows = await db
    .update(immigrationPrograms)
    .set({
      isPaidGuide: nextIsPaid,
      guidePriceEur: nextEur,
      guidePriceXaf: nextXaf,
      updatedAt: new Date(nowIso),
    })
    .where(eq(immigrationPrograms.slug, slug))
    .returning();

  safeRevalidateTag(CACHE_TAGS.programs);
  const r = updatedRows[0];
  if (!r) return null;
  return {
    ...r,
    status: r.status as ImmigrationProgramRecord["status"],
    syncedAt: toIso(r.syncedAt),
    updatedAt: toIso(r.updatedAt),
  };
}

export async function updateOpportunityPricing(
  slug: string,
  patch: {
    isPaidGuide?: boolean;
    guidePriceEur?: number;
    guidePriceXaf?: number;
  }
): Promise<OpportunityRecord | null> {
  const nowIso = new Date().toISOString();

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.opportunities.findIndex((o) => o.slug === slug);
    if (idx < 0) return null;
    const current = snap.opportunities[idx];
    const updated: OpportunityRecord = {
      ...current,
      isPaidGuide:
        typeof patch.isPaidGuide === "boolean"
          ? patch.isPaidGuide
          : current.isPaidGuide ?? true,
      guidePriceEur:
        typeof patch.guidePriceEur === "number"
          ? Math.max(0, Math.round(patch.guidePriceEur))
          : current.guidePriceEur ?? 15,
      guidePriceXaf:
        typeof patch.guidePriceXaf === "number"
          ? Math.max(0, Math.round(patch.guidePriceXaf))
          : current.guidePriceXaf ?? 9900,
      updatedAt: nowIso,
    };
    snap.opportunities[idx] = updated;
    writeLocalSnapshot(snap);
    return updated;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  const existingRows = await db
    .select()
    .from(opportunities)
    .where(eq(opportunities.slug, slug))
    .limit(1);
  const existing = existingRows[0];
  if (!existing) return null;

  const nextIsPaid =
    typeof patch.isPaidGuide === "boolean" ? patch.isPaidGuide : existing.isPaidGuide;
  const nextEur =
    typeof patch.guidePriceEur === "number"
      ? Math.max(0, Math.round(patch.guidePriceEur))
      : existing.guidePriceEur;
  const nextXaf =
    typeof patch.guidePriceXaf === "number"
      ? Math.max(0, Math.round(patch.guidePriceXaf))
      : existing.guidePriceXaf;

  const updatedRows = await db
    .update(opportunities)
    .set({
      isPaidGuide: nextIsPaid,
      guidePriceEur: nextEur,
      guidePriceXaf: nextXaf,
      updatedAt: new Date(nowIso),
    })
    .where(eq(opportunities.slug, slug))
    .returning();

  safeRevalidateTag(CACHE_TAGS.opportunities);
  const r = updatedRows[0];
  if (!r) return null;
  return {
    ...r,
    externalId: r.externalId ?? null,
    category: r.category as OpportunityCategory,
    status: r.status as OpportunityRecord["status"],
    syncedAt: toIso(r.syncedAt),
    updatedAt: toIso(r.updatedAt),
  };
}

function buildAnalyticsFunnel(params: {
  visitors: number;
  newUsers: number;
  verifiedUsers: number;
  cvs: number;
  applications: number;
  checkoutStarts: number;
  paidOrders: number;
}): AnalyticsFunnelStep[] {
  const rawSteps = [
    { key: "visitors", count: params.visitors },
    { key: "signups", count: params.newUsers },
    { key: "verified_emails", count: params.verifiedUsers },
    { key: "cv_generated", count: params.cvs },
    { key: "job_applications", count: params.applications },
    { key: "checkout_started", count: params.checkoutStarts },
    { key: "paid_orders", count: params.paidOrders },
  ];
  const base = rawSteps[0].count > 0 ? rawSteps[0].count : 0;
  return rawSteps.map((step, idx) => {
    const prev = idx > 0 ? rawSteps[idx - 1].count : null;
    return {
      key: step.key,
      count: step.count,
      conversionFromPrevPct: prev !== null ? (prev > 0 ? roundPct(step.count, prev) : 0) : null,
      conversionFromStartPct: base > 0 ? roundPct(step.count, base) : 0,
    };
  });
}

function buildEmptyAnalyticsReport(
  range: AnalyticsRange,
  uiLocale: ContentLocale = "fr",
  custom?: { from?: string | null; to?: string | null }
): FirstPartyAnalyticsReport {
  const resolved = resolveAnalyticsDateRange(range, new Date(), custom);
  const buckets = generateTimeBuckets(resolved.since, resolved.until, resolved.granularity);
  return {
    range,
    customFrom: resolved.customFrom,
    customTo: resolved.customTo,
    since: resolved.since.toISOString(),
    until: resolved.until.toISOString(),
    granularity: resolved.granularity,
    quickVisitors: {
      today: 0,
      week: 0,
    },
    summary: {
      pageViews: 0,
      pageViewsDeltaPct: resolved.previousSince ? 0 : null,
      uniqueVisitors: 0,
      visitorsDeltaPct: resolved.previousSince ? 0 : null,
      sessions: 0,
      totalActions: 0,
      actionsDeltaPct: resolved.previousSince ? 0 : null,
      pagesPerSession: 0,
      bounceRatePct: 0,
      activeNowVisitors: 0,
    },
    series: buckets.map((bucket) => ({
      bucket,
      label: formatBucketLabel(bucket, resolved.granularity, uiLocale),
      pageViews: 0,
      visitors: 0,
      actions: 0,
      paidOrders: 0,
      revenueXaf: 0,
      revenueEur: 0,
    })),
    topPages: [],
    routeGroups: [],
    topActions: [],
    topCountries: [],
    topReferrers: [],
    topUtmSources: [],
    devices: [],
    browsers: [],
    operatingSystems: [],
    locales: [],
    business: {
      newUsersCount: 0,
      verifiedUsersCount: 0,
      totalUsersAllTime: 0,
      verificationRatePct: 0,
      cvProfilesCount: 0,
      avgAtsScore: 0,
      jobApplicationsCount: 0,
      procedureUpdatesCount: 0,
      totalOrdersCount: 0,
      paidOrdersCount: 0,
      pendingOrdersCount: 0,
      failedOrdersCount: 0,
      checkoutConversionPct: 0,
      revenueXaf: 0,
      revenueEur: 0,
      avgOrderXaf: 0,
      revenueByProduct: [],
      revenueByMethod: [],
      funnel: buildAnalyticsFunnel({
        visitors: 0,
        newUsers: 0,
        verifiedUsers: 0,
        cvs: 0,
        applications: 0,
        checkoutStarts: 0,
        paidOrders: 0,
      }),
    },
    recentEvents: [],
  };
}

export async function insertAnalyticsEvent(event: AnalyticsEventRecord): Promise<void> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const list = Array.isArray(snap.analyticsEvents) ? [...snap.analyticsEvents] : [];
    list.push(event);
    if (list.length > 5000) {
      list.splice(0, list.length - 5000);
    }
    snap.analyticsEvents = list;
    writeLocalSnapshot(snap);
    invalidateMemoryTag(CACHE_TAGS.analytics);
    return;
  }

  if (!process.env.VITEST && isNeonQuotaCircuitOpen()) {
    return;
  }

  try {
    await ensureNeonBootstrap();
    const db = getNeonDb();
    await db.insert(analyticsEvents).values({
      id: event.id,
      eventType: event.eventType,
      eventName: event.eventName,
      category: event.category,
      path: event.path,
      routeGroup: event.routeGroup,
      locale: event.locale,
      visitorHash: event.visitorHash,
      sessionId: event.sessionId,
      userId: event.userId,
      countryCode: event.countryCode,
      referrerHost: event.referrerHost,
      utmSource: event.utmSource,
      utmMedium: event.utmMedium,
      utmCampaign: event.utmCampaign,
      deviceType: event.deviceType,
      browser: event.browser,
      os: event.os,
      metadata: event.metadata,
      createdAt: new Date(event.createdAt),
    });
  } catch (err) {
    tripNeonQuotaCircuit(err);
    console.warn(
      "[Nichot Analytics] Échec d'écriture événement:",
      err instanceof Error ? err.message : err
    );
  }
}

export async function pruneOldAnalyticsEvents(
  olderThanDays: number
): Promise<{ deletedCount: number }> {
  const safeDays = Math.max(7, Math.min(3650, Math.round(olderThanDays)));
  const cutoffMs = Date.now() - safeDays * 86_400_000;
  const cutoffIso = new Date(cutoffMs).toISOString();

  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const list = Array.isArray(snap.analyticsEvents) ? snap.analyticsEvents : [];
    const kept = list.filter((e) => new Date(e.createdAt).getTime() >= cutoffMs);
    const deletedCount = list.length - kept.length;
    snap.analyticsEvents = kept;
    writeLocalSnapshot(snap);
    safeRevalidateTag(CACHE_TAGS.analytics);
    return { deletedCount };
  }

  await ensureNeonBootstrap();
  const sqlClient = getNeonSqlClient();
  const rows = (await sqlClient`
    WITH deleted AS (
      DELETE FROM analytics_events
      WHERE created_at < ${cutoffIso}::timestamptz
      RETURNING id
    )
    SELECT COUNT(*)::int AS cnt FROM deleted
  `) as Array<{ cnt?: number }>;

  safeRevalidateTag(CACHE_TAGS.analytics);
  return { deletedCount: Number(rows[0]?.cnt ?? 0) };
}

function computeLocalAnalyticsReport(options: {
  range: AnalyticsRange;
  from?: string | null;
  to?: string | null;
  localeFilter: "all" | "fr" | "en";
  categoryFilter: string;
  uiLocale: ContentLocale;
}): FirstPartyAnalyticsReport {
  const snap = readLocalSnapshot();
  const nowDate = new Date();
  const resolved = resolveAnalyticsDateRange(options.range, nowDate, {
    from: options.from,
    to: options.to,
  });
  const todayWindow = resolveAnalyticsDateRange("today", nowDate);
  const weekWindow = resolveAnalyticsDateRange("week", nowDate);
  const sinceMs = resolved.since.getTime();
  const untilMs = resolved.until.getTime();
  const prevSinceMs = resolved.previousSince ? resolved.previousSince.getTime() : null;
  const prevUntilMs = resolved.previousUntil ? resolved.previousUntil.getTime() : null;
  const activeCutoffMs = nowDate.getTime() - 30 * 60_000;

  const allEvents = Array.isArray(snap.analyticsEvents) ? snap.analyticsEvents : [];
  const localeMatch = (e: AnalyticsEventRecord) =>
    options.localeFilter === "all" || e.locale === options.localeFilter;
  const categoryMatch = (e: AnalyticsEventRecord) =>
    options.categoryFilter === "all" || e.category === options.categoryFilter;

  const todayUniqueVisitors = new Set(
    allEvents
      .filter((e) => {
        const ts = new Date(e.createdAt).getTime();
        return ts >= todayWindow.since.getTime() && ts <= todayWindow.until.getTime() && localeMatch(e);
      })
      .map((e) => e.visitorHash)
  ).size;
  const weekUniqueVisitors = new Set(
    allEvents
      .filter((e) => {
        const ts = new Date(e.createdAt).getTime();
        return ts >= weekWindow.since.getTime() && ts <= weekWindow.until.getTime() && localeMatch(e);
      })
      .map((e) => e.visitorHash)
  ).size;

  const inCurrentAllCat = allEvents.filter((e) => {
    const ts = new Date(e.createdAt).getTime();
    return ts >= sinceMs && ts <= untilMs && localeMatch(e);
  });
  const inPreviousAllCat =
    prevSinceMs !== null && prevUntilMs !== null
      ? allEvents.filter((e) => {
          const ts = new Date(e.createdAt).getTime();
          return ts >= prevSinceMs && ts < prevUntilMs && localeMatch(e);
        })
      : [];

  const currentPageViews = inCurrentAllCat.filter((e) => e.eventType === "page_view");
  const prevPageViews = inPreviousAllCat.filter((e) => e.eventType === "page_view");
  const currentActions = inCurrentAllCat.filter(
    (e) => e.eventType === "action" && categoryMatch(e)
  );
  const prevActions = inPreviousAllCat.filter(
    (e) => e.eventType === "action" && categoryMatch(e)
  );

  const uniqueVisitorSet = new Set(inCurrentAllCat.map((e) => e.visitorHash));
  const prevVisitorSet = new Set(inPreviousAllCat.map((e) => e.visitorHash));
  const sessionPageCounts = new Map<string, number>();
  for (const pv of currentPageViews) {
    sessionPageCounts.set(pv.sessionId, (sessionPageCounts.get(pv.sessionId) ?? 0) + 1);
  }
  const sessions = sessionPageCounts.size || new Set(inCurrentAllCat.map((e) => e.sessionId)).size;
  const singlePageSessions = Array.from(sessionPageCounts.values()).filter((c) => c === 1).length;
  const bounceRatePct =
    sessionPageCounts.size > 0 ? roundPct(singlePageSessions, sessionPageCounts.size) : 0;
  const pagesPerSession =
    sessions > 0 ? Math.round((currentPageViews.length / sessions) * 100) / 100 : 0;

  const activeNowVisitors = new Set(
    allEvents
      .filter((e) => new Date(e.createdAt).getTime() >= activeCutoffMs && localeMatch(e))
      .map((e) => e.visitorHash)
  ).size;

  // Time series buckets
  const buckets = generateTimeBuckets(resolved.since, resolved.until, resolved.granularity);
  const bucketMap = new Map<
    string,
    {
      pageViews: number;
      visitors: Set<string>;
      actions: number;
      paidOrders: number;
      revenueXaf: number;
      revenueEur: number;
    }
  >();
  for (const b of buckets) {
    bucketMap.set(b, {
      pageViews: 0,
      visitors: new Set<string>(),
      actions: 0,
      paidOrders: 0,
      revenueXaf: 0,
      revenueEur: 0,
    });
  }

  for (const e of inCurrentAllCat) {
    const key = formatBucketKey(new Date(e.createdAt), resolved.granularity);
    const entry = bucketMap.get(key);
    if (!entry) continue;
    entry.visitors.add(e.visitorHash);
    if (e.eventType === "page_view") {
      entry.pageViews += 1;
    } else if (categoryMatch(e)) {
      entry.actions += 1;
    }
  }

  // Orders & business tables in range
  const rangeOrders = snap.orders.filter((o) => {
    const ts = new Date(o.createdAt).getTime();
    return ts >= sinceMs && ts <= untilMs;
  });
  const paidOrders = rangeOrders.filter((o) => o.status === "paid");
  const pendingOrders = rangeOrders.filter((o) => o.status === "pending");
  const failedOrders = rangeOrders.filter((o) => o.status === "failed" || o.status === "cancelled");

  for (const ord of paidOrders) {
    const key = formatBucketKey(new Date(ord.paidAt || ord.createdAt), resolved.granularity);
    const entry = bucketMap.get(key);
    if (!entry) continue;
    entry.paidOrders += 1;
    entry.revenueXaf += ord.amountXaf;
    entry.revenueEur += ord.amountEur;
  }

  const series: AnalyticsTimeSeriesPoint[] = buckets.map((bucket) => {
    const entry = bucketMap.get(bucket)!;
    return {
      bucket,
      label: formatBucketLabel(bucket, resolved.granularity, options.uiLocale),
      pageViews: entry.pageViews,
      visitors: entry.visitors.size,
      actions: entry.actions,
      paidOrders: entry.paidOrders,
      revenueXaf: entry.revenueXaf,
      revenueEur: entry.revenueEur,
    };
  });

  // Top pages
  const pageAgg = new Map<
    string,
    { path: string; routeGroup: string; locale: ContentLocale; views: number; visitors: Set<string> }
  >();
  for (const pv of currentPageViews) {
    const key = `${pv.path}|${pv.locale}`;
    const item = pageAgg.get(key) ?? {
      path: pv.path,
      routeGroup: pv.routeGroup,
      locale: pv.locale,
      views: 0,
      visitors: new Set<string>(),
    };
    item.views += 1;
    item.visitors.add(pv.visitorHash);
    pageAgg.set(key, item);
  }
  const topPages: AnalyticsTopPageItem[] = Array.from(pageAgg.values())
    .sort((a, b) => b.views - a.views)
    .slice(0, 15)
    .map((item) => ({
      path: item.path,
      routeGroup: item.routeGroup,
      locale: item.locale,
      views: item.views,
      visitors: item.visitors.size,
      sharePct: roundPct(item.views, currentPageViews.length),
    }));

  // Route groups
  const rgAgg = new Map<string, { views: number; visitors: Set<string> }>();
  for (const pv of currentPageViews) {
    const item = rgAgg.get(pv.routeGroup) ?? { views: 0, visitors: new Set<string>() };
    item.views += 1;
    item.visitors.add(pv.visitorHash);
    rgAgg.set(pv.routeGroup, item);
  }
  const routeGroups: AnalyticsRouteGroupItem[] = Array.from(rgAgg.entries())
    .sort((a, b) => b[1].views - a[1].views)
    .slice(0, 12)
    .map(([routeGroup, item]) => ({
      routeGroup,
      views: item.views,
      visitors: item.visitors.size,
      sharePct: roundPct(item.views, currentPageViews.length),
    }));

  // Top actions
  const actionAgg = new Map<
    string,
    { eventName: string; category: AnalyticsEventCategory; count: number; visitors: Set<string> }
  >();
  for (const act of currentActions) {
    const key = `${act.eventName}|${act.category}`;
    const item = actionAgg.get(key) ?? {
      eventName: act.eventName,
      category: act.category,
      count: 0,
      visitors: new Set<string>(),
    };
    item.count += 1;
    item.visitors.add(act.visitorHash);
    actionAgg.set(key, item);
  }
  const topActions: AnalyticsActionItem[] = Array.from(actionAgg.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 20)
    .map((item) => ({
      eventName: item.eventName,
      category: item.category,
      count: item.count,
      uniqueVisitors: item.visitors.size,
      sharePct: roundPct(item.count, currentActions.length),
    }));

  const buildBreakdown = (
    source: AnalyticsEventRecord[],
    selector: (e: AnalyticsEventRecord) => string | null | undefined,
    limit = 15,
    skipEmpty = false
  ): AnalyticsBreakdownItem[] => {
    const agg = new Map<string, { count: number; visitors: Set<string> }>();
    let total = 0;
    for (const ev of source) {
      const val = selector(ev);
      if (skipEmpty && (!val || !val.trim())) continue;
      const key = val && val.trim() ? val.trim() : "unknown";
      total += 1;
      const item = agg.get(key) ?? { count: 0, visitors: new Set<string>() };
      item.count += 1;
      item.visitors.add(ev.visitorHash);
      agg.set(key, item);
    }
    return Array.from(agg.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, limit)
      .map(([key, item]) => ({
        key,
        count: item.count,
        visitors: item.visitors.size,
        sharePct: roundPct(item.count, total),
      }));
  };

  const visitBasis = currentPageViews.length > 0 ? currentPageViews : inCurrentAllCat;
  const topCountries: AnalyticsCountryItem[] = buildBreakdown(
    visitBasis,
    (e) => e.countryCode || "UNKNOWN",
    15
  ).map((b) => ({
    countryCode: b.key,
    visits: b.count,
    visitors: b.visitors,
    sharePct: b.sharePct,
  }));

  const topReferrers = buildBreakdown(visitBasis, (e) => e.referrerHost || "direct", 15);
  const topUtmSources = buildBreakdown(visitBasis, (e) => e.utmSource, 10, true);
  const devices = buildBreakdown(visitBasis, (e) => e.deviceType || "desktop", 6);
  const browsers = buildBreakdown(visitBasis, (e) => e.browser || "Other", 10);
  const operatingSystems = buildBreakdown(visitBasis, (e) => e.os || "Other", 10);
  const locales = buildBreakdown(visitBasis, (e) => e.locale, 4);

  // Business metrics
  const newUsers = snap.users.filter((u) => {
    const ts = new Date(u.createdAt).getTime();
    return ts >= sinceMs && ts <= untilMs;
  });
  const verifiedUsersCount = newUsers.filter((u) => u.emailVerified).length;
  const rangeCvs = snap.cvProfiles.filter((cv) => {
    const ts = new Date(cv.createdAt).getTime();
    return ts >= sinceMs && ts <= untilMs;
  });
  const avgAtsScore =
    rangeCvs.length > 0
      ? Math.round(rangeCvs.reduce((sum, cv) => sum + cv.atsScore, 0) / rangeCvs.length)
      : 0;
  const rangeApps = snap.jobApplications.filter((a) => {
    const ts = new Date(a.createdAt).getTime();
    return ts >= sinceMs && ts <= untilMs;
  });
  const rangeProcUpdates = snap.procedureProgress.filter((p) => {
    const ts = new Date(p.updatedAt).getTime();
    return ts >= sinceMs && ts <= untilMs;
  });

  const revenueXaf = paidOrders.reduce((sum, o) => sum + o.amountXaf, 0);
  const revenueEur = paidOrders.reduce((sum, o) => sum + o.amountEur, 0);
  const avgOrderXaf = paidOrders.length > 0 ? Math.round(revenueXaf / paidOrders.length) : 0;

  const prodAgg = new Map<TariffProductKey, { ordersCount: number; revenueXaf: number; revenueEur: number }>();
  const methodAgg = new Map<string, number>();
  for (const ord of paidOrders) {
    const p = prodAgg.get(ord.productType) ?? { ordersCount: 0, revenueXaf: 0, revenueEur: 0 };
    p.ordersCount += 1;
    p.revenueXaf += ord.amountXaf;
    p.revenueEur += ord.amountEur;
    prodAgg.set(ord.productType, p);
    methodAgg.set(ord.paymentMethod, (methodAgg.get(ord.paymentMethod) ?? 0) + 1);
  }

  const revenueByProduct: AnalyticsProductRevenueItem[] = Array.from(prodAgg.entries())
    .sort((a, b) => b[1].revenueXaf - a[1].revenueXaf)
    .map(([productType, v]) => ({
      productType,
      ordersCount: v.ordersCount,
      revenueXaf: v.revenueXaf,
      revenueEur: v.revenueEur,
      sharePct: roundPct(v.revenueXaf, revenueXaf),
    }));

  const revenueByMethod: AnalyticsBreakdownItem[] = Array.from(methodAgg.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => ({
      key,
      count,
      visitors: count,
      sharePct: roundPct(count, paidOrders.length),
    }));

  const checkoutStartEvents = inCurrentAllCat.filter(
    (e) => e.eventType === "action" && e.eventName === "checkout_started"
  ).length;
  const effectiveCheckoutStarts = Math.max(checkoutStartEvents, rangeOrders.length);
  const cvEventCount = inCurrentAllCat.filter(
    (e) => e.eventType === "action" && e.eventName === "cv_generated"
  ).length;
  const jobApplyEventCount = inCurrentAllCat.filter(
    (e) => e.eventType === "action" && e.eventName === "job_applied"
  ).length;

  const recentEvents = [...inCurrentAllCat]
    .filter(categoryMatch)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 40);

  return {
    range: options.range,
    customFrom: resolved.customFrom,
    customTo: resolved.customTo,
    since: resolved.since.toISOString(),
    until: resolved.until.toISOString(),
    granularity: resolved.granularity,
    quickVisitors: {
      today: todayUniqueVisitors,
      week: weekUniqueVisitors,
    },
    summary: {
      pageViews: currentPageViews.length,
      pageViewsDeltaPct:
        prevSinceMs !== null ? computeDeltaPct(currentPageViews.length, prevPageViews.length) : null,
      uniqueVisitors: uniqueVisitorSet.size,
      visitorsDeltaPct:
        prevSinceMs !== null ? computeDeltaPct(uniqueVisitorSet.size, prevVisitorSet.size) : null,
      sessions,
      totalActions: currentActions.length,
      actionsDeltaPct:
        prevSinceMs !== null ? computeDeltaPct(currentActions.length, prevActions.length) : null,
      pagesPerSession,
      bounceRatePct,
      activeNowVisitors,
    },
    series,
    topPages,
    routeGroups,
    topActions,
    topCountries,
    topReferrers,
    topUtmSources,
    devices,
    browsers,
    operatingSystems,
    locales,
    business: {
      newUsersCount: newUsers.length,
      verifiedUsersCount,
      totalUsersAllTime: snap.users.length,
      verificationRatePct: roundPct(verifiedUsersCount, newUsers.length),
      cvProfilesCount: rangeCvs.length,
      avgAtsScore,
      jobApplicationsCount: rangeApps.length,
      procedureUpdatesCount: rangeProcUpdates.length,
      totalOrdersCount: rangeOrders.length,
      paidOrdersCount: paidOrders.length,
      pendingOrdersCount: pendingOrders.length,
      failedOrdersCount: failedOrders.length,
      checkoutConversionPct: roundPct(paidOrders.length, effectiveCheckoutStarts),
      revenueXaf,
      revenueEur,
      avgOrderXaf,
      revenueByProduct,
      revenueByMethod,
      funnel: buildAnalyticsFunnel({
        visitors: uniqueVisitorSet.size,
        newUsers: newUsers.length,
        verifiedUsers: verifiedUsersCount,
        cvs: Math.max(rangeCvs.length, cvEventCount),
        applications: Math.max(rangeApps.length, jobApplyEventCount),
        checkoutStarts: effectiveCheckoutStarts,
        paidOrders: paidOrders.length,
      }),
    },
    recentEvents,
  };
}

export async function getAnalyticsDashboardData(options: {
  range: AnalyticsRange;
  from?: string | null;
  to?: string | null;
  localeFilter?: "all" | "fr" | "en";
  categoryFilter?: string;
  uiLocale?: ContentLocale;
  bypassCache?: boolean;
}): Promise<FirstPartyAnalyticsReport> {
  const localeFilter = options.localeFilter ?? "all";
  const categoryFilter = options.categoryFilter?.trim() || "all";
  const uiLocale = options.uiLocale ?? "fr";

  if (!isNeonConfigured()) {
    return computeLocalAnalyticsReport({
      range: options.range,
      from: options.from,
      to: options.to,
      localeFilter,
      categoryFilter,
      uiLocale,
    });
  }

  const runNeonQuery = async (): Promise<FirstPartyAnalyticsReport> => {
    await ensureNeonBootstrap();
    const sqlClient = getNeonSqlClient();
    const nowDate = new Date();
    const resolved = resolveAnalyticsDateRange(options.range, nowDate, {
      from: options.from,
      to: options.to,
    });
    const todayWindow = resolveAnalyticsDateRange("today", nowDate);
    const weekWindow = resolveAnalyticsDateRange("week", nowDate);
    const nowIso = nowDate.toISOString();
    const todaySinceIso = todayWindow.since.toISOString();
    const weekSinceIso = weekWindow.since.toISOString();
    const sinceIso = resolved.since.toISOString();
    const untilIso = resolved.until.toISOString();
    const prevSinceIso = resolved.previousSince ? resolved.previousSince.toISOString() : null;
    const prevUntilIso = resolved.previousUntil ? resolved.previousUntil.toISOString() : null;
    const activeCutoffIso = new Date(nowDate.getTime() - 30 * 60_000).toISOString();
    const loc = localeFilter === "all" ? null : localeFilter;
    const cat = categoryFilter === "all" ? null : categoryFilter;
    const gran = resolved.granularity;

    const [
      currKpiRows,
      prevKpiRows,
      bounceRows,
      activeRows,
      quickVisitorsRows,
      seriesEventRows,
      seriesOrderRows,
      topPageRows,
      routeGroupRows,
      topActionRows,
      countryRows,
      referrerRows,
      utmRows,
      deviceRows,
      browserRows,
      osRows,
      localeRows,
      usersStatsRows,
      cvStatsRows,
      appStatsRows,
      procStatsRows,
      orderSummaryRows,
      orderProductRows,
      orderMethodRows,
      recentRows,
      checkoutEventRows,
    ] = await Promise.all([
      sqlClient`
        SELECT
          COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
          COUNT(DISTINCT visitor_hash)::int AS unique_visitors,
          COUNT(DISTINCT session_id)::int AS sessions,
          COUNT(*) FILTER (WHERE event_type = 'action' AND (${cat}::text IS NULL OR category = ${cat}))::int AS total_actions
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND (${loc}::text IS NULL OR locale = ${loc})
      ` as Promise<Array<Record<string, unknown>>>,
      prevSinceIso && prevUntilIso
        ? (sqlClient`
            SELECT
              COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
              COUNT(DISTINCT visitor_hash)::int AS unique_visitors,
              COUNT(*) FILTER (WHERE event_type = 'action' AND (${cat}::text IS NULL OR category = ${cat}))::int AS total_actions
            FROM analytics_events
            WHERE created_at >= ${prevSinceIso}::timestamptz
              AND created_at < ${prevUntilIso}::timestamptz
              AND (${loc}::text IS NULL OR locale = ${loc})
          ` as Promise<Array<Record<string, unknown>>>)
        : Promise.resolve([]),
      sqlClient`
        WITH sess AS (
          SELECT session_id, COUNT(*)::int AS pv_cnt
          FROM analytics_events
          WHERE created_at >= ${sinceIso}::timestamptz
            AND created_at <= ${untilIso}::timestamptz
            AND event_type = 'page_view'
            AND (${loc}::text IS NULL OR locale = ${loc})
          GROUP BY session_id
        )
        SELECT
          COUNT(*)::int AS total_pv_sessions,
          COUNT(*) FILTER (WHERE pv_cnt = 1)::int AS single_pv_sessions
        FROM sess
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT COUNT(DISTINCT visitor_hash)::int AS active_visitors
        FROM analytics_events
        WHERE created_at >= ${activeCutoffIso}::timestamptz
          AND (${loc}::text IS NULL OR locale = ${loc})
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT
          COUNT(DISTINCT visitor_hash) FILTER (
            WHERE created_at >= ${todaySinceIso}::timestamptz
              AND created_at <= ${nowIso}::timestamptz
          )::int AS today_visitors,
          COUNT(DISTINCT visitor_hash) FILTER (
            WHERE created_at >= ${weekSinceIso}::timestamptz
              AND created_at <= ${nowIso}::timestamptz
          )::int AS week_visitors
        FROM analytics_events
        WHERE created_at >= ${weekSinceIso}::timestamptz
          AND (${loc}::text IS NULL OR locale = ${loc})
      ` as Promise<Array<Record<string, unknown>>>,
      gran === "hour"
        ? (sqlClient`
            SELECT
              DATE_TRUNC('hour', created_at AT TIME ZONE 'UTC') AS bucket,
              COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
              COUNT(DISTINCT visitor_hash)::int AS visitors,
              COUNT(*) FILTER (WHERE event_type = 'action' AND (${cat}::text IS NULL OR category = ${cat}))::int AS actions
            FROM analytics_events
            WHERE created_at >= ${sinceIso}::timestamptz
              AND created_at <= ${untilIso}::timestamptz
              AND (${loc}::text IS NULL OR locale = ${loc})
            GROUP BY bucket
            ORDER BY bucket ASC
          ` as Promise<Array<Record<string, unknown>>>)
        : (sqlClient`
            SELECT
              DATE_TRUNC('day', created_at AT TIME ZONE 'UTC') AS bucket,
              COUNT(*) FILTER (WHERE event_type = 'page_view')::int AS page_views,
              COUNT(DISTINCT visitor_hash)::int AS visitors,
              COUNT(*) FILTER (WHERE event_type = 'action' AND (${cat}::text IS NULL OR category = ${cat}))::int AS actions
            FROM analytics_events
            WHERE created_at >= ${sinceIso}::timestamptz
              AND created_at <= ${untilIso}::timestamptz
              AND (${loc}::text IS NULL OR locale = ${loc})
            GROUP BY bucket
            ORDER BY bucket ASC
          ` as Promise<Array<Record<string, unknown>>>),
      gran === "hour"
        ? (sqlClient`
            SELECT
              DATE_TRUNC('hour', COALESCE(paid_at, created_at) AT TIME ZONE 'UTC') AS bucket,
              COUNT(*)::int AS paid_orders,
              COALESCE(SUM(amount_xaf), 0)::int AS revenue_xaf,
              COALESCE(SUM(amount_eur), 0)::int AS revenue_eur
            FROM orders
            WHERE status = 'paid'
              AND COALESCE(paid_at, created_at) >= ${sinceIso}::timestamptz
              AND COALESCE(paid_at, created_at) <= ${untilIso}::timestamptz
            GROUP BY bucket
            ORDER BY bucket ASC
          ` as Promise<Array<Record<string, unknown>>>)
        : (sqlClient`
            SELECT
              DATE_TRUNC('day', COALESCE(paid_at, created_at) AT TIME ZONE 'UTC') AS bucket,
              COUNT(*)::int AS paid_orders,
              COALESCE(SUM(amount_xaf), 0)::int AS revenue_xaf,
              COALESCE(SUM(amount_eur), 0)::int AS revenue_eur
            FROM orders
            WHERE status = 'paid'
              AND COALESCE(paid_at, created_at) >= ${sinceIso}::timestamptz
              AND COALESCE(paid_at, created_at) <= ${untilIso}::timestamptz
            GROUP BY bucket
            ORDER BY bucket ASC
          ` as Promise<Array<Record<string, unknown>>>),
      sqlClient`
        SELECT path, route_group, locale, COUNT(*)::int AS views, COUNT(DISTINCT visitor_hash)::int AS visitors
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND event_type = 'page_view'
          AND (${loc}::text IS NULL OR locale = ${loc})
        GROUP BY path, route_group, locale
        ORDER BY views DESC
        LIMIT 15
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT route_group, COUNT(*)::int AS views, COUNT(DISTINCT visitor_hash)::int AS visitors
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND event_type = 'page_view'
          AND (${loc}::text IS NULL OR locale = ${loc})
        GROUP BY route_group
        ORDER BY views DESC
        LIMIT 12
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT event_name, category, COUNT(*)::int AS cnt, COUNT(DISTINCT visitor_hash)::int AS visitors
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND event_type = 'action'
          AND (${loc}::text IS NULL OR locale = ${loc})
          AND (${cat}::text IS NULL OR category = ${cat})
        GROUP BY event_name, category
        ORDER BY cnt DESC
        LIMIT 20
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT country_code AS key, COUNT(*)::int AS cnt, COUNT(DISTINCT visitor_hash)::int AS visitors
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND (${loc}::text IS NULL OR locale = ${loc})
        GROUP BY country_code
        ORDER BY cnt DESC
        LIMIT 15
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT referrer_host AS key, COUNT(*)::int AS cnt, COUNT(DISTINCT visitor_hash)::int AS visitors
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND (${loc}::text IS NULL OR locale = ${loc})
        GROUP BY referrer_host
        ORDER BY cnt DESC
        LIMIT 15
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT utm_source AS key, COUNT(*)::int AS cnt, COUNT(DISTINCT visitor_hash)::int AS visitors
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND utm_source IS NOT NULL
          AND utm_source <> ''
          AND (${loc}::text IS NULL OR locale = ${loc})
        GROUP BY utm_source
        ORDER BY cnt DESC
        LIMIT 10
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT device_type AS key, COUNT(*)::int AS cnt, COUNT(DISTINCT visitor_hash)::int AS visitors
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND (${loc}::text IS NULL OR locale = ${loc})
        GROUP BY device_type
        ORDER BY cnt DESC
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT browser AS key, COUNT(*)::int AS cnt, COUNT(DISTINCT visitor_hash)::int AS visitors
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND (${loc}::text IS NULL OR locale = ${loc})
        GROUP BY browser
        ORDER BY cnt DESC
        LIMIT 10
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT os AS key, COUNT(*)::int AS cnt, COUNT(DISTINCT visitor_hash)::int AS visitors
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND (${loc}::text IS NULL OR locale = ${loc})
        GROUP BY os
        ORDER BY cnt DESC
        LIMIT 10
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT locale AS key, COUNT(*)::int AS cnt, COUNT(DISTINCT visitor_hash)::int AS visitors
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
        GROUP BY locale
        ORDER BY cnt DESC
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT
          COUNT(*)::int AS total_all_time,
          COUNT(*) FILTER (WHERE created_at >= ${sinceIso}::timestamptz AND created_at <= ${untilIso}::timestamptz)::int AS new_users,
          COUNT(*) FILTER (WHERE email_verified = TRUE AND created_at >= ${sinceIso}::timestamptz AND created_at <= ${untilIso}::timestamptz)::int AS verified_users
        FROM users
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT
          COUNT(*)::int AS cv_count,
          COALESCE(ROUND(AVG(ats_score)), 0)::int AS avg_ats
        FROM cv_profiles
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT COUNT(*)::int AS app_count
        FROM job_applications
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT COUNT(*)::int AS proc_count
        FROM procedure_progress
        WHERE updated_at >= ${sinceIso}::timestamptz
          AND updated_at <= ${untilIso}::timestamptz
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT
          COUNT(*)::int AS total_orders,
          COUNT(*) FILTER (WHERE status = 'paid')::int AS paid_orders,
          COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_orders,
          COUNT(*) FILTER (WHERE status IN ('failed', 'cancelled'))::int AS failed_orders,
          COALESCE(SUM(amount_xaf) FILTER (WHERE status = 'paid'), 0)::int AS revenue_xaf,
          COALESCE(SUM(amount_eur) FILTER (WHERE status = 'paid'), 0)::int AS revenue_eur
        FROM orders
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT
          product_type,
          COUNT(*)::int AS orders_count,
          COALESCE(SUM(amount_xaf), 0)::int AS revenue_xaf,
          COALESCE(SUM(amount_eur), 0)::int AS revenue_eur
        FROM orders
        WHERE status = 'paid'
          AND created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
        GROUP BY product_type
        ORDER BY revenue_xaf DESC
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT payment_method AS key, COUNT(*)::int AS cnt
        FROM orders
        WHERE status = 'paid'
          AND created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
        GROUP BY payment_method
        ORDER BY cnt DESC
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT
          id, event_type, event_name, category, path, route_group, locale,
          visitor_hash, session_id, user_id, country_code, referrer_host,
          utm_source, utm_medium, utm_campaign, device_type, browser, os,
          metadata, created_at
        FROM analytics_events
        WHERE created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND (${loc}::text IS NULL OR locale = ${loc})
          AND (${cat}::text IS NULL OR category = ${cat})
        ORDER BY created_at DESC
        LIMIT 40
      ` as Promise<Array<Record<string, unknown>>>,
      sqlClient`
        SELECT
          COUNT(*) FILTER (WHERE event_name = 'checkout_started')::int AS checkout_starts,
          COUNT(*) FILTER (WHERE event_name = 'cv_generated')::int AS cv_events,
          COUNT(*) FILTER (WHERE event_name = 'job_applied')::int AS job_apply_events
        FROM analytics_events
        WHERE event_type = 'action'
          AND created_at >= ${sinceIso}::timestamptz
          AND created_at <= ${untilIso}::timestamptz
          AND (${loc}::text IS NULL OR locale = ${loc})
      ` as Promise<Array<Record<string, unknown>>>,
    ]);

    const curr = currKpiRows[0] ?? {};
    const prev = prevKpiRows[0] ?? null;
    const pageViews = Number(curr.page_views ?? 0);
    const uniqueVisitors = Number(curr.unique_visitors ?? 0);
    const sessions = Number(curr.sessions ?? 0);
    const totalActions = Number(curr.total_actions ?? 0);

    const totalPvSessions = Number(bounceRows[0]?.total_pv_sessions ?? 0);
    const singlePvSessions = Number(bounceRows[0]?.single_pv_sessions ?? 0);
    const bounceRatePct =
      totalPvSessions > 0 ? roundPct(singlePvSessions, totalPvSessions) : 0;
    const pagesPerSession =
      sessions > 0 ? Math.round((pageViews / sessions) * 100) / 100 : 0;
    const activeNowVisitors = Number(activeRows[0]?.active_visitors ?? 0);

    const buckets = generateTimeBuckets(resolved.since, resolved.until, gran);
    const eventByBucket = new Map<string, { pageViews: number; visitors: number; actions: number }>();
    for (const r of seriesEventRows) {
      const bKey = formatBucketKey(new Date(String(r.bucket)), gran);
      eventByBucket.set(bKey, {
        pageViews: Number(r.page_views ?? 0),
        visitors: Number(r.visitors ?? 0),
        actions: Number(r.actions ?? 0),
      });
    }
    const orderByBucket = new Map<string, { paidOrders: number; revenueXaf: number; revenueEur: number }>();
    for (const r of seriesOrderRows) {
      const bKey = formatBucketKey(new Date(String(r.bucket)), gran);
      orderByBucket.set(bKey, {
        paidOrders: Number(r.paid_orders ?? 0),
        revenueXaf: Number(r.revenue_xaf ?? 0),
        revenueEur: Number(r.revenue_eur ?? 0),
      });
    }

    const series: AnalyticsTimeSeriesPoint[] = buckets.map((bucket) => {
      const ev = eventByBucket.get(bucket);
      const ord = orderByBucket.get(bucket);
      return {
        bucket,
        label: formatBucketLabel(bucket, gran, uiLocale),
        pageViews: ev?.pageViews ?? 0,
        visitors: ev?.visitors ?? 0,
        actions: ev?.actions ?? 0,
        paidOrders: ord?.paidOrders ?? 0,
        revenueXaf: ord?.revenueXaf ?? 0,
        revenueEur: ord?.revenueEur ?? 0,
      };
    });

    const mapBreakdown = (rows: Array<Record<string, unknown>>): AnalyticsBreakdownItem[] => {
      const total = rows.reduce((sum, r) => sum + Number(r.cnt ?? 0), 0);
      return rows.map((r) => ({
        key: String(r.key ?? "unknown"),
        count: Number(r.cnt ?? 0),
        visitors: Number(r.visitors ?? 0),
        sharePct: roundPct(Number(r.cnt ?? 0), total),
      }));
    };

    const userStats = usersStatsRows[0] ?? {};
    const newUsersCount = Number(userStats.new_users ?? 0);
    const verifiedUsersCount = Number(userStats.verified_users ?? 0);
    const totalUsersAllTime = Number(userStats.total_all_time ?? 0);
    const cvProfilesCount = Number(cvStatsRows[0]?.cv_count ?? 0);
    const avgAtsScore = Number(cvStatsRows[0]?.avg_ats ?? 0);
    const jobApplicationsCount = Number(appStatsRows[0]?.app_count ?? 0);
    const procedureUpdatesCount = Number(procStatsRows[0]?.proc_count ?? 0);

    const ordSum = orderSummaryRows[0] ?? {};
    const totalOrdersCount = Number(ordSum.total_orders ?? 0);
    const paidOrdersCount = Number(ordSum.paid_orders ?? 0);
    const pendingOrdersCount = Number(ordSum.pending_orders ?? 0);
    const failedOrdersCount = Number(ordSum.failed_orders ?? 0);
    const revenueXaf = Number(ordSum.revenue_xaf ?? 0);
    const revenueEur = Number(ordSum.revenue_eur ?? 0);
    const avgOrderXaf = paidOrdersCount > 0 ? Math.round(revenueXaf / paidOrdersCount) : 0;

    const checkoutStarts = Math.max(
      Number(checkoutEventRows[0]?.checkout_starts ?? 0),
      totalOrdersCount
    );
    const cvEvents = Number(checkoutEventRows[0]?.cv_events ?? 0);
    const jobApplyEvents = Number(checkoutEventRows[0]?.job_apply_events ?? 0);

    const revenueByProduct: AnalyticsProductRevenueItem[] = orderProductRows.map((r) => ({
      productType: String(r.product_type) as TariffProductKey,
      ordersCount: Number(r.orders_count ?? 0),
      revenueXaf: Number(r.revenue_xaf ?? 0),
      revenueEur: Number(r.revenue_eur ?? 0),
      sharePct: roundPct(Number(r.revenue_xaf ?? 0), revenueXaf),
    }));

    const methodTotal = orderMethodRows.reduce((sum, r) => sum + Number(r.cnt ?? 0), 0);
    const revenueByMethod: AnalyticsBreakdownItem[] = orderMethodRows.map((r) => ({
      key: String(r.key ?? "unknown"),
      count: Number(r.cnt ?? 0),
      visitors: Number(r.cnt ?? 0),
      sharePct: roundPct(Number(r.cnt ?? 0), methodTotal),
    }));

    const topPages: AnalyticsTopPageItem[] = topPageRows.map((r) => ({
      path: String(r.path ?? "/"),
      routeGroup: String(r.route_group ?? "other"),
      locale: r.locale === "en" ? "en" : "fr",
      views: Number(r.views ?? 0),
      visitors: Number(r.visitors ?? 0),
      sharePct: roundPct(Number(r.views ?? 0), pageViews),
    }));

    const routeGroups: AnalyticsRouteGroupItem[] = routeGroupRows.map((r) => ({
      routeGroup: String(r.route_group ?? "other"),
      views: Number(r.views ?? 0),
      visitors: Number(r.visitors ?? 0),
      sharePct: roundPct(Number(r.views ?? 0), pageViews),
    }));

    const actionTotal = topActionRows.reduce((sum, r) => sum + Number(r.cnt ?? 0), 0);
    const topActions: AnalyticsActionItem[] = topActionRows.map((r) => ({
      eventName: String(r.event_name ?? "action"),
      category: String(r.category ?? "engagement") as AnalyticsEventCategory,
      count: Number(r.cnt ?? 0),
      uniqueVisitors: Number(r.visitors ?? 0),
      sharePct: roundPct(Number(r.cnt ?? 0), actionTotal),
    }));

    const countryTotal = countryRows.reduce((sum, r) => sum + Number(r.cnt ?? 0), 0);
    const topCountries: AnalyticsCountryItem[] = countryRows.map((r) => ({
      countryCode: String(r.key ?? "UNKNOWN"),
      visits: Number(r.cnt ?? 0),
      visitors: Number(r.visitors ?? 0),
      sharePct: roundPct(Number(r.cnt ?? 0), countryTotal),
    }));

    const recentEvents: AnalyticsEventRecord[] = recentRows.map((r) => ({
      id: String(r.id),
      eventType: r.event_type === "page_view" ? "page_view" : "action",
      eventName: String(r.event_name),
      category: String(r.category) as AnalyticsEventCategory,
      path: String(r.path),
      routeGroup: String(r.route_group),
      locale: r.locale === "en" ? "en" : "fr",
      visitorHash: String(r.visitor_hash),
      sessionId: String(r.session_id),
      userId: r.user_id ? String(r.user_id) : null,
      countryCode: String(r.country_code ?? "UNKNOWN"),
      referrerHost: String(r.referrer_host ?? "direct"),
      utmSource: r.utm_source ? String(r.utm_source) : null,
      utmMedium: r.utm_medium ? String(r.utm_medium) : null,
      utmCampaign: r.utm_campaign ? String(r.utm_campaign) : null,
      deviceType:
        r.device_type === "mobile" || r.device_type === "tablet" ? r.device_type : "desktop",
      browser: String(r.browser ?? "Other"),
      os: String(r.os ?? "Other"),
      metadata:
        r.metadata && typeof r.metadata === "object" && !Array.isArray(r.metadata)
          ? (r.metadata as Record<string, AnalyticsMetadataValue>)
          : {},
      createdAt: toIso(r.created_at as Date | string),
    }));

    const quickRow = quickVisitorsRows[0] ?? {};
    return {
      range: options.range,
      customFrom: resolved.customFrom,
      customTo: resolved.customTo,
      since: sinceIso,
      until: untilIso,
      granularity: gran,
      quickVisitors: {
        today: Number(quickRow.today_visitors ?? 0),
        week: Number(quickRow.week_visitors ?? 0),
      },
      summary: {
        pageViews,
        pageViewsDeltaPct: prev ? computeDeltaPct(pageViews, Number(prev.page_views ?? 0)) : null,
        uniqueVisitors,
        visitorsDeltaPct: prev
          ? computeDeltaPct(uniqueVisitors, Number(prev.unique_visitors ?? 0))
          : null,
        sessions,
        totalActions,
        actionsDeltaPct: prev
          ? computeDeltaPct(totalActions, Number(prev.total_actions ?? 0))
          : null,
        pagesPerSession,
        bounceRatePct,
        activeNowVisitors,
      },
      series,
      topPages,
      routeGroups,
      topActions,
      topCountries,
      topReferrers: mapBreakdown(referrerRows),
      topUtmSources: mapBreakdown(utmRows),
      devices: mapBreakdown(deviceRows),
      browsers: mapBreakdown(browserRows),
      operatingSystems: mapBreakdown(osRows),
      locales: mapBreakdown(localeRows),
      business: {
        newUsersCount,
        verifiedUsersCount,
        totalUsersAllTime,
        verificationRatePct: roundPct(verifiedUsersCount, newUsersCount),
        cvProfilesCount,
        avgAtsScore,
        jobApplicationsCount,
        procedureUpdatesCount,
        totalOrdersCount,
        paidOrdersCount,
        pendingOrdersCount,
        failedOrdersCount,
        checkoutConversionPct: roundPct(paidOrdersCount, checkoutStarts),
        revenueXaf,
        revenueEur,
        avgOrderXaf,
        revenueByProduct,
        revenueByMethod,
        funnel: buildAnalyticsFunnel({
          visitors: uniqueVisitors,
          newUsers: newUsersCount,
          verifiedUsers: verifiedUsersCount,
          cvs: Math.max(cvProfilesCount, cvEvents),
          applications: Math.max(jobApplicationsCount, jobApplyEvents),
          checkoutStarts,
          paidOrders: paidOrdersCount,
        }),
      },
      recentEvents,
    };
  };

  return withSeedFallback(
    "getAnalyticsDashboardData",
    async () => {
      if (options.bypassCache) {
        return runNeonQuery();
      }
      return getOrSetMemoryCache({
        key: `analytics-dashboard:${options.range}:${options.from ?? ""}:${options.to ?? ""}:${localeFilter}:${categoryFilter}:${uiLocale}`,
        tags: [CACHE_TAGS.analytics],
        ttlMs: 60_000,
        fn: runNeonQuery,
      });
    },
    () =>
      buildEmptyAnalyticsReport(options.range, uiLocale, {
        from: options.from,
        to: options.to,
      })
  );
}

