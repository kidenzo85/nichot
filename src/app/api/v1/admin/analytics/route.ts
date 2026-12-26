import {
  getAnalyticsDashboardData,
  getUserById,
  pruneOldAnalyticsEvents,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  buildAnalyticsCsv,
  isValidAnalyticsCategory,
  isValidAnalyticsRange,
} from "@/lib/analytics";
import { getCurrentSession, isAdminRole, isSuperAdminRole } from "@/lib/auth";
import { fetchVercelWebAnalytics } from "@/lib/vercel-analytics-api";
import type { AdminAnalyticsPayload, AnalyticsRange, ContentLocale } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function ensureAdmin() {
  const session = await getCurrentSession();
  if (!session) {
    return {
      error: apiError("UNAUTHORIZED", "Connexion administrateur requise.", 401),
    };
  }
  const user = await getUserById(session.userId, { bypassCache: true });
  if (!user || !isAdminRole(user.role)) {
    return {
      error: apiError("FORBIDDEN", "Accès réservé aux administrateurs.", 403),
    };
  }
  return { session, user };
}

export async function GET(request: Request) {
  const guard = await ensureAdmin();
  if ("error" in guard && guard.error) return guard.error;

  try {
    const { searchParams } = new URL(request.url);
    const rawRange = searchParams.get("range");
    const range: AnalyticsRange = isValidAnalyticsRange(rawRange) ? rawRange : "7d";
    const rawFrom = searchParams.get("from")?.trim() || null;
    const rawTo = searchParams.get("to")?.trim() || null;

    const rawLocale = searchParams.get("locale");
    const localeFilter: "all" | "fr" | "en" =
      rawLocale === "fr" || rawLocale === "en" ? rawLocale : "all";

    const rawCategory = searchParams.get("category");
    const categoryFilter = isValidAnalyticsCategory(rawCategory) ? rawCategory : "all";

    const rawUiLocale = searchParams.get("uiLocale");
    const uiLocale: ContentLocale = rawUiLocale === "en" ? "en" : "fr";

    const bypassCache = searchParams.get("refresh") === "1";
    const format = searchParams.get("format") === "csv" ? "csv" : "json";

    const [firstParty, vercel] = await Promise.all([
      getAnalyticsDashboardData({
        range,
        from: rawFrom,
        to: rawTo,
        localeFilter,
        categoryFilter,
        uiLocale,
        bypassCache,
      }),
      fetchVercelWebAnalytics({
        range,
        from: rawFrom,
        to: rawTo,
        uiLocale,
        bypassCache,
      }),
    ]);

    const payload: AdminAnalyticsPayload = {
      generatedAt: new Date().toISOString(),
      range,
      customFrom: firstParty.customFrom ?? rawFrom,
      customTo: firstParty.customTo ?? rawTo,
      localeFilter,
      categoryFilter,
      firstParty,
      vercel,
    };

    if (format === "csv") {
      const csv = buildAnalyticsCsv(payload, uiLocale);
      const fileSlug =
        range === "custom" && payload.customFrom && payload.customTo
          ? `${payload.customFrom}-to-${payload.customTo}`
          : range;
      return new Response(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="nichot-analytics-${fileSlug}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return apiSuccess(payload);
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Impossible de charger les statistiques analytiques.",
      500
    );
  }
}

export async function DELETE(request: Request) {
  const guard = await ensureAdmin();
  if ("error" in guard && guard.error) return guard.error;

  if (!isSuperAdminRole(guard.user.role)) {
    return apiError(
      "FORBIDDEN",
      "La purge de l'historique analytique est réservée au Super Admin.",
      403
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const rawDays = Number(searchParams.get("olderThanDays") ?? 90);
    const olderThanDays = Number.isFinite(rawDays)
      ? Math.max(7, Math.min(3650, Math.round(rawDays)))
      : 90;

    const result = await pruneOldAnalyticsEvents(olderThanDays);
    return apiSuccess(
      {
        deletedCount: result.deletedCount,
        olderThanDays,
      },
      `${result.deletedCount} événement(s) de plus de ${olderThanDays} jours supprimé(s).`
    );
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Impossible de purger les anciens événements analytiques.",
      500
    );
  }
}
