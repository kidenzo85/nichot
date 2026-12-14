import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import { revalidateTag, unstable_cache } from "next/cache";
import { neon } from "@neondatabase/serverless";
import { getNeonDb, isNeonConfigured } from "./index";
import {
  backfillMissingNeonJobContactEmails,
  ensureNeonBootstrap,
} from "./neon-bootstrap";
import {
  blogPosts,
  countries,
  cvProfiles,
  immigrationPrograms,
  jobApplications,
  jobs,
  multinationalAlerts,
  opportunities,
  orders,
  procedureProgress,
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
import { resolveJobContactEmail } from "@/lib/job-email";
import {
  INITIAL_SUPER_ADMIN_EMAIL,
  isValidUserRole,
  type UserRole,
} from "@/lib/roles";
import type {
  BlogPostRecord,
  ContentLocale,
  CountryRecord,
  CvProfileRecord,
  ImmigrationProgramRecord,
  JobApplicationRecord,
  JobRecord,
  JobScope,
  MultinationalAlertRecord,
  OpportunityCategory,
  OpportunityRecord,
  OrderRecord,
  ProcedureProgressRecord,
  SyncLogRecord,
  SyncSettingsRecord,
  UserRecord,
} from "@/types/domain";

const CACHE_TAGS = {
  countries: "nichot-countries",
  programs: "nichot-programs",
  opportunities: "nichot-opportunities",
  jobs: "nichot-jobs",
  blog: "nichot-blog",
  multinationals: "nichot-multinationals",
  syncSettings: "nichot-sync-settings",
} as const;

async function withDataCache<T>(
  fn: () => Promise<T>,
  keyParts: string[],
  tags: string[],
  revalidate: number
): Promise<T> {
  if (process.env.VITEST || !isNeonConfigured()) {
    return fn();
  }
  try {
    const cached = unstable_cache(fn, keyParts, { tags, revalidate });
    return await cached();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("incrementalCache")) {
      return fn();
    }
    throw err;
  }
}

async function withSeedFallback<T>(label: string, fn: () => Promise<T>, fallback: () => T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    console.warn(`[Nichot DB] Fallback statique activé (${label}):`, err instanceof Error ? err.message : err);
    return fallback();
  }
}

function safeRevalidateTag(tag: string): void {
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
  visaOnly?: boolean;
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
        3600
      ),
    () => [...INITIAL_COUNTRIES].sort((a, b) => a.sortOrder - b.sortOrder)
  );
}

export async function getCountryBySlug(slug: string): Promise<CountryRecord | null> {
  const all = await listCountries();
  return all.find((c) => c.slug === slug) ?? null;
}

export async function listPrograms(countrySlug?: string): Promise<ImmigrationProgramRecord[]> {
  if (!isNeonConfigured()) {
    const all = readLocalSnapshot().programs;
    return countrySlug ? all.filter((p) => p.countrySlug === countrySlug) : all;
  }
  const all = await withSeedFallback(
    "listPrograms",
    () =>
      withDataCache(
        async () => {
          await ensureNeonBootstrap();
          const db = getNeonDb();
          const rows = await db.select().from(immigrationPrograms);
          return rows.map((r) => ({
            ...r,
            status: r.status as ImmigrationProgramRecord["status"],
            syncedAt: toIso(r.syncedAt),
            updatedAt: toIso(r.updatedAt),
          }));
        },
        ["programs-all"],
        [CACHE_TAGS.programs],
        3600
      ),
    () => INITIAL_PROGRAMS
  );
  return countrySlug ? all.filter((p) => p.countrySlug === countrySlug) : all;
}

