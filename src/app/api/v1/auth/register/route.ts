import { z } from "zod";
import {
  createUser,
  deleteUserById,
  getUserByEmail,
  hasAnySuperAdmin,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  checkRateLimit,
  evaluateBotSignals,
  getClientIp,
  hasInvalidEmailHygiene,
  isDisposableEmail,
  isSpammyFullName,
  REGISTER_IP_LIMIT,
  verifyEmailDomainHasMx,
} from "@/lib/anti-spam";
import { hashPassword, INITIAL_SUPER_ADMIN_EMAIL } from "@/lib/auth";
import { createOtpChallenge, OTP_TTL_MINUTES } from "@/lib/email-verification";
import { sendAccountOtpEmail } from "@/lib/mailer";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";
import type { UserRecord } from "@/types/domain";

export const runtime = "nodejs";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Entrez votre nom complet.").max(120, "Nom trop long."),
  email: z.string().trim().email("Adresse e-mail invalide."),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères."),
  originCountry: z.string().default("cameroun"),
  targetCountry: z.string().default("canada"),
  profession: z.string().default(""),
  experienceYears: z.number().int().min(0).max(50).default(2),
  languages: z.array(z.string()).default(["Français"]),
  website: z.string().max(200).optional(),
  formStartedAt: z.number().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const flattened = parsed.error.flatten();
      const firstFieldMessage = Object.values(flattened.fieldErrors).flat().find(Boolean);
      return apiError(
        "VALIDATION_ERROR",
        firstFieldMessage || "Certains champs sont incomplets ou invalides.",
        400,
        flattened.fieldErrors
      );
    }

    const botSignals = evaluateBotSignals({
      honeypot: parsed.data.website,
      formStartedAt: parsed.data.formStartedAt,
    });
    if (botSignals.blocked) {
      return apiError(
        botSignals.code || "SPAM_DETECTED",
        botSignals.message || "Requête rejetée par la protection anti-spam.",
        botSignals.code === "BOT_SPEED_DETECTED" ? 429 : 400
      );
    }

    const clientIp = getClientIp(request);
    const ipRate = checkRateLimit(
      "register",
      clientIp,
      REGISTER_IP_LIMIT.limit,
      REGISTER_IP_LIMIT.windowMs
    );
    if (!ipRate.allowed) {
      return apiError(
        "RATE_LIMITED",
        `Trop de tentatives d'inscription depuis cette connexion. Patientez ${ipRate.retryAfterSeconds} seconde(s).`,
        429,
        { retryAfterSeconds: ipRate.retryAfterSeconds }
      );
    }

    if (isSpammyFullName(parsed.data.fullName)) {
      return apiError(
        "SPAM_DETECTED",
        "Le nom saisi contient des caractères ou liens non autorisés.",
        400
      );
    }

    if (hasInvalidEmailHygiene(parsed.data.email)) {
      return apiError("VALIDATION_ERROR", "Adresse e-mail invalide.", 400);
    }

    if (isDisposableEmail(parsed.data.email)) {
      return apiError(
        "DISPOSABLE_EMAIL_NOT_ALLOWED",
        "Les adresses e-mail jetables ou temporaires ne sont pas acceptées. Utilisez une adresse e-mail durable.",
        400
      );
    }

    const mxCheck = await verifyEmailDomainHasMx(parsed.data.email);
    if (!mxCheck.valid) {
      return apiError(
        "INVALID_EMAIL_DOMAIN",
        "Le domaine de cette adresse e-mail ne semble pas pouvoir recevoir de messages.",
        400
      );
    }

    const cleanEmail = parsed.data.email.trim().toLowerCase();
    const existing = await getUserByEmail(cleanEmail);
    if (existing) {
      if (!existing.emailVerified) {
        return apiError(
          "EMAIL_NOT_VERIFIED",
          "Un compte en attente de confirmation existe déjà avec cette adresse e-mail. Saisissez votre code à 6 chiffres ou demandez un nouvel envoi.",
          409,
          {
            email: existing.email,
            requiresEmailVerification: true,
            verificationMethod: "otp",
          }
        );
      }

      return apiError(
        "EMAIL_ALREADY_EXISTS",
        "Un compte existe déjà avec cette adresse e-mail.",
        409
      );
    }

    const nowIso = new Date().toISOString();
    const passwordHash = await hashPassword(parsed.data.password);
    const otp = createOtpChallenge(cleanEmail);

    const isInitialSuperAdmin =
      cleanEmail === INITIAL_SUPER_ADMIN_EMAIL && !(await hasAnySuperAdmin());

    const user: UserRecord = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      email: cleanEmail,
      passwordHash,
      fullName: parsed.data.fullName.trim(),
      role: isInitialSuperAdmin ? "super_admin" : "user",
      originCountry: parsed.data.originCountry,
      targetCountry: parsed.data.targetCountry,
      profession: parsed.data.profession.trim(),
      experienceYears: parsed.data.experienceYears,
      languages: parsed.data.languages,
      cvCredits: 0,
      hasAllAccessPass: isInitialSuperAdmin,
      unlockedProgramSlugs: [],
      emailVerified: false,
      emailVerifiedAt: null,
      verificationTokenHash: otp.tokenHash,
      verificationTokenExpiresAt: otp.expiresAt,
      verificationSentAt: otp.sentAt,
      verificationAttempts: 0,
      verificationResendCount: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await createUser(user);

    const mailResult = await sendAccountOtpEmail({
      to: user.email,
      fullName: user.fullName,
      otpCode: otp.otpCode,
      expiresInMinutes: OTP_TTL_MINUTES,
    });

    if (!mailResult.sent) {
      await deleteUserById(user.id);
      const message =
        mailResult.mode === "unconfigured"
          ? "Le service d'envoi d'e-mails Gmail (GMAIL_USER / GMAIL_APP_PASSWORD) n'est pas configuré sur le serveur."
          : mailResult.errorCode === "SMTP_AUTH_FAILED"
            ? "Le service d'envoi de codes de confirmation est temporairement indisponible (erreur d'authentification SMTP côté serveur). Réessayez un peu plus tard."
            : "Impossible d'envoyer le code de confirmation pour le moment. Vérifiez l'adresse e-mail et réessayez.";

      return apiError(
        mailResult.mode === "unconfigured"
          ? "EMAIL_SERVICE_NOT_CONFIGURED"
          : "EMAIL_DELIVERY_FAILED",
        message,
        503
      );
    }

    await recordServerAnalyticsEvent({
      request,
      eventName: "auth_register",
      category: "auth",
      userId: user.id,
      metadata: {
        originCountry: user.originCountry,
        targetCountry: user.targetCountry,
      },
    });

    return apiSuccess(
      {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        emailVerified: false,
        requiresEmailVerification: true,
        verificationMethod: "otp",
        expiresInMinutes: OTP_TTL_MINUTES,
        deliveryMode: mailResult.mode,
        ...(mailResult.devPreviewOtp ? { devPreviewOtp: mailResult.devPreviewOtp } : {}),
      },
      "Compte créé. Un code de confirmation à 6 chiffres vient d'être envoyé à votre adresse e-mail.",
      201
    );
  } catch {
    return apiError("INTERNAL_ERROR", "Erreur serveur lors de l'inscription.", 500);
  }
}
