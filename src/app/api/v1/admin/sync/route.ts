import { z } from "zod";
import { checkNeonHealth } from "@/db";
import {
  getSyncSettings,
  getUserById,
  listBlogPosts,
  listCountries,
  listJobs,
  listOpportunities,
  listOrders,
  listPrograms,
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
  const user = await getUserById(session.userId);
  if (!user || !isAdminRole(user.role)) {
    return { error: apiError("FORBIDDEN", "Accès réservé aux administrateurs.", 403) };
  }
  return { session, user };
}

export async function GET() {
  const guard = await ensureAdmin();
  if ("error" in guard && guard.error) return guard.error;

  const [settings, logs, dbHealth, countries, programs, opportunities, jobs, posts, orders] =
    await Promise.all([
      getSyncSettings(),
      listSyncLogs(25),
      checkNeonHealth(),
      listCountries(),
      listPrograms(),
      listOpportunities(),
      listJobs(),
      listBlogPosts(true),
      listOrders(),
    ]);

  const totalRevenueEur = orders
    .filter((o) => o.status === "paid")
    .reduce((sum, o) => sum + o.amountEur, 0);
  const totalRevenueXaf = orders
    .filter((o) => o.status === "paid")
    .reduce((sum, o) => sum + o.amountXaf, 0);

  return apiSuccess({
    settings,
    logs,
    database: dbHealth,
    stats: {
      countriesCount: countries.length,
      programsCount: programs.length,
      opportunitiesCount: opportunities.length,
      jobsCount: jobs.length,
      blogPostsCount: posts.length,
      ordersCount: orders.length,
      totalRevenueEur,
      totalRevenueXaf,
    },
    orders: orders.slice(0, 20),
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
