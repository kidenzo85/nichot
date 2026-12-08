import { desc, eq, inArray, sql } from "drizzle-orm";
import { getNeonDb, isNeonConfigured } from "./index";
import { ensureNeonBootstrap } from "./neon-bootstrap";
import {
  blogPosts,
  countries,
  cvProfiles,
  immigrationPrograms,
  jobs,
  multinationalAlerts,
  orders,
  procedureProgress,
  syncLogs,
  syncSettings,
  users,
} from "./schema";
import { readLocalSnapshot, writeLocalSnapshot } from "./local-store";
import type {
  BlogPostRecord,
  ContentLocale,
  CountryRecord,
  CvProfileRecord,
  ImmigrationProgramRecord,
  JobRecord,
  JobScope,
  MultinationalAlertRecord,
  OrderRecord,
  ProcedureProgressRecord,
  SyncLogRecord,
  SyncSettingsRecord,
  UserRecord,
} from "@/types/domain";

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
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = countrySlug
    ? await db
        .select()
        .from(immigrationPrograms)
        .where(eq(immigrationPrograms.countrySlug, countrySlug))
    : await db.select().from(immigrationPrograms);

  return rows.map((r) => ({
    ...r,
    status: r.status as ImmigrationProgramRecord["status"],
    syncedAt: toIso(r.syncedAt),
    updatedAt: toIso(r.updatedAt),
  }));
}

export async function getProgramBySlug(slug: string): Promise<ImmigrationProgramRecord | null> {
  const all = await listPrograms();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function listJobs(filters: JobQueryFilters = {}): Promise<JobRecord[]> {
  let rows: JobRecord[];
  if (!isNeonConfigured()) {
    rows = readLocalSnapshot().jobs.filter((j) => j.isActive);
  } else {
    await ensureNeonBootstrap();
    const db = getNeonDb();
    const dbRows = await db
      .select()
      .from(jobs)
      .where(eq(jobs.isActive, true))
      .orderBy(desc(jobs.publishedAt));
    rows = dbRows.map((r) => ({
      ...r,
      jobScope: r.jobScope as JobScope,
      publishedAt: toIso(r.publishedAt),
      syncedAt: toIso(r.syncedAt),
    }));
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
  const all = await listJobs();
  return all.find((j) => j.slug === slugOrId || j.id === slugOrId) ?? null;
}

export async function createOrUpdateJob(job: JobRecord): Promise<JobRecord> {
  if (!isNeonConfigured()) {
    const snap = readLocalSnapshot();
    const idx = snap.jobs.findIndex(
      (j) =>
        j.id === job.id ||
        j.slug === job.slug ||
        Boolean(job.externalId && j.externalId === job.externalId)
    );
    if (idx >= 0) {
      snap.jobs[idx] = job;
    } else {
      snap.jobs.unshift(job);
    }
    writeLocalSnapshot(snap);
    return job;
  }

  await ensureNeonBootstrap();
  const db = getNeonDb();
  await db
    .insert(jobs)
    .values({
      ...job,
      publishedAt: new Date(job.publishedAt),
      syncedAt: new Date(job.syncedAt),
    })
    .onConflictDoUpdate({
      target: jobs.slug,
      set: {
        title: job.title,
        company: job.company,
        countrySlug: job.countrySlug,
        city: job.city,
        jobScope: job.jobScope,
        visaSponsorship: job.visaSponsorship,
        remoteAllowed: job.remoteAllowed,
        sector: job.sector,
        contractType: job.contractType,
        salaryLabel: job.salaryLabel,
        experienceLevel: job.experienceLevel,
        languages: job.languages,
        description: job.description,
        requirements: job.requirements,
        keywords: job.keywords,
        applyUrl: job.applyUrl,
        sourceName: job.sourceName,
        isFeatured: job.isFeatured,
        isActive: job.isActive,
        syncedAt: new Date(job.syncedAt),
      },
    });
  return job;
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
    }));
    return posts.filter(
      (p) => (includeDrafts || p.isPublished) && (!locale || p.locale === locale)
    );
  }
  await ensureNeonBootstrap();
  const db = getNeonDb();
  const rows = await db.select().from(blogPosts).orderBy(desc(blogPosts.publishedAt));
  const mapped: BlogPostRecord[] = rows.map((r) => ({
    ...r,
    locale: (r.locale === "en" ? "en" : "fr") as ContentLocale,
    translationGroup: r.translationGroup || r.slug,
    secondaryKeywords: Array.isArray(r.secondaryKeywords) ? r.secondaryKeywords : [],
    publishedAt: toIso(r.publishedAt),
    updatedAt: toIso(r.updatedAt),
  }));
  return mapped.filter(
    (p) => (includeDrafts || p.isPublished) && (!locale || p.locale === locale)
  );
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPostRecord | null> {
  const posts = await listBlogPosts(true);
  return posts.find((p) => p.slug === slug) ?? null;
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
        isPublished: post.isPublished,
        updatedAt: new Date(post.updatedAt),
      },
    });
  return post;
}

