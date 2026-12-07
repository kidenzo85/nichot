import { z } from "zod";
import { getUserByEmail } from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { setSessionCookie, verifyPassword } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email("Adresse e-mail invalide."),
  password: z.string().min(6, "Mot de passe invalide."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Vérifiez votre e-mail et votre mot de passe.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const user = await getUserByEmail(parsed.data.email);
    if (!user) {
      return apiError("INVALID_CREDENTIALS", "E-mail ou mot de passe incorrect.", 401);
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return apiError("INVALID_CREDENTIALS", "E-mail ou mot de passe incorrect.", 401);
    }

    if (!user.emailVerified) {
      return apiError(
        "EMAIL_NOT_VERIFIED",
        "Votre adresse e-mail n'est pas encore confirmée. Saisissez votre code à 6 chiffres ou demandez un nouvel envoi.",
        403,
        {
          email: user.email,
          requiresEmailVerification: true,
          verificationMethod: "otp",
        }
      );
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    return apiSuccess(
      {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        emailVerified: user.emailVerified,
        cvCredits: user.cvCredits,
        hasAllAccessPass: user.hasAllAccessPass,
        unlockedProgramSlugs: user.unlockedProgramSlugs,
      },
      "Connexion réussie."
    );
  } catch {
    return apiError("INTERNAL_ERROR", "Erreur serveur lors de la connexion.", 500);
  }
}
