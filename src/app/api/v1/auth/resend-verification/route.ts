import { z } from "zod";
import { getUserByEmail, setUserVerificationToken } from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  checkRateLimit,
  getClientIp,
  hasInvalidEmailHygiene,
  isDisposableEmail,
  RESEND_IP_LIMIT,
} from "@/lib/anti-spam";
import {
  createOtpChallenge,
  evaluateResendQuota,
  getResendCooldownRemainingSeconds,
  OTP_TTL_MINUTES,
} from "@/lib/email-verification";
import { sendAccountOtpEmail } from "@/lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const resendSchema = z.object({
  email: z.string().trim().email("Adresse e-mail invalide."),
  website: z.string().max(200).optional(),
});

const GENERIC_SUCCESS_MESSAGE =
  "Si un compte en attente de confirmation correspond à cette adresse, un nouveau code à 6 chiffres vient d'être envoyé.";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resendSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Adresse e-mail invalide.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return apiError(
        "SPAM_DETECTED",
        "Requête rejetée par la protection anti-spam.",
        400
      );
    }

    const clientIp = getClientIp(request);
    const ipRate = checkRateLimit(
      "resend",
      clientIp,
      RESEND_IP_LIMIT.limit,
      RESEND_IP_LIMIT.windowMs
    );
    if (!ipRate.allowed) {
      return apiError(
        "RATE_LIMITED",
        `Trop de demandes de renvoi. Patientez ${ipRate.retryAfterSeconds} seconde(s).`,
        429,
        { retryAfterSeconds: ipRate.retryAfterSeconds }
      );
    }

    if (hasInvalidEmailHygiene(parsed.data.email)) {
      return apiError("VALIDATION_ERROR", "Adresse e-mail invalide.", 400);
    }

    if (isDisposableEmail(parsed.data.email)) {
      return apiError(
        "DISPOSABLE_EMAIL_NOT_ALLOWED",
        "Les adresses e-mail jetables ou temporaires ne sont pas acceptées.",
        400
      );
    }

    const user = await getUserByEmail(parsed.data.email);
    if (!user || user.emailVerified) {
      return apiSuccess({ sent: true }, GENERIC_SUCCESS_MESSAGE);
    }

    const remainingSeconds = getResendCooldownRemainingSeconds(user.verificationSentAt);
    if (remainingSeconds > 0) {
      return apiError(
        "RATE_LIMITED",
        `Veuillez patienter ${remainingSeconds} seconde(s) avant de demander un nouveau code.`,
        429,
        { retryAfterSeconds: remainingSeconds }
      );
    }

    const quota = evaluateResendQuota(
      user.verificationSentAt,
      user.verificationResendCount
    );
    if (!quota.allowed) {
      return apiError(
        "RATE_LIMITED",
        "Nombre maximal d'envois atteint pour cette adresse. Réessayez plus tard.",
        429,
        { retryAfterSeconds: quota.retryAfterSeconds }
      );
    }

    const previousTokenHash = user.verificationTokenHash;
    const previousExpiresAt = user.verificationTokenExpiresAt;
    const previousSentAt = user.verificationSentAt;
    const previousAttempts = user.verificationAttempts;
    const previousResendCount = user.verificationResendCount;

    const otp = createOtpChallenge(user.email);
    await setUserVerificationToken(user.id, {
      tokenHash: otp.tokenHash,
      expiresAt: otp.expiresAt,
      sentAt: otp.sentAt,
      attempts: 0,
      resendCount: quota.nextCount,
    });

    const mailResult = await sendAccountOtpEmail({
      to: user.email,
      fullName: user.fullName,
      otpCode: otp.otpCode,
      expiresInMinutes: OTP_TTL_MINUTES,
    });

    if (!mailResult.sent) {
      await setUserVerificationToken(user.id, {
        tokenHash: previousTokenHash,
        expiresAt: previousExpiresAt,
        sentAt: previousSentAt,
        attempts: previousAttempts,
        resendCount: previousResendCount,
      });

      const message =
        mailResult.mode === "unconfigured"
          ? "Le service d'envoi d'e-mails Gmail n'est pas encore configuré sur le serveur."
          : mailResult.errorCode === "SMTP_AUTH_FAILED"
            ? "Le service d'envoi de codes de confirmation est temporairement indisponible (erreur d'authentification SMTP côté serveur). Réessayez plus tard."
            : "Impossible d'envoyer le nouveau code de confirmation pour le moment. Réessayez plus tard.";

      return apiError(
        mailResult.mode === "unconfigured"
          ? "EMAIL_SERVICE_NOT_CONFIGURED"
          : "EMAIL_DELIVERY_FAILED",
        message,
        503
      );
    }

    return apiSuccess(
      {
        sent: true,
        verificationMethod: "otp",
        expiresInMinutes: OTP_TTL_MINUTES,
        deliveryMode: mailResult.mode,
        ...(mailResult.devPreviewOtp ? { devPreviewOtp: mailResult.devPreviewOtp } : {}),
      },
      GENERIC_SUCCESS_MESSAGE
    );
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Erreur serveur lors du renvoi du code de confirmation.",
      500
    );
  }
}
