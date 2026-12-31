import { z } from "zod";
import {
  getPlatformPricingConfig,
  getProcedureProgress,
  getProgramBySlug,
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
  const programSlug = searchParams.get("programSlug");
  if (!programSlug) {
    return apiError("MISSING_PARAM", "Paramètre programSlug requis.", 400);
  }

  const [entitlements, program, pricing] = await Promise.all([
    resolveViewerEntitlements(),
    getProgramBySlug(programSlug),
    getPlatformPricingConfig().catch(() => null),
  ]);
  const isFreeGuide = program
    ? isGuideFreeForViewer(program, "program", pricing)
    : Boolean(entitlements.freeActions.program_guides);
  const unlocked =
    isFreeGuide || hasProgramOrOpportunityAccess(entitlements, programSlug, "program");
  const progress = entitlements.user
    ? await getProcedureProgress(entitlements.user.id, programSlug)
    : null;

  return apiSuccess({
    unlocked,
    completedSteps: unlocked ? (progress?.completedSteps ?? []) : [],
    notes: unlocked ? (progress?.notes ?? "") : "",
  });
}

const progressSchema = z.object({
  programSlug: z.string().min(2),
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
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Données de progression invalides.", 400);
    }

    const program = await getProgramBySlug(parsed.data.programSlug);
    if (!program) {
      return apiError("NOT_FOUND", "Programme introuvable.", 404);
    }

    const isFreeGuide = isGuideFreeForViewer(program, "program", pricing);
    const hasAccess =
      isFreeGuide || hasProgramOrOpportunityAccess(entitlements, program.slug, "program");
    if (!hasAccess) {
      if (!entitlements.user) {
        return apiError(
          "PAYMENT_REQUIRED",
          "Débloquez ce programme pour enregistrer et suivre votre progression.",
          402
        );
      }
      return apiError(
        "FORBIDDEN",
        "Débloquez d'abord ce guide pour enregistrer votre avancement.",
        403
      );
    }

    if (!entitlements.user) {
      await recordServerAnalyticsEvent({
        request,
        eventName: "procedure_step_updated",
        category: "procedures",
        metadata: {
          programSlug: program.slug,
          completedCount: parsed.data.completedSteps.length,
        },
      });
      return apiSuccess(
        {
          programSlug: program.slug,
          completedSteps: parsed.data.completedSteps,
          notes: parsed.data.notes,
          guestMode: true,
        },
        "Progression enregistrée localement (créez votre compte pour synchroniser)."
      );
    }

    const saved = await saveProcedureProgress(
      entitlements.user.id,
      program.slug,
      parsed.data.completedSteps,
      parsed.data.notes
    );

    await recordServerAnalyticsEvent({
      request,
      eventName: "procedure_step_updated",
      category: "procedures",
      userId: entitlements.user.id,
      metadata: {
        programSlug: program.slug,
        completedCount: parsed.data.completedSteps.length,
      },
    });

    return apiSuccess(saved, "Progression enregistrée.");
  } catch {
    return apiError("INTERNAL_ERROR", "Impossible de sauvegarder l'avancement.", 500);
  }
}
