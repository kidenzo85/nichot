import { z } from "zod";
import {
  getJobBySlugOrId,
  getProgramBySlug,
  saveCvProfile,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { buildTailoredCv, type GeneratedCvOutput } from "@/lib/cv-engine";
import { computeCvUnlockFingerprint } from "@/lib/cv-fingerprint";
import {
  appendUnlockedCvFingerprintCookie,
  consumeCvExportEntitlement,
  getUnlockedCvFingerprintsFromCookie,
  resolveViewerEntitlements,
} from "@/lib/entitlements";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";
import type {
  CvCountryStandard,
  CvExperienceItem,
  CvLanguageCode,
  CvProfileRecord,
  CvTemplateId,
} from "@/types/domain";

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
    "nouvelle-zelande",
    "espagne",
    "pays-bas",
    "irlande",
    "suisse",
    "belgique",
    "luxembourg",
    "gabon",
    "cote-divoire",
    "senegal",
  ]),
  mode: z.enum(["free", "job", "program"]).optional(),
  templateId: z
    .enum([
      "canadien-ats",
      "usa-ats",
      "uk-anz-standard",
      "europass-ue",
      "allemagne-lebenslauf",
      "international-visa",
      "moderne-colonne",
      "executif-prestige",
      "epure-suisse",
      "creatif-impact",
    ])
    .optional(),
  targetJobId: z.string().nullable().optional(),
  targetProgramSlug: z.string().nullable().optional(),
  cvLanguage: z.enum(["fr", "en"]).optional(),
  autoOptimize: z.boolean().optional(),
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
  saveAndUnlockExport: z.boolean().default(true),
  adminBypass: z.boolean().optional(),
});

interface LlmPolishResponse {
  headline?: string;
  summary?: string;
  achievementsByExp?: string[][];
}

function sanitizeNoEmDash(text: string): string {
  return text.replace(/\u2014/g, "-").trim();
}

