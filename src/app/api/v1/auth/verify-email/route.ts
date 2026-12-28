import { z } from "zod";
import {
  ensureInitialSuperAdminForUser,
  getUserByEmail,
  incrementUserVerificationAttempts,
  markUserEmailVerified,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { checkRateLimit, getClientIp, VERIFY_IP_LIMIT } from "@/lib/anti-spam";
import { clearAdminGateCookie, setSessionCookie, toPublicUser } from "@/lib/auth";
import { claimPaidOrdersForUser } from "@/lib/checkout-fulfillment";
import {
  getGuestAccessHashesFromCookie,
  getGuestEntitlementRefsFromCookie,
} from "@/lib/entitlements";
import {
  isValidOtpFormat,
  normalizeOtpCode,
  OTP_MAX_ATTEMPTS,
  verifyOtpHash,
} from "@/lib/email-verification";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const verifyOtpSchema = z.object({
  email: z.string().trim().email("Adresse e-mail invalide."),
  code: z.string().trim().min(1, "Entrez le code à 6 chiffres.").max(20),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Vérifiez votre adresse e-mail et votre code à 6 chiffres.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const clientIp = getClientIp(request);
    const ipRate = checkRateLimit(
      "verify",
      clientIp,
      VERIFY_IP_LIMIT.limit,
      VERIFY_IP_LIMIT.windowMs
    );
    if (!ipRate.allowed) {
      return apiError(
        "RATE_LIMITED",
        `Trop de tentatives de validation. Patientez ${ipRate.retryAfterSeconds} seconde(s).`,
        429,
        { retryAfterSeconds: ipRate.retryAfterSeconds }
      );
    }

    const normalizedCode = normalizeOtpCode(parsed.data.code);
    if (!isValidOtpFormat(normalizedCode)) {
      return apiError(
        "INVALID_OTP_FORMAT",
        "Saisissez un code de confirmation valide à 6 chiffres.",
        400
      );
    }

    const user = await getUserByEmail(parsed.data.email);
    if (!user) {
      return apiError("INVALID_OTP", "Code de confirmation invalide ou expiré.", 400);
    }

    if (user.emailVerified) {
      return apiError(
        "ALREADY_VERIFIED",
        "Cette adresse e-mail est déjà confirmée. Connectez-vous avec votre mot de passe.",
        409
      );
    }

    if (!user.verificationTokenHash || !user.verificationTokenExpiresAt) {
      return apiError(
        "OTP_INVALIDATED",
        "Ce code n'est plus actif. Demandez un nouveau code de confirmation.",
        400
      );
    }

    if (new Date(user.verificationTokenExpiresAt).getTime() < Date.now()) {
      return apiError(
        "OTP_EXPIRED",
        "Ce code a expiré (validité 10 minutes). Demandez un nouveau code de confirmation.",
        410,
        { email: user.email }
      );
    }

    if (user.verificationAttempts >= OTP_MAX_ATTEMPTS) {
      return apiError(
        "OTP_MAX_ATTEMPTS",
        "Trop de tentatives incorrectes. Demandez un nouveau code de confirmation.",
        429,
        { remainingAttempts: 0 }
      );
    }

    const isMatch = verifyOtpHash(user.email, normalizedCode, user.verificationTokenHash);
    if (!isMatch) {
      const nextAttempts = user.verificationAttempts + 1;
      const reachedMax = nextAttempts >= OTP_MAX_ATTEMPTS;
      await incrementUserVerificationAttempts(user.id, reachedMax);

      if (reachedMax) {
        return apiError(
          "OTP_MAX_ATTEMPTS",
          "Trop de tentatives incorrectes. Ce code est annulé, demandez un nouveau code de confirmation.",
          429,
          { remainingAttempts: 0 }
        );
      }

      const remainingAttempts = OTP_MAX_ATTEMPTS - nextAttempts;
      return apiError(
        "INVALID_OTP",
        `Code de confirmation incorrect. Il vous reste ${remainingAttempts} tentative(s).`,
        400,
        { remainingAttempts }
      );
    }

    const verifiedRaw = await markUserEmailVerified(user.id);
    if (!verifiedRaw) {
      return apiError("NOT_FOUND", "Compte introuvable.", 404);
    }

    const verifiedBase = await ensureInitialSuperAdminForUser(verifiedRaw);
    const [browserRefs, browserHashes] = await Promise.all([
      getGuestEntitlementRefsFromCookie().catch(() => []),
      getGuestAccessHashesFromCookie().catch(() => []),
    ]);
    const verifiedUser = await claimPaidOrdersForUser(verifiedBase, {
      refs: browserRefs,
      guestHashes: browserHashes,
    });

    await setSessionCookie({
      userId: verifiedUser.id,
      email: verifiedUser.email,
      fullName: verifiedUser.fullName,
      role: verifiedUser.role,
    });
    await clearAdminGateCookie();

    await recordServerAnalyticsEvent({
      request,
      eventName: "auth_verify_email",
      category: "auth",
      userId: verifiedUser.id,
    });

    return apiSuccess(
      {
        verified: true,
        user: toPublicUser(verifiedUser),
      },
      "Adresse e-mail confirmée avec succès. Votre espace candidat est actif."
    );
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Erreur serveur lors de la validation du code de confirmation.",
      500
    );
  }
}
