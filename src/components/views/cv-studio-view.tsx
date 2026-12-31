import {
  getPlatformPricingConfig,
  listCountries,
  listJobs,
  listPrograms,
} from "@/db/repository";
import { DEFAULT_PLATFORM_PRICING } from "@/lib/pricing-defaults";
import { isPremiumActionFree } from "@/lib/premium-actions";
import { detectVisitorCountryFromServer } from "@/lib/geo";
import { resolveCountryStandard } from "@/lib/cv-standards";
import { computeCvUnlockFingerprint } from "@/lib/cv-fingerprint";
import {
  getUnlockedCvFingerprintsFromCookie,
  resolveViewerEntitlements,
  resolveViewerSavedCvs,
} from "@/lib/entitlements";
import type { Locale } from "@/lib/i18n/config";
import {
  localizeCountries,
  localizeJobs,
  localizePrograms,
} from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CvStudioClient } from "@/components/cv-studio-client";
import { JsonLd } from "@/components/json-ld";
import type { CvCountryStandard, CvMode, CvProfileRecord } from "@/types/domain";

export async function CvStudioView({
  locale,
  standard,
  country,
  jobId,
  program,
  profession,
  mode,
  cvId,
  receipt,
}: {
  locale: Locale;
  standard?: string;
  country?: string;
  jobId?: string;
  program?: string;
  profession?: string;
  mode?: string;
  cvId?: string;
  receipt?: string;
}) {
  const isEn = locale === "en";

  const [
    rawJobs,
    rawPrograms,
    rawCountries,
    entitlements,
    unlockedFingerprints,
    savedState,
    detectedVisitor,
    pricing,
  ] = await Promise.all([
    listJobs(),
    listPrograms(),
    listCountries(),
    resolveViewerEntitlements().catch(() => null),
    getUnlockedCvFingerprintsFromCookie().catch(() => [] as string[]),
    resolveViewerSavedCvs({ receiptToken: receipt ?? null }).catch(() => ({
      cvs: [] as CvProfileRecord[],
      receiptOrder: null,
      receiptCvId: null,
    })),
    detectVisitorCountryFromServer().catch(() => ({
      slug: "cameroun",
      source: "default" as const,
    })),
    getPlatformPricingConfig().catch(() => DEFAULT_PLATFORM_PRICING),
  ]);

  const jobs = localizeJobs(rawJobs, locale);
  const programs = localizePrograms(rawPrograms, locale);
  const countries = localizeCountries(rawCountries, locale);

  const mergedFingerprints = Array.from(
    new Set([
      ...unlockedFingerprints,
      ...savedState.cvs.flatMap((c) => {
        const storedFp =
          typeof c.fingerprint === "string" && c.fingerprint.length > 0 ? [c.fingerprint] : [];
        const profileFp = c.isPaidExport
          ? [
              computeCvUnlockFingerprint({
                standardCountry: c.standardCountry,
                mode: c.mode,
                templateId: c.templateId,
                targetJobId: c.targetJobId,
                targetProgramSlug: c.targetProgramSlug,
                cvLanguage: c.cvLanguage,
                fullName: c.fullName,
                email: c.email,
                phone: c.phone,
                location: c.location,
                headline: c.headline,
                summary: c.summary,
                experiences: c.experiences,
                education: c.education,
                skills: c.skills,
                certifications: c.certifications,
                languages: c.languages,
                programMeta: c.programMeta,
              }),
            ]
          : [];
        return [...storedFp, ...profileFp];
      }),
    ])
  );

  const userRecord = entitlements?.user ?? null;
  const initialUser = userRecord
    ? {
        fullName: userRecord.fullName,
        email: userRecord.email,
        profession: userRecord.profession,
        targetCountry: userRecord.targetCountry,
        originCountry: userRecord.originCountry,
        languages: userRecord.languages,
      }
    : null;
  const initialAccess = {
    canExportCv: Boolean(entitlements?.canExportCv),
    hasAllAccessPass: Boolean(entitlements?.hasAllAccessPass),
    cvCredits: entitlements?.cvCreditsRemaining ?? 0,
    isLoggedIn: Boolean(userRecord),
    isAdmin: Boolean(entitlements?.isAdmin),
    cvExportFree: isPremiumActionFree(pricing, "cv_export"),
    unlockedFingerprints: mergedFingerprints,
  };

  const matchedJob = jobId
    ? jobs.find((j) => j.id === jobId || j.slug === jobId) ?? null
    : null;
  const matchedProgram = program
    ? programs.find((p) => p.slug === program || p.id === program) ?? null
    : null;

  let initialMode: CvMode = "free";
  if (matchedJob || mode === "job") {
    initialMode = "job";
  } else if (matchedProgram || mode === "program") {
    initialMode = "program";
  }

  let initialStandard: CvCountryStandard = resolveCountryStandard(detectedVisitor.slug);
  if (matchedJob) {
    initialStandard = resolveCountryStandard(matchedJob.countrySlug);
  } else if (matchedProgram) {
    initialStandard = resolveCountryStandard(matchedProgram.countrySlug);
  } else if (standard || country) {
    initialStandard = resolveCountryStandard(standard || country);
  }

  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("cvStudio", locale)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: isEn
          ? "Nichot Multi-Country ATS Resume Studio"
          : "Studio CV ATS Multi-Pays Nichot",
        applicationCategory: "BusinessApplication",
        operatingSystem: "All",
        inLanguage: locale,
        url: pageUrl,
        description: isEn
          ? `Free ATS resume builder and cover letter generator compliant with ${countries.length} country standards including Canada without photo, US Letter, UK, EU Europass, and Germany Lebenslauf.`
          : `Générateur gratuit de CV ATS et lettre d'accompagnement conforme aux normes de ${countries.length} pays dont le format Canada sans photo, Europass UE, UK et Lebenslauf.`,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: isEn ? "Home" : "Accueil",
            item: isEn ? `${siteUrl}/en` : siteUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: isEn ? "Resume Studio" : "Studio CV",
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div>
      <JsonLd data={jsonLd} />
      <div className="no-print">
        <PageBreadcrumb
          backHref={localizedHref("home", locale)}
          backLabel={isEn ? "<- Back to home" : "<- Retour à l'accueil"}
          items={[
            { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
            { label: isEn ? "Resume Studio" : "Studio CV" },
          ]}
        />

        <header className="mb-8">
          <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
            {isEn
              ? "Build a winning resume, free-style or targeted"
              : "Créer un CV parfait, libre ou ciblé"}
          </h1>
          <p className="mt-2 max-w-3xl text-base text-slate-600">
            {isEn
              ? "Pick a modern template for open applications, or switch to Job / Immigration Program mode to enforce official destination rules and ATS keywords."
              : "Choisis un modèle moderne pour une candidature libre, ou active le mode Offre / Programme pour appliquer automatiquement le format officiel et les mots-clés attendus."}
          </p>
        </header>
      </div>

      <CvStudioClient
        jobs={jobs}
        programs={programs}
        countries={countries}
        initialMode={initialMode}
        initialStandard={initialStandard}
        initialJobId={matchedJob?.id ?? jobId ?? null}
        initialProgramSlug={matchedProgram?.slug ?? program ?? null}
        initialProfession={profession ?? null}
        initialUser={initialUser}
        initialAccess={initialAccess}
        initialSavedCvs={savedState.cvs}
        initialActiveCvId={cvId ?? savedState.receiptCvId ?? null}
        initialReceiptToken={savedState.receiptOrder ? receipt ?? null : null}
        pricing={pricing}
      />
    </div>
  );
}
