import { z } from "zod";
import {
  getJobBySlugOrId,
  getUserById,
  saveCvProfile,
  updateUserProfile,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession } from "@/lib/auth";
import { buildTailoredCv } from "@/lib/cv-engine";
import type { CvCountryStandard, CvProfileRecord } from "@/types/domain";

const generateCvSchema = z.object({
  standardCountry: z.enum([
    "canada",
    "lituanie",
    "france",
    "cameroun",
    "chine",
    "russie",
    "allemagne",
    "usa",
    "australie",
    "royaume-uni",
    "portugal",
    "emirats",
  ]),
  targetJobId: z.string().nullable().optional(),
  fullName: z.string().min(2, "Indiquez votre nom complet."),
  email: z.string().email("Adresse e-mail invalide."),
  phone: z.string().min(4, "Indiquez votre numéro de téléphone."),
  location: z.string().min(2, "Indiquez votre ville et pays."),
  headline: z.string().min(2, "Indiquez votre métier ou titre souhaité."),
  summary: z.string().min(10, "Rédigez une courte présentation."),
  experiences: z
    .array(
      z.object({
        role: z.string(),
        company: z.string(),
        location: z.string(),
        period: z.string(),
        achievements: z.array(z.string()),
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
  languages: z
    .array(
      z.object({
        name: z.string(),
        level: z.string(),
      })
    )
    .default([]),
  saveAndUnlockExport: z.boolean().default(false),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = generateCvSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Certains champs du CV sont invalides ou incomplets.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const targetJob = parsed.data.targetJobId
      ? await getJobBySlugOrId(parsed.data.targetJobId)
      : null;

    const generated = buildTailoredCv({
      standardCountry: parsed.data.standardCountry as CvCountryStandard,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      location: parsed.data.location,
      headline: parsed.data.headline,
      summary: parsed.data.summary,
      experiences: parsed.data.experiences,
      education: parsed.data.education,
      skills: parsed.data.skills,
      languages: parsed.data.languages,
      targetJob,
    });

    const session = await getCurrentSession();
    let isPaidExport = false;
    let remainingCredits: number | null = null;

    if (session) {
      const user = await getUserById(session.userId);
      if (user) {
        if (user.hasAllAccessPass) {
          isPaidExport = true;
          remainingCredits = user.cvCredits;
        } else if (parsed.data.saveAndUnlockExport) {
          if (user.cvCredits <= 0) {
            return apiError(
              "NO_CV_CREDITS",
              "Vous n'avez plus de crédit CV. Prenez le Pass CV Pro pour débloquer l'export PDF illimité.",
              402
            );
          }
          const updated = await updateUserProfile(user.id, {
            cvCredits: user.cvCredits - 1,
          });
          isPaidExport = true;
          remainingCredits = updated?.cvCredits ?? 0;
        } else {
          remainingCredits = user.cvCredits;
        }
      }
    }

    const nowIso = new Date().toISOString();
    const profile: CvProfileRecord = {
      id: `cv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: session?.userId ?? null,
      title: targetJob
        ? `CV ${parsed.data.standardCountry.toUpperCase()} · ${targetJob.title}`
        : `CV Format ${parsed.data.standardCountry.toUpperCase()}`,
      standardCountry: parsed.data.standardCountry,
      targetJobId: targetJob?.id ?? null,
      targetJobTitle: targetJob?.title ?? null,
      atsScore: generated.atsScore,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      location: parsed.data.location,
      headline: generated.optimizedHeadline,
      summary: generated.optimizedSummary,
      experiences: parsed.data.experiences,
      education: parsed.data.education,
      skills: generated.prioritizedSkills,
      languages: parsed.data.languages,
      coverLetter: generated.coverLetter,
      isPaidExport,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (session) {
      await saveCvProfile(profile);
    }

    return apiSuccess({
      profile,
      analysis: {
        atsScore: generated.atsScore,
        matchedKeywords: generated.matchedKeywords,
        missingKeywords: generated.missingKeywords,
        standardTips: generated.standardTips,
      },
      remainingCredits,
    });
  } catch {
    return apiError("INTERNAL_ERROR", "Erreur lors de la génération du CV.", 500);
  }
}
