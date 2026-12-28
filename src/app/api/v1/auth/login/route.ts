import { z } from "zod";
import { ensureInitialSuperAdminForUser, getUserByEmail } from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { clearAdminGateCookie, setSessionCookie, verifyPassword } from "@/lib/auth";
import { claimPaidOrdersForUser } from "@/lib/checkout-fulfillment";
import {
  getGuestAccessHashesFromCookie,
  getGuestEntitlementRefsFromCookie,
} from "@/lib/entitlements";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().email("Adresse e-mail invalide."),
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

    const rawUser = await getUserByEmail(parsed.data.email);
    if (!rawUser) {
      return apiError("INVALID_CREDENTIALS", "E-mail ou mot de passe incorrect.", 401);
    }

    const valid = await verifyPassword(parsed.data.password, rawUser.passwordHash);
    if (!valid) {
      return apiError("INVALID_CREDENTIALS", "E-mail ou mot de passe incorrect.", 401);
    }

    if (!rawUser.emailVerified) {
      return apiError(
        "EMAIL_NOT_VERIFIED",
        "Votre adresse e-mail n'est pas encore confirmée. Saisissez votre code à 6 chiffres ou demandez un nouvel envoi.",
        403,
        {
          email: rawUser.email,
          requiresEmailVerification: true,
          verificationMethod: "otp",
        }
      );
    }

    const adminChecked = await ensureInitialSuperAdminForUser(rawUser);
    const [browserRefs, browserHashes] = await Promise.all([
      getGuestEntitlementRefsFromCookie().catch(() => []),
      getGuestAccessHashesFromCookie().catch(() => []),
    ]);
    const user = await claimPaidOrdersForUser(adminChecked, {
      refs: browserRefs,
      guestHashes: browserHashes,
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });
    await clearAdminGateCookie();

    await recordServerAnalyticsEvent({
      request,
      eventName: "auth_login",
      category: "auth",
      userId: user.id,
      metadata: { role: user.role },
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
  } catch (error) {
    console.error("[auth/login] Unexpected error:", error);
    return apiError("INTERNAL_ERROR", "Erreur serveur lors de la connexion.", 500);
  }
}
