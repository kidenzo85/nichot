import { z } from "zod";
import {
  createJobApplication,
  getJobBySlugOrId,
  getPlatformPricingConfig,
  listCvProfilesByUser,
  listJobApplicationsByUser,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  checkRateLimit,
  evaluateBotSignals,
  getClientIp,
  hasInvalidEmailHygiene,
  isDisposableEmail,
  isSpammyFullName,
} from "@/lib/anti-spam";
import { getCurrentSession } from "@/lib/auth";
import { buildJobMailtoUrl, resolveJobContactEmail } from "@/lib/job-email";
import { hasJobApplyAccess, resolveViewerEntitlements } from "@/lib/entitlements";
import { isJobExpired } from "@/lib/job-program-matcher";
import { sendJobApplicationEmails } from "@/lib/mailer";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";
import type { CvProfileRecord, JobApplicationRecord } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const JOB_APPLY_IP_LIMIT = { limit: 12, windowMs: 15 * 60 * 1000 };

const applySchema = z.object({
  jobId: z.string().trim().min(1, "Offre introuvable."),
  candidateName: z.string().trim().min(2, "Indiquez votre nom complet.").max(120),
  candidateEmail: z.string().trim().email("Adresse e-mail invalide."),
  candidatePhone: z.string().trim().max(40).optional().default(""),
  message: z.string().trim().min(10, "Écrivez un court message (10 caractères minimum).").max(4000),
  cvProfileId: z.string().trim().nullable().optional(),
  customCvSummary: z.string().trim().max(8000).optional().default(""),
  locale: z.enum(["fr", "en"]).optional().default("fr"),
  website: z.string().max(200).optional(),
  formStartedAt: z.number().optional(),
});

function formatCvProfileAsText(cv: CvProfileRecord, locale: "fr" | "en"): string {
  const isEn = locale === "en";
  const lines: string[] = [
    `${cv.fullName} - ${cv.headline}`,
    `${cv.email} | ${cv.phone} | ${cv.location}`,
    "",
    isEn ? "PROFILE SUMMARY" : "PROFIL PROFESSIONNEL",
    cv.summary,
  ];

  if (cv.experiences.length > 0) {
    lines.push("", isEn ? "EXPERIENCE" : "EXPÉRIENCES PROFESSIONNELLES");
    for (const exp of cv.experiences) {
      lines.push(`- ${exp.role} | ${exp.company} (${exp.location}) [${exp.period}]`);
      for (const ach of exp.achievements.slice(0, 4)) {
        lines.push(`  * ${ach}`);
      }
    }
  }

  if (cv.education.length > 0) {
    lines.push("", isEn ? "EDUCATION" : "FORMATIONS");
    for (const edu of cv.education) {
      lines.push(`- ${edu.degree} - ${edu.school} (${edu.year})`);
    }
  }

  if (cv.skills.length > 0) {
    lines.push("", `${isEn ? "KEY SKILLS" : "COMPÉTENCES CLÉS"} : ${cv.skills.join(", ")}`);
  }

  if (cv.languages.length > 0) {
    lines.push(
      `${isEn ? "LANGUAGES" : "LANGUES"} : ${cv.languages
        .map((l) => `${l.name} (${l.level})`)
        .join(", ")}`
    );
  }

  return lines.join("\n");
}

