import { getUserById } from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import { runScheduledSync, runWeeklyOpportunitiesSync } from "@/lib/sync-engine";

export const dynamic = "force-dynamic";

async function isAuthorizedCronOrAdmin(request: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  const headerSecret = request.headers.get("x-cron-secret");
  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get("secret");

  if (cronSecret) {
    if (
      authHeader === `Bearer ${cronSecret}` ||
      headerSecret === cronSecret ||
      querySecret === cronSecret
    ) {
      return true;
    }
  } else if (process.env.NODE_ENV !== "production") {
    // En local sans CRON_SECRET, autoriser les tests cron + vérifier session admin sinon
    return true;
  }

  const session = await getCurrentSession();
  if (!session) return false;
  const user = await getUserById(session.userId);
  return isAdminRole(user?.role);
}

export async function GET(request: Request) {
  if (!(await isAuthorizedCronOrAdmin(request))) {
    return apiError("UNAUTHORIZED", "Jeton Cron ou session Admin requis.", 401);
  }

  const { searchParams } = new URL(request.url);
  const force = searchParams.get("force") === "true";
  const scope = searchParams.get("scope");

  if (scope === "weekly") {
    const result = await runWeeklyOpportunitiesSync({
      triggerType: "cron",
      force,
    });
    return apiSuccess(result);
  }

  const result = await runScheduledSync({
    triggerType: "cron",
    force,
    includeWeeklyOpportunities: scope === "all",
  });

  return apiSuccess(result);
}

export async function POST(request: Request) {
  return GET(request);
}
