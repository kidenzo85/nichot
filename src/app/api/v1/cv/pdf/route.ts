import { z } from "zod";
import { getCvProfileById, getJobBySlugOrId, getProgramBySlug } from "@/db/repository";
import { apiError } from "@/lib/api-response";
import { buildTailoredCv } from "@/lib/cv-engine";
import { generateCvPdfBuffer } from "@/lib/cv-pdf";
import {
  canViewerAccessCvProfile,
  resolveViewerEntitlements,
} from "@/lib/entitlements";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";
import type {
  CvCountryStandard,
  CvLanguageCode,
  CvProfileRecord,
  CvTemplateId,
} from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function makeSafePdfFilename(fullName: string, standardCountry: string): string {
  const slug = `${fullName || "cv"}-${standardCountry || "ats"}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "nichot-cv"}.pdf`;
}

async function authorizeAndServeStoredCvPdf(params: {
  request: Request;
  cvId: string;
  receiptToken?: string | null;
  includeCoverLetter: boolean;
}) {
  const profile = await getCvProfileById(params.cvId);
  if (!profile) {
    return apiError("NOT_FOUND", "CV introuvable ou non sauvegardé.", 404);
  }

  const access = await canViewerAccessCvProfile(profile, {
    receiptToken: params.receiptToken,
  });

  if (!access.allowed) {
    return apiError(
      "PAYMENT_REQUIRED",
      "Paiement requis ou session non autorisée pour télécharger ce CV PDF.",
      402
    );
  }

  if (access.order) {
    if (access.order.status !== "paid") {
      return apiError("PAYMENT_REQUIRED", "Cette commande n'est pas encore payée.", 402);
    }
    if (
      access.order.productType === "cv_single" &&
      access.order.boundCvProfileId &&
      access.order.boundCvProfileId !== profile.id
    ) {
      return apiError(
        "PAYMENT_REQUIRED",
        "Ce paiement CV Unique est déjà verrouillé sur un autre CV.",
        402
      );
    }
  }

  const pdfBytes = await generateCvPdfBuffer(profile, {
    includeCoverLetter: params.includeCoverLetter,
  });

  await recordServerAnalyticsEvent({
    request: params.request,
    eventName: "cv_pdf_downloaded",
    category: "cv",
    userId: profile.userId,
    metadata: {
      cvProfileId: profile.id,
      standardCountry: profile.standardCountry,
      includeCoverLetter: params.includeCoverLetter,
    },
  });

  const filename = makeSafePdfFilename(profile.fullName, profile.standardCountry);
  return new Response(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store, private",
    },
  });
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const cvId = url.searchParams.get("cvId")?.trim() || "";
    const receiptToken = url.searchParams.get("receipt")?.trim() || null;
    const includeCoverLetter = url.searchParams.get("includeCoverLetter") !== "0";

    if (!cvId) {
      return apiError("VALIDATION_ERROR", "Identifiant de CV manquant.", 400);
    }

    return authorizeAndServeStoredCvPdf({
      request,
      cvId,
      receiptToken,
      includeCoverLetter,
    });
  } catch (err) {
    console.error("[cv/pdf GET] Unexpected error:", err);
    return apiError("INTERNAL_ERROR", "Impossible de générer le PDF.", 500);
  }
}

const adminPreviewPdfSchema = z.object({
  standardCountry: z.string().min(2),
  mode: z.enum(["free", "job", "program"]).optional(),
  templateId: z.string().optional(),
  accentColor: z
    .enum(["navy", "emerald", "royal", "burgundy", "slate"])
    .optional(),
  targetPages: z.union([z.literal(1), z.literal(2)]).optional(),
  targetJobId: z.string().nullable().optional(),
  targetProgramSlug: z.string().nullable().optional(),
  cvLanguage: z.enum(["fr", "en"]).optional(),
  autoOptimize: z.boolean().optional(),
  fullName: z.string().min(2),
  email: z.string().min(3),
  phone: z.string().min(2),
  location: z.string().min(1),
  headline: z.string().min(1),
  summary: z.string().min(5),
  experiences: z
    .array(
      z.object({
        role: z.string(),
        company: z.string(),
        location: z.string(),
        period: z.string(),
        achievements: z.array(z.string()),
        weeklyHours: z.string().optional(),
      })
    )
    .default([]),
  education: z
    .array(
      z.object({
        degree: z.string(),
        school: z.string(),
        year: z.string(),
      })
    )
    .default([]),
  skills: z.array(z.string()).default([]),
  certifications: z.array(z.string()).optional(),
  languages: z
    .array(
      z.object({
        name: z.string(),
        level: z.string(),
      })
    )
    .default([]),
  programMeta: z
    .object({
      nocCode: z.string().optional(),
      languageTestScore: z.string().optional(),
      diplomaEquivalence: z.string().optional(),
      workAuthStatus: z.string().optional(),
      nationality: z.string().optional(),
      availability: z.string().optional(),
      drivingLicense: z.string().optional(),
      weeklyHours: z.string().optional(),
    })
    .optional(),
  showReferencesFooter: z.boolean().optional(),
});

