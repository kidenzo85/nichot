import { z } from "zod";
import {
  getOpportunityBySlug,
  getPlatformPricingConfig,
  getProcedureProgress,
  saveProcedureProgress,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  hasProgramOrOpportunityAccess,
  resolveViewerEntitlements,
} from "@/lib/entitlements";
import { isGuideFreeForViewer } from "@/lib/premium-actions";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const opportunitySlug = searchParams.get("opportunitySlug");
  if (!opportunitySlug) {
    return apiError("MISSING_PARAM", "Paramètre opportunitySlug requis.", 400);
  }

  const [entitlements, opportunity, pricing] = await Promise.all([
    resolveViewerEntitlements(),
    getOpportunityBySlug(opportunitySlug),
    getPlatformPricingConfig().catch(() => null),
  ]);
  const isFreeGuide = opportunity
    ? isGuideFreeForViewer(opportunity, "opportunity", pricing)
    : Boolean(entitlements.freeActions.opportunity_guides);
  const unlocked =
    isFreeGuide ||
    hasProgramOrOpportunityAccess(entitlements, opportunitySlug, "opportunity");
  const progress = entitlements.user
    ? await getProcedureProgress(entitlements.user.id, opportunitySlug)
    : null;

  return apiSuccess({
    unlocked,
    completedSteps: unlocked ? (progress?.completedSteps ?? []) : [],
    notes: unlocked ? (progress?.notes ?? "") : "",
  });
}

const oppProgressSchema = z.object({
  opportunitySlug: z.string().min(2),
  completedSteps: z.array(z.number().int().positive()),
  notes: z.string().max(2000).default(""),
});

export async function POST(request: Request) {
  const [entitlements, pricing] = await Promise.all([
    resolveViewerEntitlements(),
    getPlatformPricingConfig().catch(() => null),
  ]);

  try {
    const body = await request.json();
    const parsed = oppProgressSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Données de progression invalides.", 400);
    }

    const opportunity = await getOpportunityBySlug(parsed.data.opportunitySlug);
    if (!opportunity) {
      return apiError("NOT_FOUND", "Opportunité introuvable.", 404);
    }

    const isFreeGuide = isGuideFreeForViewer(opportunity, "opportunity", pricing);
    const hasAccess =
      isFreeGuide ||
      hasProgramOrOpportunityAccess(entitlements, opportunity.slug, "opportunity");
    if (!hasAccess) {
      return apiError(
        entitlements.user ? "FORBIDDEN" : "PAYMENT_REQUIRED",
        "Débloquez ce parcours pour activer l'auto-suivi interactif et copier les modèles officiels.",
        entitlements.user ? 403 : 402
      );
    }

    if (!entitlements.user) {
      await recordServerAnalyticsEvent({
        request,
        eventName: "opportunity_step_updated",
        category: "procedures",
        metadata: {
          opportunitySlug: opportunity.slug,
          completedCount: parsed.data.completedSteps.length,
        },
      });
      return apiSuccess(
        {
          programSlug: opportunity.slug,
          completedSteps: parsed.data.completedSteps,
          notes: parsed.data.notes,
          guestMode: true,
        },
        "Progression enregistrée localement."
      );
    }

    const saved = await saveProcedureProgress(
      entitlements.user.id,
      opportunity.slug,
      parsed.data.completedSteps,
      parsed.data.notes
    );

    await recordServerAnalyticsEvent({
      request,
      eventName: "opportunity_step_updated",
      category: "procedures",
      userId: entitlements.user.id,
      metadata: {
        opportunitySlug: opportunity.slug,
        completedCount: parsed.data.completedSteps.length,
      },
    });

    return apiSuccess(saved, "Progression enregistrée.");
  } catch {
    return apiError("INTERNAL_ERROR", "Impossible de sauvegarder l'avancement.", 500);
  }
}
