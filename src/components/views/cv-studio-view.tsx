import { listJobs } from "@/db/repository";
import type { Locale } from "@/lib/i18n/config";
import { localizeJobs } from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CvStudioClient } from "@/components/cv-studio-client";
import type { CvCountryStandard } from "@/types/domain";

const VALID_STANDARDS: CvCountryStandard[] = [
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
];

export async function CvStudioView({
  locale,
  standard,
  jobId,
}: {
  locale: Locale;
  standard?: string;
  jobId?: string;
}) {
  const isEn = locale === "en";
  const rawJobs = await listJobs();
  const jobs = localizeJobs(rawJobs, locale);

  const initialStandard: CvCountryStandard = VALID_STANDARDS.includes(
    standard as CvCountryStandard
  )
    ? (standard as CvCountryStandard)
    : "canada";

  return (
    <div>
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
              ? "Build your resume tailored to any country or job offer"
              : "Fabriquer mon CV adapté au pays ou à une offre"}
          </h1>
          <p className="mt-2 max-w-3xl text-base text-slate-600">
            {isEn
              ? "Select a destination standard or a live job opening: Nichot calibrates formatting (no headshot in Canada/USA/UK, Europass in Lithuania), scores ATS compatibility, and drafts your cover letter."
              : "Choisis le pays ou sélectionne une offre d'emploi : Nichot ajuste la mise en page, le score ATS, tes mots-clés et génère ta lettre d'accompagnement."}
          </p>
        </header>
      </div>

      <CvStudioClient
        jobs={jobs}
        initialStandard={initialStandard}
        initialJobId={jobId ?? null}
      />
    </div>
  );
}