export async function getProgramBySlug(slug: string): Promise<ImmigrationProgramRecord | null> {
  const all = await listPrograms();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function listJobs(
  filters: JobQueryFilters = {},
  options: { bypassCache?: boolean } = {}
): Promise<JobRecord[]> {
  let rows: JobRecord[];
  if (!isNeonConfigured()) {
    rows = readLocalSnapshot().jobs.filter((j) => j.isActive);
  } else {
    const fetchActiveJobs = async (): Promise<JobRecord[]> => {
      await ensureNeonBootstrap();
      const db = getNeonDb();
      const dbRows = await db
        .select()
        .from(jobs)
        .where(eq(jobs.isActive, true))
        .orderBy(desc(jobs.publishedAt));
      return dbRows.map((r) => ({
        ...r,
        jobScope: r.jobScope as JobScope,
        contactEmail: r.contactEmail ?? null,
        publishedAt: toIso(r.publishedAt),
        syncedAt: toIso(r.syncedAt),
      }));
    };
    rows = options.bypassCache
      ? await fetchActiveJobs()
      : await withSeedFallback(
          "listJobs",
          () => withDataCache(fetchActiveJobs, ["jobs-active"], [CACHE_TAGS.jobs], 900),
          () => INITIAL_JOBS.filter((j) => j.isActive)
        );
  }

  return rows.filter((job) => {
    if (filters.countrySlug && filters.countrySlug !== "all" && job.countrySlug !== filters.countrySlug) {
      return false;
    }
    if (filters.jobScope && filters.jobScope !== "all" && job.jobScope !== filters.jobScope) {
      return false;
    }
    if (filters.sector && filters.sector !== "all" && job.sector !== filters.sector) {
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
    const all = await listJobs();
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
          return {
            ...r,
            jobScope: r.jobScope as JobScope,
            contactEmail: r.contactEmail ?? null,
            publishedAt: toIso(r.publishedAt),
            syncedAt: toIso(r.syncedAt),
          };
        },
        ["job-detail", slugOrId],
        [CACHE_TAGS.jobs],
        900
      ),
    () => INITIAL_JOBS.find((j) => j.isActive && (j.slug === slugOrId || j.id === slugOrId)) ?? null
  );
}

export async function createOrUpdateJob(job: JobRecord): Promise<JobRecord> {
  const normalizedJob: JobRecord = {
    ...job,
    contactEmail:
      job.contactEmail?.trim() ||
      resolveJobContactEmail({
        company: job.company,
        applyUrl: job.applyUrl,
        countrySlug: job.countrySlug,
        description: job.description,
      }),
  };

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
        syncedAt: new Date(normalizedJob.syncedAt),
      },
    });
  safeRevalidateTag(CACHE_TAGS.jobs);
  return normalizedJob;
}

export interface JobSyncRef {
  id: string;
  slug: string;
  externalId: string | null;
  title: string;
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
      syncedAt: jobs.syncedAt,
    })
    .from(jobs)
    .where(eq(jobs.isActive, true));
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    externalId: r.externalId ?? null,
    title: r.title,
    syncedAt: toIso(r.syncedAt),
  }));
}

export async function upsertJobsBatch(jobsList: JobRecord[]): Promise<void> {
  if (jobsList.length === 0) return;

  const normalized = jobsList.map((job) => ({
    ...job,
    contactEmail:
      job.contactEmail?.trim() ||
      resolveJobContactEmail({
        company: job.company,
        applyUrl: job.applyUrl,
        countrySlug: job.countrySlug,
        description: job.description,
      }),
  }));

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
          syncedAt: sql`excluded.synced_at`,
        },
      });
  }
  safeRevalidateTag(CACHE_TAGS.jobs);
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
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return { total: 0, updated: 0 };

  const sqlClient = neon(url);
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
  return ids.length;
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
        () => withDataCache(fetchPosts, ["blog-posts-published"], [CACHE_TAGS.blog], 3600),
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
        3600
      ),
    () => INITIAL_BLOG_POSTS.find((p) => p.slug === slug) ?? null
  );
}

export async function getBlogPostTranslations(
  translationGroup: string
): Promise<Partial<Record<ContentLocale, BlogPostRecord>>> {
  const posts = await listBlogPosts(false);
  const pair: Partial<Record<ContentLocale, BlogPostRecord>> = {};
  for (const post of posts) {
    if (post.translationGroup === translationGroup) {
      pair[post.locale] = post;
    }
  }
  return pair;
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
  const grantAllAccess = role === "admin" || role === "super_admin";
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.users.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    snap.users[idx] = {
      ...snap.users[idx],
      role,
      ...(grantAllAccess ? { hasAllAccessPass: true } : {}),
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
      ...(grantAllAccess ? { hasAllAccessPass: true } : {}),
      updatedAt: new Date(nowIso),
    })
    .where(eq(users.id, userId));
  return getUserById(userId);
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

