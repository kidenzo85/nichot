import { z } from "zod";
import {
  bindOrderCvProfile,
  getCvProfileById,
  getJobBySlugOrId,
  getProgramBySlug,
  incrementCvProfileRevisionIfAllowed,
  lockCvProfile,
  saveCvProfile,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { buildTailoredCv, type GeneratedCvOutput } from "@/lib/cv-engine";
import {
  CV_SINGLE_MAX_REVISIONS,
  CV_SINGLE_REVISION_WINDOW_MS,
  computeCvIdentitySignature,
  computeCvUnlockFingerprint,
} from "@/lib/cv-fingerprint";
import {
  appendUnlockedCvFingerprintCookie,
  canViewerAccessCvProfile,
  consumeCvExportEntitlement,
  getUnlockedCvFingerprintsFromCookie,
  resolveViewerEntitlements,
  resolveViewerSavedCvs,
} from "@/lib/entitlements";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";
import type {
  CvAccentColorId,
  CvCountryStandard,
  CvExperienceItem,
  CvLanguageCode,
  CvPageCountTarget,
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
  accentColor: z
    .enum(["navy", "emerald", "royal", "burgundy", "slate"])
    .optional(),
  targetPages: z.union([z.literal(1), z.literal(2)]).optional(),
  showReferencesFooter: z.boolean().optional(),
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
  cvProfileId: z.string().optional(),
  receiptToken: z.string().optional(),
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

      const identitySignature = computeCvIdentitySignature({
        standardCountry: parsed.data.standardCountry,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
      });

      const allowAdminBypass = parsed.data.adminBypass === true;
      const [alreadyUnlockedFps, viewer, savedState] = await Promise.all([
        getUnlockedCvFingerprintsFromCookie(),
        resolveViewerEntitlements().catch(() => null),
        resolveViewerSavedCvs({ receiptToken: parsed.data.receiptToken }).catch(() => ({
          cvs: [] as CvProfileRecord[],
          receiptOrder: null,
          receiptCvId: null,
        })),
      ]);

      const requestedProfile = parsed.data.cvProfileId
        ? await getCvProfileById(parsed.data.cvProfileId).catch(() => null)
        : null;
      const requestedAccess = requestedProfile
        ? await canViewerAccessCvProfile(requestedProfile, {
            receiptToken: parsed.data.receiptToken,
            allowAdminBypass,
          }).catch(() => ({ allowed: false, order: null, usedAdminBypass: false }))
        : { allowed: false, order: null, usedAdminBypass: false };

      const matchesSavedProfileFp = (cv: CvProfileRecord): boolean => {
        if (cv.fingerprint === unlockedFingerprint) return true;
        return (
          computeCvUnlockFingerprint({
            standardCountry: cv.standardCountry,
            mode: cv.mode,
            templateId: cv.templateId,
            targetJobId: cv.targetJobId,
            targetProgramSlug: cv.targetProgramSlug,
            cvLanguage: cv.cvLanguage,
            fullName: cv.fullName,
            email: cv.email,
            phone: cv.phone,
            location: cv.location,
            headline: cv.headline,
            summary: cv.summary,
            experiences: cv.experiences,
            education: cv.education,
            skills: cv.skills,
            certifications: cv.certifications,
            languages: cv.languages,
            programMeta: cv.programMeta,
          }) === unlockedFingerprint
        );
      };

      const cvExportFree = Boolean(viewer?.freeActions.cv_export);

      const matchedExistingByFp =
        (requestedAccess.allowed && requestedProfile && matchesSavedProfileFp(requestedProfile)
          ? requestedProfile
          : null) ??
        savedState.cvs.find(matchesSavedProfileFp) ??
        null;

      if (matchedExistingByFp && !requestedAccess.usedAdminBypass && !cvExportFree) {
        await appendUnlockedCvFingerprintCookie(unlockedFingerprint);
        const revisionsUsed = matchedExistingByFp.revisionsUsed ?? 0;
        const isLocked = Boolean(matchedExistingByFp.isLocked);
        return apiSuccess({
          profile: matchedExistingByFp,
          cvProfileId: matchedExistingByFp.id,
          pdfDownloadUrl: `/api/v1/cv/pdf?cvId=${encodeURIComponent(matchedExistingByFp.id)}`,
          analysis: {
            atsScore: matchedExistingByFp.atsScore,
            matchedKeywords: generated.matchedKeywords,
            missingKeywords: generated.missingKeywords,
            standardTips: generated.standardTips,
            improvements: generated.improvements,
            complianceChecks: generated.complianceChecks,
            appliedTemplateId: matchedExistingByFp.templateId ?? generated.appliedTemplateId,
            language: matchedExistingByFp.cvLanguage ?? generated.language,
          },
          remainingCredits: viewer?.cvCreditsRemaining ?? 0,
          unlockedFingerprint,
          usedAdminBypass: false,
          revisionsUsed,
          revisionsRemaining: isLocked ? 0 : Math.max(0, CV_SINGLE_MAX_REVISIONS - revisionsUsed),
          isLocked,
        });
      }

      if (
        requestedProfile &&
        requestedAccess.allowed &&
        !requestedAccess.usedAdminBypass &&
        !viewer?.hasAllAccessPass &&
        !cvExportFree
      ) {
        const anchorIso = requestedAccess.order?.paidAt ?? requestedProfile.createdAt;
        const withinWindow =
          Date.now() - new Date(anchorIso).getTime() <= CV_SINGLE_REVISION_WINDOW_MS;
        const sameIdentity =
          !requestedProfile.identitySignature ||
          requestedProfile.identitySignature === identitySignature;

        if (sameIdentity && withinWindow && !requestedProfile.isLocked) {
          const revised = await incrementCvProfileRevisionIfAllowed({
            id: requestedProfile.id,
            maxRevisions: CV_SINGLE_MAX_REVISIONS,
            expectedIdentitySignature: identitySignature,
            patch: {
              title: targetJob
                ? `CV ${parsed.data.standardCountry.toUpperCase()} · ${targetJob.title}`
                : targetProgram
                  ? `CV ${parsed.data.standardCountry.toUpperCase()} · ${targetProgram.name}`
                  : `CV Format ${parsed.data.standardCountry.toUpperCase()}`,
              mode: parsed.data.mode ?? "free",
              templateId: generated.appliedTemplateId,
              accentColor: (parsed.data.accentColor ?? "navy") as CvAccentColorId,
              cvLanguage: generated.language,
              targetPages: (parsed.data.targetPages ?? 1) as CvPageCountTarget,
              targetJobId: targetJob?.id ?? null,
              targetJobTitle: targetJob?.title ?? targetProgram?.name ?? null,
              targetProgramSlug: targetProgram?.slug ?? null,
              atsScore: generated.atsScore,
              location: parsed.data.location,
              headline: generated.optimizedHeadline,
              summary: generated.optimizedSummary,
              experiences: generated.optimizedExperiences,
              education: parsed.data.education,
              skills: generated.prioritizedSkills,
              certifications: parsed.data.certifications ?? [],
              languages: parsed.data.languages,
              programMeta: parsed.data.programMeta,
              showReferencesFooter: parsed.data.showReferencesFooter ?? true,
              coverLetter: generated.coverLetter,
              fingerprint: unlockedFingerprint,
            },
          });

          if (revised) {
            await appendUnlockedCvFingerprintCookie(unlockedFingerprint);
            const revisionsUsed = revised.revisionsUsed ?? 0;
            return apiSuccess({
              profile: revised,
              cvProfileId: revised.id,
              pdfDownloadUrl: `/api/v1/cv/pdf?cvId=${encodeURIComponent(revised.id)}`,
              analysis: {
                atsScore: revised.atsScore,
                matchedKeywords: generated.matchedKeywords,
                missingKeywords: generated.missingKeywords,
                standardTips: generated.standardTips,
                improvements: generated.improvements,
                complianceChecks: generated.complianceChecks,
                appliedTemplateId: revised.templateId ?? generated.appliedTemplateId,
                language: revised.cvLanguage ?? generated.language,
              },
              remainingCredits: viewer?.cvCreditsRemaining ?? 0,
              unlockedFingerprint,
              usedAdminBypass: false,
              revisionsUsed,
              revisionsRemaining: revised.isLocked
                ? 0
                : Math.max(0, CV_SINGLE_MAX_REVISIONS - revisionsUsed),
              isLocked: Boolean(revised.isLocked),
            });
          }
        } else if (!withinWindow && !requestedProfile.isLocked) {
          await lockCvProfile(requestedProfile.id).catch(() => undefined);
        }
      }

      let entitlement: {
        allowed: boolean;
        remainingCredits: number | null;
        userId: string | null;
        usedAdminBypass?: boolean;
        usedFreeAction?: boolean;
        orderId?: string | null;
        productType?: string | null;
        guestAccessHash?: string | null;
      };

      if (!cvExportFree && alreadyUnlockedFps.includes(unlockedFingerprint)) {
        entitlement = {
          allowed: true,
          remainingCredits: viewer?.cvCreditsRemaining ?? 0,
          userId: viewer?.user?.id ?? null,
          guestAccessHash: viewer?.guestAccessHashes[0] ?? null,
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
      const profileId = `cv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const profile: CvProfileRecord = {
        id: profileId,
        userId: entitlement.userId,
        orderId: entitlement.orderId ?? null,
        title: targetJob
          ? `CV ${parsed.data.standardCountry.toUpperCase()} · ${targetJob.title}`
          : targetProgram
            ? `CV ${parsed.data.standardCountry.toUpperCase()} · ${targetProgram.name}`
            : `CV Format ${parsed.data.standardCountry.toUpperCase()}`,
        standardCountry: parsed.data.standardCountry,
        mode: parsed.data.mode ?? "free",
        templateId: generated.appliedTemplateId,
        accentColor: (parsed.data.accentColor ?? "navy") as CvAccentColorId,
        cvLanguage: generated.language,
        targetPages: (parsed.data.targetPages ?? 1) as CvPageCountTarget,
        targetJobId: targetJob?.id ?? null,
        targetJobTitle: targetJob?.title ?? targetProgram?.name ?? null,
        targetProgramSlug: targetProgram?.slug ?? null,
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
        certifications: parsed.data.certifications ?? [],
        languages: parsed.data.languages,
        programMeta: parsed.data.programMeta,
        showReferencesFooter: parsed.data.showReferencesFooter ?? true,
        coverLetter: generated.coverLetter,
        isPaidExport: true,
        fingerprint: unlockedFingerprint,
        identitySignature,
        guestAccessHash: entitlement.guestAccessHash ?? null,
        revisionsUsed: 0,
        isLocked: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      if (!entitlement.usedAdminBypass) {
        await saveCvProfile(profile);
        if (entitlement.orderId) {
          await bindOrderCvProfile({
            orderId: entitlement.orderId,
            cvProfileId: profile.id,
          });
        }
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
          ...(entitlement.usedFreeAction ? { freeAction: true } : {}),
        },
      });

      return apiSuccess({
        profile,
        cvProfileId: entitlement.usedAdminBypass ? null : profile.id,
        pdfDownloadUrl: entitlement.usedAdminBypass
          ? null
          : `/api/v1/cv/pdf?cvId=${encodeURIComponent(profile.id)}`,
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
        usedFreeAction: Boolean(entitlement.usedFreeAction),
        revisionsUsed: 0,
        revisionsRemaining: CV_SINGLE_MAX_REVISIONS,
        isLocked: false,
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
