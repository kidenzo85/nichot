import { z } from "zod";
import {
  getProcedureProgress,
  getProgramBySlug,
  getUserById,
  saveProcedureProgress,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession, isAdminRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const programSlug = searchParams.get("programSlug");
  if (!programSlug) {
    return apiError("MISSING_PARAM", "Paramètre programSlug requis.", 400);
  }

  const session = await getCurrentSession();
  if (!session) {
    return apiSuccess({ unlocked: false, completedSteps: [], notes: "" });
  }

  const [user, progress] = await Promise.all([
    getUserById(session.userId),
    getProcedureProgress(session.userId, programSlug),
  ]);

  const unlocked = Boolean(
    user &&
      (isAdminRole(user.role) ||
        user.hasAllAccessPass ||
        user.unlockedProgramSlugs.includes(programSlug))
  );

  return apiSuccess({
    unlocked,
    completedSteps: progress?.completedSteps ?? [],
    notes: progress?.notes ?? "",
  });
}

const progressSchema = z.object({
  programSlug: z.string().min(2),
  completedSteps: z.array(z.number().int().positive()),
  notes: z.string().max(2000).default(""),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return apiError("UNAUTHORIZED", "Connectez-vous pour enregistrer votre progression.", 401);
  }

  try {
    const body = await request.json();
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Données de progression invalides.", 400);
    }

    const [user, program] = await Promise.all([
      getUserById(session.userId),
      getProgramBySlug(parsed.data.programSlug),
    ]);
    if (!program) {
      return apiError("NOT_FOUND", "Programme introuvable.", 404);
    }

    const hasAccess = Boolean(
      user &&
        (isAdminRole(user.role) ||
          user.hasAllAccessPass ||
          user.unlockedProgramSlugs.includes(program.slug))
    );
    if (!hasAccess) {
      return apiError(
        "FORBIDDEN",
        "Débloquez d'abord ce guide pour enregistrer votre avancement.",
        403
      );
    }

    const saved = await saveProcedureProgress(
      session.userId,
      program.slug,
      parsed.data.completedSteps,
      parsed.data.notes
    );

    return apiSuccess(saved, "Progression enregistrée.");
  } catch {
    return apiError("INTERNAL_ERROR", "Impossible de sauvegarder l'avancement.", 500);
  }
}
