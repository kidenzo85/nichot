import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import type {
  BlogPostRecord,
  CountryRecord,
  CvProfileRecord,
  ImmigrationProgramRecord,
  JobRecord,
  OrderRecord,
  ProcedureProgressRecord,
  SyncLogRecord,
  SyncSettingsRecord,
  UserRecord,
} from "@/types/domain";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "./seed-countries";
import { INITIAL_JOBS } from "./seed-jobs";
import { INITIAL_BLOG_POSTS } from "./seed-blog";

export interface LocalDbSnapshot {
  countries: CountryRecord[];
  programs: ImmigrationProgramRecord[];
  jobs: JobRecord[];
  blogPosts: BlogPostRecord[];
  users: UserRecord[];
  cvProfiles: CvProfileRecord[];
  procedureProgress: ProcedureProgressRecord[];
  orders: OrderRecord[];
  syncSettings: SyncSettingsRecord;
  syncLogs: SyncLogRecord[];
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
      cvCredits: 99,
      hasAllAccessPass: true,
      unlockedProgramSlugs: INITIAL_PROGRAMS.map((p) => p.slug),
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
      cvCredits: 2,
      hasAllAccessPass: false,
      unlockedProgramSlugs: ["canada-entree-express"],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialSnapshot(): LocalDbSnapshot {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const nextIso = new Date(now + 15 * 60_000).toISOString();

  return {
    countries: structuredClone(INITIAL_COUNTRIES),
    programs: structuredClone(INITIAL_PROGRAMS),
    jobs: structuredClone(INITIAL_JOBS),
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
    syncSettings: {
      id: "default",
      intervalMinutes: 15,
      autoSyncEnabled: true,
      syncJobsEnabled: true,
      syncProgramsEnabled: true,
      syncBlogCacheEnabled: true,
      lastSyncAt: nowIso,
      nextSyncAt: nextIso,
      lastStatus: "success",
      updatedAt: nowIso,
    },
    syncLogs: [
      {
        id: "sync-init-1",
        triggerType: "startup",
        status: "success",
        itemsAdded: INITIAL_JOBS.length,
        itemsUpdated: INITIAL_COUNTRIES.length + INITIAL_PROGRAMS.length,
        durationMs: 145,
        summary: "Initialisation complète des pays, programmes, offres et articles SEO/AIO.",
        details: {
          countries: INITIAL_COUNTRIES.length,
          programs: INITIAL_PROGRAMS.length,
          jobs: INITIAL_JOBS.length,
          blogPosts: INITIAL_BLOG_POSTS.length,
        },
        createdAt: nowIso,
      },
    ],
  };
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