export async function getUserById(userId: string): Promise<UserRecord | null> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot().users.find((u) => u.id === userId) ?? null;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db.select().from(users).where(eq(users.id, userId));
  const row = rows[0];
  if (!row) return null;
  return mapNeonUserRow(row);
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
  return getUserById(userId);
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
  return getUserById(userId);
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
  return getUserById(userId);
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
  return getUserById(userId);
}

export async function saveCvProfile(profile: CvProfileRecord): Promise<CvProfileRecord> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.cvProfiles.findIndex((c) => c.id === profile.id);
    if (idx >= 0) {
      snap.cvProfiles[idx] = profile;
    } else {
      snap.cvProfiles.unshift(profile);
    }
    writeLocalSnapshot(snap);
    return profile;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .insert(cvProfiles)
    .values({
      ...profile,
      createdAt: new Date(profile.createdAt),
      updatedAt: new Date(profile.updatedAt),
    })
    .onConflictDoUpdate({
      target: cvProfiles.id,
      set: {
        title: profile.title,
        standardCountry: profile.standardCountry,
        targetJobId: profile.targetJobId,
        targetJobTitle: profile.targetJobTitle,
        atsScore: profile.atsScore,
        fullName: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        location: profile.location,
        headline: profile.headline,
        summary: profile.summary,
        experiences: profile.experiences,
        education: profile.education,
        skills: profile.skills,
        languages: profile.languages,
        coverLetter: profile.coverLetter,
        isPaidExport: profile.isPaidExport,
        updatedAt: new Date(profile.updatedAt),
      },
    });
  return profile;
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
  return rows.map((r) => ({
    ...r,
    standardCountry: r.standardCountry as CvProfileRecord["standardCountry"],
    createdAt: toIso(r.createdAt),
    updatedAt: toIso(r.updatedAt),
  }));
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

  return rows.map((r) => ({
    ...r,
    productType: r.productType as OrderRecord["productType"],
    currency: r.currency as OrderRecord["currency"],
    paymentMethod: r.paymentMethod as OrderRecord["paymentMethod"],
    status: r.status as OrderRecord["status"],
    createdAt: toIso(r.createdAt),
  }));
}

export async function createOrder(order: OrderRecord): Promise<OrderRecord> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    snap.orders.unshift(order);
    writeLocalSnapshot(snap);
    return order;
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db.insert(orders).values({
    ...order,
    createdAt: new Date(order.createdAt),
  });
  return order;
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
        intervalMinutes: 15,
        autoSyncEnabled: true,
        syncJobsEnabled: true,
        syncProgramsEnabled: true,
        syncBlogCacheEnabled: true,
        syncOpportunitiesEnabled: true,
        weeklyIntervalDays: 7,
        lastWeeklySyncAt: nowIso,
        nextWeeklySyncAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
        lastSyncAt: nowIso,
        nextSyncAt: new Date(Date.now() + 15 * 60_000).toISOString(),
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
        () => withDataCache(fetchSettings, ["sync-settings"], [CACHE_TAGS.syncSettings], 300),
        () => {
          const nowIso = new Date().toISOString();
          return {
            id: "default",
            intervalMinutes: 15,
            autoSyncEnabled: true,
            syncJobsEnabled: true,
            syncProgramsEnabled: true,
            syncBlogCacheEnabled: true,
            syncOpportunitiesEnabled: true,
            weeklyIntervalDays: 7,
            lastWeeklySyncAt: nowIso,
            nextWeeklySyncAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
            lastSyncAt: nowIso,
            nextSyncAt: new Date(Date.now() + 15 * 60_000).toISOString(),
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
          3600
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
              3600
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
  slug: string
): Promise<OpportunityRecord | null> {
  const all = await listOpportunities();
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
  return ids.length;
}
