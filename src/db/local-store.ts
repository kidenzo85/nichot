import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import type {
  AnalyticsEventRecord,
  BlogPostRecord,
  CountryRecord,
  CvProfileRecord,
  ImmigrationProgramRecord,
  JobApplicationRecord,
  JobRecord,
  MultinationalAlertRecord,
  OpportunityRecord,
  OrderRecord,
  PlatformPricingConfig,
  ProcedureProgressRecord,
  SupportSettingsRecord,
  SyncLogRecord,
  SyncSettingsRecord,
  UserRecord,
} from "@/types/domain";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "./seed-countries";
import { INITIAL_JOBS } from "./seed-jobs";
import { INITIAL_BLOG_POSTS } from "./seed-blog";
import { INITIAL_MULTINATIONAL_ALERTS } from "./seed-multinationals";
import { INITIAL_OPPORTUNITIES } from "./seed-opportunities";
import { resolveJobContactEmail } from "@/lib/job-email";
import {
  cloneDefaultPlatformPricing,
  normalizePricingConfig,
} from "@/lib/pricing-defaults";
import {
  cloneDefaultSupportSettings,
  normalizeSupportSettings,
} from "@/lib/support-config";

export interface LocalDbSnapshot {
  countries: CountryRecord[];
  programs: ImmigrationProgramRecord[];
  opportunities: OpportunityRecord[];
  jobs: JobRecord[];
  multinationalAlerts: MultinationalAlertRecord[];
  blogPosts: BlogPostRecord[];
  users: UserRecord[];
  cvProfiles: CvProfileRecord[];
  procedureProgress: ProcedureProgressRecord[];
  orders: OrderRecord[];
  jobApplications: JobApplicationRecord[];
  analyticsEvents?: AnalyticsEventRecord[];
  syncSettings: SyncSettingsRecord;
  syncLogs: SyncLogRecord[];
  pricingSettings?: PlatformPricingConfig;
  supportSettings?: SupportSettingsRecord;
}

function getLocalDbPath(): string {
  return path.join(process.cwd(), ".nichot-local-db.json");
}

