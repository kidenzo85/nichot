import { z } from "zod";
import { checkNeonHealth } from "@/db";
import {
  getPlatformStats,
  getSyncSettings,
  getUserById,
  listRecentOrders,
  listSyncLogs,
  updateSyncSettings,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import { runScheduledSync, runWeeklyOpportunitiesSync } from "@/lib/sync-engine";

export const dynamic = "force-dynamic";

async function ensureAdmin() {
  const session = await getCurrentSession();
  if (!session) {
    return { error: apiError("UNAUTHORIZED", "Connexion administrateur requise.", 401) };
  }
  const user = await getUserById(session.userId, { bypassCache: true });
  if (!user || !isAdminRole(user.role)) {
    return { error: apiError("FORBIDDEN", "Accès réservé aux administrateurs.", 403) };
  }
  return { session, user };
}

export async function GET() {
  const guard = await ensureAdmin();
  if ("error" in guard && guard.error) return guard.error;

  const [settings, logs, dbHealth, stats, recentOrders] = await Promise.all([
    getSyncSettings(),
    listSyncLogs(25),
    checkNeonHealth(),
    getPlatformStats(),
    listRecentOrders(20),
  ]);

  return apiSuccess({
    settings,
    logs,
    database: dbHealth,
    stats: {
      countriesCount: stats.countriesCount,
      programsCount: stats.programsCount,
      opportunitiesCount: stats.opportunitiesCount,
      jobsCount: stats.jobsCount,
      blogPostsCount: stats.blogPostsCount,
      ordersCount: stats.ordersCount,
      totalRevenueEur: stats.totalRevenueEur,
      totalRevenueXaf: stats.totalRevenueXaf,
    },
    orders: recentOrders,
  });
}

const patchSyncSchema = z.object({
  intervalMinutes: z.number().int().min(1).max(1440).optional(),
  autoSyncEnabled: z.boolean().optional(),
  syncJobsEnabled: z.boolean().optional(),
  syncProgramsEnabled: z.boolean().optional(),
  syncBlogCacheEnabled: z.boolean().optional(),
  syncOpportunitiesEnabled: z.boolean().optional(),
  weeklyIntervalDays: z.number().int().min(1).max(30).optional(),
});

export async function PATCH(request: Request) {
  const guard = await ensureAdmin();
  if ("error" in guard && guard.error) return guard.error;

  try {
    const body = await request.json();
    const parsed = patchSyncSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Intervalle invalide (entre 1 et 1440 minutes).",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const updated = await updateSyncSettings(parsed.data);
    return apiSuccess(
      updated,
      `Fréquence mise à jour : synchronisation toutes les ${updated.intervalMinutes} minute(s).`
    );
  } catch {
    return apiError("INTERNAL_ERROR", "Erreur de mise à jour des réglages.", 500);
  }
}

export async function POST(request: Request) {
  const guard = await ensureAdmin();
  if ("error" in guard && guard.error) return guard.error;

  let scope: string | undefined;
  try {
    const body = (await request.json().catch(() => ({}))) as { scope?: string };
    scope = body?.scope;
  } catch {
    scope = undefined;
  }

  if (scope === "weekly") {
    const result = await runWeeklyOpportunitiesSync({
      triggerType: "manual",
      force: true,
    });
    return apiSuccess(result, "Mise à jour hebdomadaire des opportunités exécutée.");
  }

  const result = await runScheduledSync({
    triggerType: "manual",
    force: true,
    includeWeeklyOpportunities: scope === "all",
  });

  return apiSuccess(result, "Mise à jour manuelle exécutée.");
}
