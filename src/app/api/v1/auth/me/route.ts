import { z } from "zod";
import { getUserById, listCvProfilesByUser, listOrders, updateUserProfile } from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return apiError("UNAUTHORIZED", "Connexion requise.", 401);
  }

  const user = await getUserById(session.userId, { bypassCache: true });
  if (!user) {
    return apiError("UNAUTHORIZED", "Session expirée.", 401);
  }
  if (!user.emailVerified) {
    return apiError(
      "EMAIL_NOT_VERIFIED",
      "Veuillez confirmer votre adresse e-mail avant d'accéder à votre espace.",
      401
    );
  }

  const [cvs, orders] = await Promise.all([
    listCvProfilesByUser(user.id),
    listOrders(user.id),
  ]);

  return apiSuccess({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      emailVerified: user.emailVerified,
      originCountry: user.originCountry,
      targetCountry: user.targetCountry,
      profession: user.profession,
      experienceYears: user.experienceYears,
      languages: user.languages,
      cvCredits: user.cvCredits,
      hasAllAccessPass: user.hasAllAccessPass,
      unlockedProgramSlugs: user.unlockedProgramSlugs,
    },
    cvProfiles: cvs,
    orders,
  });
}

const patchProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  originCountry: z.string().optional(),
  targetCountry: z.string().optional(),
  profession: z.string().optional(),
  experienceYears: z.number().int().min(0).max(50).optional(),
  languages: z.array(z.string()).optional(),
});

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return apiError("UNAUTHORIZED", "Connexion requise.", 401);
  }

  try {
    const body = await request.json();
    const parsed = patchProfileSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Données de profil invalides.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const updated = await updateUserProfile(session.userId, parsed.data);
    if (!updated) {
      return apiError("NOT_FOUND", "Utilisateur introuvable.", 404);
    }

    return apiSuccess(
      {
        id: updated.id,
        email: updated.email,
        fullName: updated.fullName,
        originCountry: updated.originCountry,
        targetCountry: updated.targetCountry,
        profession: updated.profession,
        experienceYears: updated.experienceYears,
        languages: updated.languages,
      },
      "Profil mis à jour."
    );
  } catch {
    return apiError("INTERNAL_ERROR", "Impossible de mettre à jour le profil.", 500);
  }
}