function buildSafeFilename(candidateName: string, jobSlug: string): string {
  const cleanName = candidateName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  const cleanJob = jobSlug.replace(/[^a-z0-9-]+/gi, "-").slice(0, 28);
  return `cv-${cleanName || "candidat"}-${cleanJob || "offre"}.txt`;
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return apiError("UNAUTHORIZED", "Connexion requise.", 401);
  }
  const items = await listJobApplicationsByUser(session.userId, session.email);
  return apiSuccess(items);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = applySchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Vérifiez les champs de votre candidature.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const isEn = parsed.data.locale === "en";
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
      "job_apply",
      clientIp,
      JOB_APPLY_IP_LIMIT.limit,
      JOB_APPLY_IP_LIMIT.windowMs
    );
    if (!ipRate.allowed) {
      return apiError(
        "RATE_LIMITED",
        isEn
          ? `Too many application attempts. Please wait ${ipRate.retryAfterSeconds} second(s).`
          : `Trop de candidatures envoyées depuis cette connexion. Patientez ${ipRate.retryAfterSeconds} seconde(s).`,
        429,
        { retryAfterSeconds: ipRate.retryAfterSeconds }
      );
    }

    if (isSpammyFullName(parsed.data.candidateName)) {
      return apiError(
        "SPAM_DETECTED",
        isEn
          ? "The entered name contains unauthorized characters or links."
          : "Le nom saisi contient des caractères ou liens non autorisés.",
        400
      );
    }

    const cleanCandidateEmail = parsed.data.candidateEmail.trim().toLowerCase();
    if (hasInvalidEmailHygiene(cleanCandidateEmail)) {
      return apiError(
        "VALIDATION_ERROR",
        isEn ? "Invalid email address." : "Adresse e-mail invalide.",
        400
      );
    }
    if (isDisposableEmail(cleanCandidateEmail)) {
      return apiError(
        "DISPOSABLE_EMAIL_NOT_ALLOWED",
        isEn
          ? "Disposable email addresses are not accepted so you can reliably receive employer replies."
          : "Les adresses e-mail temporaires ne sont pas acceptées afin que vous puissiez recevoir les réponses du recruteur.",
        400
      );
    }

    const job = await getJobBySlugOrId(parsed.data.jobId);
    if (!job) {
      return apiError(
        "NOT_FOUND",
        isEn ? "This job opening could not be found." : "Offre d'emploi introuvable.",
        404
      );
    }

    if (!job.isActive || isJobExpired(job.expiresAt)) {
      return apiError(
        "JOB_EXPIRED",
        isEn
          ? "This job opening has expired and is no longer accepting applications."
          : "Cette offre d'emploi a expiré et n'accepte plus de candidatures.",
        410
      );
    }

    const recipientEmail =
      job.contactEmail?.trim() ||
      resolveJobContactEmail({
        company: job.company,
        applyUrl: job.applyUrl,
        countrySlug: job.countrySlug,
        description: job.description,
      });

    const session = await getCurrentSession();
    const entitlements = await resolveViewerEntitlements();
    if (!hasJobApplyAccess(entitlements, job.id, job.slug)) {
      const pricing = await getPlatformPricingConfig().catch(() => null);
      const single = pricing?.products.job_apply_single;
      const monthly = pricing?.products.monthly_pass;
      const singleText = single
        ? `${single.eur} € / ${single.xaf.toLocaleString("fr-FR")} FCFA`
        : "2 € / 1 500 FCFA";
      const monthlyText = monthly
        ? `${monthly.eur} € / ${monthly.xaf.toLocaleString("fr-FR")} FCFA`
        : "19 € / 12 500 FCFA";
      return apiError(
        "PAYMENT_REQUIRED",
        isEn
          ? `Unlock this single direct application (${singleText}) or activate the Monthly All-Access Subscription (${monthlyText}) to send your tailored resume to the employer.`
          : `Débloquez cette candidature unique (${singleText}) ou activez l'Abonnement Mensuel Tout-Accès (${monthlyText}) pour envoyer votre candidature directe avec CV joint.`,
        402
      );
    }

    let attachedCv: CvProfileRecord | null = null;
    if (session && parsed.data.cvProfileId) {
      const userCvs = await listCvProfilesByUser(session.userId);
      attachedCv = userCvs.find((cv) => cv.id === parsed.data.cvProfileId) ?? null;
    }

    const cvSummaryText = attachedCv
      ? formatCvProfileAsText(attachedCv, parsed.data.locale)
      : parsed.data.customCvSummary;

    const delivery = await sendJobApplicationEmails({
      recipientEmail,
      jobTitle: job.title,
      company: job.company,
      city: job.city,
      applyUrl: job.applyUrl,
      candidateName: parsed.data.candidateName,
      candidateEmail: cleanCandidateEmail,
      candidatePhone: parsed.data.candidatePhone,
      message: parsed.data.message,
      cvSummaryText,
      cvAttachmentFilename: cvSummaryText
        ? buildSafeFilename(parsed.data.candidateName, job.slug)
        : undefined,
      locale: parsed.data.locale,
    });

    const mailtoUrl = buildJobMailtoUrl({
      to: recipientEmail,
      jobTitle: job.title,
      company: job.company,
      candidateName: parsed.data.candidateName,
      message: parsed.data.message,
      locale: parsed.data.locale,
    });

    if (!delivery.sent && delivery.mode === "unconfigured") {
      return apiError(
        "MAIL_UNCONFIGURED",
        isEn
          ? "Automatic email delivery is not configured on this server yet. Use the direct email button to send from your inbox."
          : "L'envoi automatique par e-mail n'est pas encore configuré sur ce serveur. Utilisez le bouton d'envoi direct depuis votre messagerie.",
        503,
        { recipientEmail, mailtoUrl }
      );
    }

    if (!delivery.sent) {
      return apiError(
        "MAIL_SEND_FAILED",
        isEn
          ? "Unable to deliver the application email right now. Please try again or use your email app."
          : "Impossible d'envoyer l'e-mail de candidature pour le moment. Réessayez ou utilisez votre messagerie.",
        502,
        { recipientEmail, mailtoUrl }
      );
    }

    const application: JobApplicationRecord = {
      id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      jobId: job.id,
      jobSlug: job.slug,
      jobTitle: job.title,
      company: job.company,
      recipientEmail,
      userId: session?.userId ?? null,
      candidateName: parsed.data.candidateName,
      candidateEmail: cleanCandidateEmail,
      candidatePhone: parsed.data.candidatePhone,
      message: parsed.data.message,
      cvProfileId: attachedCv?.id ?? null,
      cvSummaryText,
      emailDeliveryMode: delivery.mode,
      status: delivery.sent ? "sent" : "logged_only",
      createdAt: new Date().toISOString(),
    };

    await createJobApplication(application);

    await recordServerAnalyticsEvent({
      request,
      eventName: "job_applied",
      category: "jobs",
      locale: parsed.data.locale,
      userId: session?.userId ?? null,
      metadata: {
        jobSlug: job.slug,
        countrySlug: job.countrySlug,
        hasCvAttached: Boolean(cvSummaryText),
      },
    });

    return apiSuccess(
      {
        application,
        emailDeliveryMode: delivery.mode,
        confirmationSent: delivery.confirmationSent,
        mailtoUrl,
      },
      isEn
        ? `Application sent to ${recipientEmail}. Replies will go directly to ${cleanCandidateEmail}.`
        : `Candidature envoyée à ${recipientEmail}. Les réponses arriveront directement sur ${cleanCandidateEmail}.`,
      201
    );
  } catch {
    return apiError("INTERNAL_ERROR", "Erreur lors de l'envoi de la candidature.", 500);
  }
}