async function tryOptionalLlmPolish(params: {
  generated: GeneratedCvOutput;
  targetTitle: string | null;
  countryLabel: string;
  lang: CvLanguageCode;
}): Promise<Partial<Pick<GeneratedCvOutput, "optimizedHeadline" | "optimizedSummary" | "optimizedExperiences">> | null> {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!openaiKey && !geminiKey) return null;

  const prompt = [
    `Améliore uniquement la formulation professionnelle (sans jamais inventer d'expérience, de diplôme, de chiffre ni de compétence) en ${params.lang === "en" ? "anglais" : "français"}.`,
    `Pays cible : ${params.countryLabel}.`,
    params.targetTitle ? `Poste ciblé : ${params.targetTitle}.` : "",
    `N'utilise jamais de tiret cadratin ni le mot "Candidature ciblée".`,
    `Réponds uniquement en JSON valide : {"headline": "...", "summary": "...", "achievementsByExp": [["..."]]}`,
    `Données actuelles :`,
    JSON.stringify({
      headline: params.generated.optimizedHeadline,
      summary: params.generated.optimizedSummary,
      achievementsByExp: params.generated.optimizedExperiences.map((e) => e.achievements),
    }),
  ]
    .filter(Boolean)
    .join("\n");

  try {
    let rawContent = "";

    if (openaiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.3,
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawContent = json.choices?.[0]?.message?.content ?? "";
    } else if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(6000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.3,
              responseMimeType: "application/json",
            },
          }),
        }
      );
      if (!res.ok) return null;
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      rawContent = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    }

    if (!rawContent) return null;
    const parsed = JSON.parse(rawContent) as LlmPolishResponse;

    const patch: Partial<
      Pick<GeneratedCvOutput, "optimizedHeadline" | "optimizedSummary" | "optimizedExperiences">
    > = {};

    if (typeof parsed.headline === "string" && parsed.headline.trim().length >= 3) {
      const clean = sanitizeNoEmDash(parsed.headline);
      if (!/candidature cibl[ée]e/i.test(clean)) {
        patch.optimizedHeadline = clean;
      }
    }
    if (typeof parsed.summary === "string" && parsed.summary.trim().length >= 30) {
      const clean = sanitizeNoEmDash(parsed.summary);
      if (!/conformit[ée] au standard format/i.test(clean)) {
        patch.optimizedSummary = clean;
      }
    }
    if (
      Array.isArray(parsed.achievementsByExp) &&
      parsed.achievementsByExp.length === params.generated.optimizedExperiences.length
    ) {
      const mergedExp: CvExperienceItem[] = params.generated.optimizedExperiences.map(
        (exp, idx) => {
          const candidateList = parsed.achievementsByExp?.[idx];
          if (Array.isArray(candidateList) && candidateList.length > 0) {
            const cleanBullets = candidateList
              .filter((item): item is string => typeof item === "string" && item.trim().length > 4)
              .map(sanitizeNoEmDash)
              .slice(0, 6);
            if (cleanBullets.length > 0) {
              return { ...exp, achievements: cleanBullets };
            }
          }
          return exp;
        }
      );
      patch.optimizedExperiences = mergedExp;
    }

    return patch;
  } catch {
    return null;
  }
}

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

    const [targetJob, targetProgram] = await Promise.all([
      parsed.data.targetJobId ? getJobBySlugOrId(parsed.data.targetJobId) : Promise.resolve(null),
      parsed.data.targetProgramSlug
        ? getProgramBySlug(parsed.data.targetProgramSlug)
        : Promise.resolve(null),
    ]);

    let generated = buildTailoredCv({
      standardCountry: parsed.data.standardCountry as CvCountryStandard,
      mode: parsed.data.mode,
      templateId: parsed.data.templateId as CvTemplateId | undefined,
      cvLanguage: parsed.data.cvLanguage as CvLanguageCode | undefined,
      autoOptimize: parsed.data.autoOptimize,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      location: parsed.data.location,
      headline: parsed.data.headline,
      summary: parsed.data.summary,
      experiences: parsed.data.experiences,
      education: parsed.data.education,
      skills: parsed.data.skills,
      certifications: parsed.data.certifications,
      languages: parsed.data.languages,
      programMeta: parsed.data.programMeta,
      targetJob,
      targetProgram,
    });

    if (parsed.data.saveAndUnlockExport) {
      const unlockedFingerprint = computeCvUnlockFingerprint({
        standardCountry: parsed.data.standardCountry,
        mode: parsed.data.mode,
        templateId: generated.appliedTemplateId,
        targetJobId: parsed.data.targetJobId,
        targetProgramSlug: parsed.data.targetProgramSlug,
        cvLanguage: generated.language,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        location: parsed.data.location,
        headline: parsed.data.headline,
        summary: parsed.data.summary,
        experiences: parsed.data.experiences,
        education: parsed.data.education,
        skills: parsed.data.skills,
        certifications: parsed.data.certifications,
        languages: parsed.data.languages,
        programMeta: parsed.data.programMeta,
      });

      const alreadyUnlockedFps = await getUnlockedCvFingerprintsFromCookie();
      const allowAdminBypass = parsed.data.adminBypass === true;
      let entitlement: {
        allowed: boolean;
        remainingCredits: number | null;
        userId: string | null;
        usedAdminBypass?: boolean;
      };

      if (alreadyUnlockedFps.includes(unlockedFingerprint)) {
        const viewer = await resolveViewerEntitlements().catch(() => null);
        entitlement = {
          allowed: true,
          remainingCredits: viewer?.cvCreditsRemaining ?? 0,
          userId: viewer?.user?.id ?? null,
        };
      } else {
        entitlement = await consumeCvExportEntitlement({ allowAdminBypass });
      }

      if (!entitlement.allowed) {
        return apiError(
          "PAYMENT_REQUIRED",
          "Finalisez votre paiement (CV Unique, Pass CV Pro ou Abonnement) pour supprimer le filigrane et télécharger votre CV PDF complet.",
          402
        );
      }

      if (!entitlement.usedAdminBypass) {
        await appendUnlockedCvFingerprintCookie(unlockedFingerprint);
      }

      if (parsed.data.autoOptimize !== false) {
        const llmPatch = await tryOptionalLlmPolish({
          generated,
          targetTitle: targetJob?.title ?? targetProgram?.name ?? null,
          countryLabel: parsed.data.standardCountry,
          lang: generated.language,
        });
        if (llmPatch) {
          generated = { ...generated, ...llmPatch };
        }
      }

      const nowIso = new Date().toISOString();
      const profile: CvProfileRecord = {
        id: `cv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: entitlement.userId,
        title: targetJob
          ? `CV ${parsed.data.standardCountry.toUpperCase()} · ${targetJob.title}`
          : targetProgram
            ? `CV ${parsed.data.standardCountry.toUpperCase()} · ${targetProgram.name}`
            : `CV Format ${parsed.data.standardCountry.toUpperCase()}`,
        standardCountry: parsed.data.standardCountry,
        targetJobId: targetJob?.id ?? null,
        targetJobTitle: targetJob?.title ?? targetProgram?.name ?? null,
        atsScore: generated.atsScore,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        location: parsed.data.location,
        headline: generated.optimizedHeadline,
        summary: generated.optimizedSummary,
        experiences: generated.optimizedExperiences,
        education: parsed.data.education,
        skills: generated.prioritizedSkills,
        languages: parsed.data.languages,
        coverLetter: generated.coverLetter,
        isPaidExport: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      if (entitlement.userId) {
        await saveCvProfile(profile);
      }

      await recordServerAnalyticsEvent({
        request,
        eventName: "cv_generated",
        category: "cv",
        userId: entitlement.userId,
        metadata: {
          standardCountry: parsed.data.standardCountry,
          mode: parsed.data.mode || "free",
          atsScore: generated.atsScore,
          isPaidExport: true,
        },
      });

      return apiSuccess({
        profile,
        analysis: {
          atsScore: generated.atsScore,
          matchedKeywords: generated.matchedKeywords,
          missingKeywords: generated.missingKeywords,
          standardTips: generated.standardTips,
          improvements: generated.improvements,
          complianceChecks: generated.complianceChecks,
          appliedTemplateId: generated.appliedTemplateId,
          language: generated.language,
        },
        remainingCredits: entitlement.remainingCredits,
        unlockedFingerprint: entitlement.usedAdminBypass ? null : unlockedFingerprint,
        usedAdminBypass: Boolean(entitlement.usedAdminBypass),
      });
    }

    const nowIso = new Date().toISOString();
    const previewCoverLetter =
      generated.coverLetter.length > 180
        ? `${generated.coverLetter.slice(0, 180)}...`
        : generated.coverLetter;

    const previewProfile: CvProfileRecord = {
      id: `cv-preview-${Date.now()}`,
      userId: null,
      title: targetJob
        ? `CV ${parsed.data.standardCountry.toUpperCase()} · ${targetJob.title}`
        : targetProgram
          ? `CV ${parsed.data.standardCountry.toUpperCase()} · ${targetProgram.name}`
          : `CV Format ${parsed.data.standardCountry.toUpperCase()}`,
      standardCountry: parsed.data.standardCountry,
      targetJobId: targetJob?.id ?? null,
      targetJobTitle: targetJob?.title ?? targetProgram?.name ?? null,
      atsScore: generated.atsScore,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      location: parsed.data.location,
      headline: generated.optimizedHeadline,
      summary: generated.optimizedSummary,
      experiences: generated.optimizedExperiences,
      education: parsed.data.education,
      skills: generated.prioritizedSkills,
      languages: parsed.data.languages,
      coverLetter: previewCoverLetter,
      isPaidExport: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await recordServerAnalyticsEvent({
      request,
      eventName: "cv_preview",
      category: "cv",
      metadata: {
        standardCountry: parsed.data.standardCountry,
        mode: parsed.data.mode || "free",
        atsScore: generated.atsScore,
        isPaidExport: false,
      },
    });

    return apiSuccess({
      profile: previewProfile,
      analysis: {
        atsScore: generated.atsScore,
        matchedKeywords: generated.matchedKeywords,
        missingKeywords: generated.missingKeywords,
        standardTips: generated.standardTips,
        improvements: generated.improvements,
        complianceChecks: generated.complianceChecks,
        appliedTemplateId: generated.appliedTemplateId,
        language: generated.language,
      },
      remainingCredits: null,
    });
  } catch {
    return apiError("INTERNAL_ERROR", "Erreur lors de la génération du CV.", 500);
  }
}