const pdfPostSchema = z.object({
  cvId: z.string().optional(),
  receiptToken: z.string().optional(),
  includeCoverLetter: z.boolean().default(true),
  adminBypass: z.boolean().optional(),
  adminDraft: adminPreviewPdfSchema.optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = pdfPostSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Requête PDF invalide.", 400);
    }

    if (parsed.data.adminBypass === true && parsed.data.adminDraft) {
      const ent = await resolveViewerEntitlements();
      if (!ent.isAdmin) {
        return apiError("PAYMENT_REQUIRED", "Accès administrateur requis.", 402);
      }

      const d = parsed.data.adminDraft;
      const [targetJob, targetProgram] = await Promise.all([
        d.targetJobId ? getJobBySlugOrId(d.targetJobId).catch(() => null) : Promise.resolve(null),
        d.targetProgramSlug
          ? getProgramBySlug(d.targetProgramSlug).catch(() => null)
          : Promise.resolve(null),
      ]);

      const generated = buildTailoredCv({
        standardCountry: d.standardCountry as CvCountryStandard,
        mode: d.mode,
        templateId: d.templateId as CvTemplateId | undefined,
        cvLanguage: d.cvLanguage as CvLanguageCode | undefined,
        autoOptimize: d.autoOptimize,
        fullName: d.fullName,
        email: d.email,
        phone: d.phone,
        location: d.location,
        headline: d.headline,
        summary: d.summary,
        experiences: d.experiences,
        education: d.education,
        skills: d.skills,
        certifications: d.certifications,
        languages: d.languages,
        programMeta: d.programMeta,
        targetJob,
        targetProgram,
      });

      const nowIso = new Date().toISOString();
      const adminProfile: CvProfileRecord = {
        id: "admin-preview-pdf",
        userId: ent.user?.id ?? null,
        title: `CV Admin QA ${d.standardCountry.toUpperCase()}`,
        standardCountry: d.standardCountry as CvCountryStandard,
        mode: d.mode ?? "free",
        templateId: generated.appliedTemplateId,
        accentColor: d.accentColor ?? "navy",
        cvLanguage: generated.language,
        targetPages: d.targetPages ?? 1,
        targetJobId: d.targetJobId ?? null,
        targetJobTitle: targetJob?.title ?? targetProgram?.name ?? null,
        targetProgramSlug: d.targetProgramSlug ?? null,
        atsScore: generated.atsScore,
        fullName: d.fullName,
        email: d.email,
        phone: d.phone,
        location: d.location,
        headline: generated.optimizedHeadline,
        summary: generated.optimizedSummary,
        experiences: generated.optimizedExperiences,
        education: d.education,
        skills: generated.prioritizedSkills,
        certifications: d.certifications ?? [],
        languages: d.languages,
        programMeta: d.programMeta,
        showReferencesFooter: d.showReferencesFooter ?? true,
        coverLetter: generated.coverLetter,
        isPaidExport: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const pdfBytes = await generateCvPdfBuffer(adminProfile, {
        includeCoverLetter: parsed.data.includeCoverLetter,
      });
      const filename = makeSafePdfFilename(adminProfile.fullName, adminProfile.standardCountry);
      return new Response(Buffer.from(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store, private",
        },
      });
    }

    if (!parsed.data.cvId) {
      return apiError("VALIDATION_ERROR", "Identifiant de CV requis.", 400);
    }

    return authorizeAndServeStoredCvPdf({
      request,
      cvId: parsed.data.cvId,
      receiptToken: parsed.data.receiptToken ?? null,
      includeCoverLetter: parsed.data.includeCoverLetter,
    });
  } catch (err) {
    console.error("[cv/pdf POST] Unexpected error:", err);
    return apiError("INTERNAL_ERROR", "Impossible de générer le PDF.", 500);
  }
}