function buildInitialUsers(): UserRecord[] {
  const now = new Date().toISOString();
  const adminEmail = process.env.ADMIN_EMAIL || "admin@nichot.com";
  const adminPass = process.env.ADMIN_PASSWORD || "ChangeMe2026!";

  return [
    {
      id: "user-admin-1",
      email: adminEmail.toLowerCase(),
      passwordHash: bcrypt.hashSync(adminPass, 10),
      fullName: "Administrateur Nichot",
      role: "admin",
      originCountry: "cameroun",
      targetCountry: "canada",
      profession: "Gestionnaire Plateforme",
      experienceYears: 6,
      languages: ["Français", "Anglais"],
      cvCredits: 0,
      hasAllAccessPass: false,
      unlockedProgramSlugs: INITIAL_PROGRAMS.map((p) => p.slug),
      emailVerified: true,
      emailVerifiedAt: now,
      verificationTokenHash: null,
      verificationTokenExpiresAt: null,
      verificationSentAt: null,
      verificationAttempts: 0,
      verificationResendCount: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "user-demo-1",
      email: "candidat@nichot.com",
      passwordHash: bcrypt.hashSync("NichotDemo2026!", 10),
      fullName: "Samuel Ndongo",
      role: "user",
      originCountry: "cameroun",
      targetCountry: "canada",
      profession: "Développeur Full-Stack & Logistique",
      experienceYears: 4,
      languages: ["Français", "Anglais"],
      cvCredits: 0,
      hasAllAccessPass: false,
      unlockedProgramSlugs: ["canada-entree-express"],
      emailVerified: true,
      emailVerifiedAt: now,
      verificationTokenHash: null,
      verificationTokenExpiresAt: null,
      verificationSentAt: null,
      verificationAttempts: 0,
      verificationResendCount: 0,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialSnapshot(): LocalDbSnapshot {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const nextIso = new Date(now + 720 * 60_000).toISOString();
  const nextWeeklyIso = new Date(now + 7 * 86_400_000).toISOString();

  return {
    countries: structuredClone(INITIAL_COUNTRIES),
    programs: structuredClone(INITIAL_PROGRAMS),
    opportunities: structuredClone(INITIAL_OPPORTUNITIES),
    jobs: structuredClone(INITIAL_JOBS),
    multinationalAlerts: structuredClone(INITIAL_MULTINATIONAL_ALERTS),
    blogPosts: structuredClone(INITIAL_BLOG_POSTS),
    users: buildInitialUsers(),
    cvProfiles: [],
    procedureProgress: [
      {
        id: "prog-demo-1",
        userId: "user-demo-1",
        programSlug: "canada-entree-express",
        completedSteps: [1],
        notes: "TEF Canada réservé pour le mois prochain.",
        updatedAt: nowIso,
      },
    ],
    orders: [
      {
        id: "ord-demo-1",
        userId: "user-demo-1",
        email: "candidat@nichot.com",
        productType: "program_pack",
        productRef: "canada-entree-express",
        amountEur: 25,
        amountXaf: 14900,
        currency: "XAF",
        paymentMethod: "mobile_money",
        status: "paid",
        referenceCode: "NCH-2026-8841",
        createdAt: nowIso,
      },
    ],
    jobApplications: [],
    analyticsEvents: [],
    syncSettings: {
      id: "default",
      intervalMinutes: 720,
      autoSyncEnabled: true,
      syncJobsEnabled: true,
      syncProgramsEnabled: true,
      syncBlogCacheEnabled: true,
      syncOpportunitiesEnabled: true,
      weeklyIntervalDays: 7,
      lastWeeklySyncAt: nowIso,
      nextWeeklySyncAt: nextWeeklyIso,
      lastSyncAt: nowIso,
      nextSyncAt: nextIso,
      lastStatus: "success",
      updatedAt: nowIso,
    },
    pricingSettings: cloneDefaultPlatformPricing(),
    supportSettings: cloneDefaultSupportSettings(),
    syncLogs: [
      {
        id: "sync-init-1",
        triggerType: "startup",
        status: "success",
        itemsAdded: INITIAL_JOBS.length,
        itemsUpdated:
          INITIAL_COUNTRIES.length +
          INITIAL_PROGRAMS.length +
          INITIAL_OPPORTUNITIES.length,
        durationMs: 145,
        summary: "Initialisation complète des pays, programmes, opportunités, offres et articles SEO/AIO.",
        details: {
          countries: INITIAL_COUNTRIES.length,
          programs: INITIAL_PROGRAMS.length,
          opportunities: INITIAL_OPPORTUNITIES.length,
          jobs: INITIAL_JOBS.length,
          multinationals: INITIAL_MULTINATIONAL_ALERTS.length,
          blogPosts: INITIAL_BLOG_POSTS.length,
        },
        createdAt: nowIso,
      },
    ],
  };
}

function mergeMissingBySlug<T extends { slug: string }>(
  existing: T[] | undefined,
  seeds: T[]
): { merged: T[]; changed: boolean } {
  const list = Array.isArray(existing) ? [...existing] : [];
  const existingSlugs = new Set(list.map((item) => item.slug));
  let changed = !Array.isArray(existing);

  for (const seed of seeds) {
    if (!existingSlugs.has(seed.slug)) {
      list.push(structuredClone(seed));
      existingSlugs.add(seed.slug);
      changed = true;
    }
  }
  return { merged: list, changed };
}

let inMemoryFallback: LocalDbSnapshot | null = null;

export function readLocalSnapshot(): LocalDbSnapshot {
  if (process.env.VITEST) {
    if (!inMemoryFallback) {
      inMemoryFallback = createInitialSnapshot();
    }
    return inMemoryFallback;
  }

  const filePath = getLocalDbPath();
  if (!fs.existsSync(filePath)) {
    const initial = createInitialSnapshot();
    fs.writeFileSync(filePath, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }

  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw) as LocalDbSnapshot;

    const cMerge = mergeMissingBySlug(parsed.countries, INITIAL_COUNTRIES);
    const seedCountryBySlug = new Map(INITIAL_COUNTRIES.map((c) => [c.slug, c]));
    let countryCodesUpdated = false;
    cMerge.merged = cMerge.merged.map((c) => {
      const seed = seedCountryBySlug.get(c.slug);
      if (seed && c.cvStandardCode !== seed.cvStandardCode) {
        countryCodesUpdated = true;
        return { ...c, cvStandardCode: seed.cvStandardCode };
      }
      return c;
    });
    const pMerge = mergeMissingBySlug(parsed.programs, INITIAL_PROGRAMS);
    const oMerge = mergeMissingBySlug(parsed.opportunities, INITIAL_OPPORTUNITIES);
    const jMerge = mergeMissingBySlug(parsed.jobs, INITIAL_JOBS);
    const seedJobBySlug = new Map(INITIAL_JOBS.map((j) => [j.slug, j]));
    let jobsEmailsMigrated = false;
    jMerge.merged = jMerge.merged.map((job) => {
      if (job.contactEmail && job.contactEmail.trim()) {
        return job;
      }
      jobsEmailsMigrated = true;
      const seeded = seedJobBySlug.get(job.slug);
      return {
        ...job,
        contactEmail:
          seeded?.contactEmail ||
          resolveJobContactEmail({
            company: job.company,
            applyUrl: job.applyUrl,
            countrySlug: job.countrySlug,
            description: job.description,
          }),
      };
    });
    const mMerge = mergeMissingBySlug(parsed.multinationalAlerts, INITIAL_MULTINATIONAL_ALERTS);
    const jobAppsMigrated = !Array.isArray(parsed.jobApplications);
    const analyticsEventsMigrated = !Array.isArray(parsed.analyticsEvents);

    const seedBySlug = new Map(INITIAL_BLOG_POSTS.map((seed) => [seed.slug, seed]));
    let bChanged = !Array.isArray(parsed.blogPosts);
    const currentBlogs = Array.isArray(parsed.blogPosts) ? [...parsed.blogPosts] : [];
    const seenSlugs = new Set<string>();

    const mergedBlogs = currentBlogs.map((existing) => {
      seenSlugs.add(existing.slug);
      const seeded = seedBySlug.get(existing.slug);
      if (seeded && !/^blog-\d{10,}$/.test(existing.id)) {
        bChanged = true;
        return structuredClone(seeded);
      }
      const needsBackfill =
        existing.locale !== "fr" && existing.locale !== "en" ||
        !existing.translationGroup ||
        !Array.isArray(existing.secondaryKeywords);
      if (needsBackfill) {
        bChanged = true;
        return {
          ...existing,
          locale: existing.locale === "en" ? ("en" as const) : ("fr" as const),
          translationGroup: existing.translationGroup || existing.slug,
          secondaryKeywords: Array.isArray(existing.secondaryKeywords)
            ? existing.secondaryKeywords
            : [],
        };
      }
      return existing;
    });

    for (const seed of INITIAL_BLOG_POSTS) {
      if (!seenSlugs.has(seed.slug)) {
        mergedBlogs.push(structuredClone(seed));
        bChanged = true;
      }
    }

    let usersMigrated = false;
    const migratedUsers = Array.isArray(parsed.users)
      ? parsed.users.map((u) => {
          const hasVerifiedFlag = typeof u.emailVerified === "boolean";
          const hasOtpCounters =
            typeof u.verificationAttempts === "number" &&
            typeof u.verificationResendCount === "number";
          if (hasVerifiedFlag && hasOtpCounters) {
            return u;
          }
          usersMigrated = true;
          return {
            ...u,
            emailVerified: hasVerifiedFlag ? u.emailVerified : true,
            emailVerifiedAt: hasVerifiedFlag
              ? (u.emailVerifiedAt ?? null)
              : (u.createdAt ?? new Date().toISOString()),
            verificationTokenHash: hasVerifiedFlag ? (u.verificationTokenHash ?? null) : null,
            verificationTokenExpiresAt: hasVerifiedFlag
              ? (u.verificationTokenExpiresAt ?? null)
              : null,
            verificationSentAt: hasVerifiedFlag ? (u.verificationSentAt ?? null) : null,
            verificationAttempts:
              typeof u.verificationAttempts === "number" ? u.verificationAttempts : 0,
            verificationResendCount:
              typeof u.verificationResendCount === "number" ? u.verificationResendCount : 0,
          };
        })
      : buildInitialUsers();

    if (!Array.isArray(parsed.users)) {
      usersMigrated = true;
    }

    const weeklySettingsMigrated =
      typeof parsed.syncSettings?.syncOpportunitiesEnabled !== "boolean" ||
      typeof parsed.syncSettings?.weeklyIntervalDays !== "number" ||
      !parsed.syncSettings?.lastWeeklySyncAt ||
      !parsed.syncSettings?.nextWeeklySyncAt;

    const pricingSettingsMigrated = !parsed.pricingSettings;
    const supportSettingsMigrated = !parsed.supportSettings;
    let oppPricingMigrated = false;
    oMerge.merged = oMerge.merged.map((opp) => {
      if (
        typeof opp.isPaidGuide === "boolean" &&
        typeof opp.guidePriceEur === "number" &&
        typeof opp.guidePriceXaf === "number"
      ) {
        return opp;
      }
      oppPricingMigrated = true;
      return {
        ...opp,
        isPaidGuide: opp.isPaidGuide ?? true,
        guidePriceEur: opp.guidePriceEur ?? 15,
        guidePriceXaf: opp.guidePriceXaf ?? 9900,
      };
    });

    if (
      cMerge.changed ||
      countryCodesUpdated ||
      pMerge.changed ||
      oMerge.changed ||
      oppPricingMigrated ||
      jMerge.changed ||
      jobsEmailsMigrated ||
      mMerge.changed ||
      bChanged ||
      usersMigrated ||
      jobAppsMigrated ||
      analyticsEventsMigrated ||
      weeklySettingsMigrated ||
      pricingSettingsMigrated ||
      supportSettingsMigrated
    ) {
      parsed.countries = cMerge.merged;
      parsed.programs = pMerge.merged;
      parsed.opportunities = oMerge.merged;
      parsed.jobs = jMerge.merged;
      parsed.multinationalAlerts = mMerge.merged;
      parsed.blogPosts = mergedBlogs;
      parsed.users = migratedUsers;
      if (!Array.isArray(parsed.jobApplications)) {
        parsed.jobApplications = [];
      }
      if (!Array.isArray(parsed.analyticsEvents)) {
        parsed.analyticsEvents = [];
      }
      if (!parsed.pricingSettings) {
        parsed.pricingSettings = cloneDefaultPlatformPricing();
      } else {
        parsed.pricingSettings = normalizePricingConfig(parsed.pricingSettings);
      }
      if (!parsed.supportSettings) {
        parsed.supportSettings = cloneDefaultSupportSettings();
      } else {
        parsed.supportSettings = normalizeSupportSettings(parsed.supportSettings);
      }
      if (parsed.syncSettings && weeklySettingsMigrated) {
        const nowIso = new Date().toISOString();
        parsed.syncSettings = {
          ...parsed.syncSettings,
          syncOpportunitiesEnabled: parsed.syncSettings.syncOpportunitiesEnabled ?? true,
          weeklyIntervalDays: parsed.syncSettings.weeklyIntervalDays ?? 7,
          lastWeeklySyncAt: parsed.syncSettings.lastWeeklySyncAt ?? nowIso,
          nextWeeklySyncAt:
            parsed.syncSettings.nextWeeklySyncAt ??
            new Date(Date.now() + 7 * 86_400_000).toISOString(),
        };
      }
      fs.writeFileSync(filePath, JSON.stringify(parsed, null, 2), "utf-8");
    }

    return parsed;
  } catch {
    const initial = createInitialSnapshot();
    fs.writeFileSync(filePath, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }
}

export function writeLocalSnapshot(snapshot: LocalDbSnapshot): void {
  if (process.env.VITEST) {
    inMemoryFallback = snapshot;
    return;
  }
  const filePath = getLocalDbPath();
  fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2), "utf-8");
}

export function resetMemorySnapshotForTests(): void {
  inMemoryFallback = createInitialSnapshot();
}