function toNullableIso(d: Date | string | null | undefined): string | null {
  if (!d) return null;
  return d instanceof Date ? d.toISOString() : d;
}

function mapNeonUserRow(row: typeof users.$inferSelect): UserRecord {
  return {
    ...row,
    role: row.role as "user" | "admin",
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

export async function getSyncSettings(): Promise<SyncSettingsRecord> {
  if (!isNeonConfigured()) {
    return readLocalSnapshot().syncSettings;
  }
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
      lastSyncAt: nowIso,
      nextSyncAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      lastStatus: "success",
      updatedAt: nowIso,
    };
  }
  return {
    ...row,
    lastSyncAt: toIso(row.lastSyncAt),
    nextSyncAt: toIso(row.nextSyncAt),
    lastStatus: row.lastStatus as SyncSettingsRecord["lastStatus"],
    updatedAt: toIso(row.updatedAt),
  };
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
      | "lastSyncAt"
      | "nextSyncAt"
      | "lastStatus"
    >
  >
): Promise<SyncSettingsRecord> {
  const current = await getSyncSettings();
  const nowIso = new Date().toISOString();
  const intervalMinutes = Math.max(1, Math.min(1440, patch.intervalMinutes ?? current.intervalMinutes));
  const lastSyncAt = patch.lastSyncAt ?? current.lastSyncAt;
  const nextSyncAt =
    patch.nextSyncAt ??
    new Date(new Date(lastSyncAt).getTime() + intervalMinutes * 60_000).toISOString();

  const updated: SyncSettingsRecord = {
    ...current,
    ...patch,
    intervalMinutes,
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
      lastSyncAt: new Date(updated.lastSyncAt),
      nextSyncAt: new Date(updated.nextSyncAt),
      lastStatus: updated.lastStatus,
      updatedAt: new Date(nowIso),
    })
    .where(eq(syncSettings.id, "default"));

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
  const cCount = (await db.select().from(countries)).length;
  const pCount = (await db.select().from(immigrationPrograms)).length;
  return cCount + pCount;
}

export async function listMultinationalAlerts(
  countrySlug?: string
): Promise<MultinationalAlertRecord[]> {
  let rows: MultinationalAlertRecord[];
  if (!isNeonConfigured()) {
    rows = readLocalSnapshot().multinationalAlerts;
  } else {
    await ensureNeonBootstrap();
    const db = getNeonDb();
    const dbRows = await db
      .select()
      .from(multinationalAlerts)
      .orderBy(desc(multinationalAlerts.publishedAt));
    rows = dbRows.map((r) => ({
      ...r,
      status: r.status as MultinationalAlertRecord["status"],
      publishedAt: toIso(r.publishedAt),
      updatedAt: toIso(r.updatedAt),
    }));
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
  return alert;
}
