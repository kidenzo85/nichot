import type { Metadata } from "next";
import {
  getUserById,
  listCountries,
  listJobs,
  listPrograms,
} from "@/db/repository";
import { getCurrentSession } from "@/lib/auth";
import { detectVisitorCountryFromServer } from "@/lib/geo";
import { resolveCountryStandard } from "@/lib/cv-standards";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CvStudioClient } from "@/components/cv-studio-client";
import type { CvCountryStandard, CvMode } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio CV Multi-Pays, Programmes & Modèles Modernes",
  description:
    "Créez un CV moderne librement par pays ou générez un CV strictement conforme aux normes officielles (Canada Entrée Express, Europass UE, Allemagne Lebenslauf, UK, Australie, Chine, Russie, Cameroun, Gabon).",
};

export default async function CvStudioPage({
  searchParams,
}: {
  searchParams: Promise<{
    standard?: string;
    country?: string;
    jobId?: string;
    program?: string;
    profession?: string;
    mode?: string;
  }>;
}) {
  const sp = await searchParams;
  const [jobs, programs, countries, session, detectedVisitor] = await Promise.all([
    listJobs(),
    listPrograms(),
    listCountries(),
    getCurrentSession().catch(() => null),
    detectVisitorCountryFromServer().catch(() => ({
      slug: "cameroun",
      source: "default" as const,
    })),
  ]);

  const userRecord = session ? await getUserById(session.userId).catch(() => null) : null;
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

  const matchedJob = sp.jobId
    ? jobs.find((j) => j.id === sp.jobId || j.slug === sp.jobId) ?? null
    : null;
  const matchedProgram = sp.program
    ? programs.find((p) => p.slug === sp.program || p.id === sp.program) ?? null
    : null;

  let initialMode: CvMode = "free";
  if (matchedJob || sp.mode === "job") {
    initialMode = "job";
  } else if (matchedProgram || sp.mode === "program") {
    initialMode = "program";
  }

  let initialStandard: CvCountryStandard = resolveCountryStandard(detectedVisitor.slug);
  if (matchedJob) {
    initialStandard = resolveCountryStandard(matchedJob.countrySlug);
  } else if (matchedProgram) {
    initialStandard = resolveCountryStandard(matchedProgram.countrySlug);
  } else if (sp.standard || sp.country) {
    initialStandard = resolveCountryStandard(sp.standard || sp.country);
  }

  return (
    <div>
      <div className="no-print">
        <PageBreadcrumb
          backHref="/"
          backLabel="← Retour à l'accueil"
          items={[{ label: "Accueil", href: "/" }, { label: "Studio CV" }]}
        />

        <header className="mb-8">
          <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
            Créer un CV parfait, libre ou ciblé
          </h1>
          <p className="mt-2 max-w-3xl text-base text-slate-600">
            Choisis un modèle moderne pour une candidature libre, ou active le mode Offre /
            Programme pour appliquer automatiquement le format officiel et les mots-clés attendus.
          </p>
        </header>
      </div>

      <CvStudioClient
        jobs={jobs}
        programs={programs}
        countries={countries}
        initialMode={initialMode}
        initialStandard={initialStandard}
        initialJobId={matchedJob?.id ?? sp.jobId ?? null}
        initialProgramSlug={matchedProgram?.slug ?? sp.program ?? null}
        initialProfession={sp.profession ?? null}
        initialUser={initialUser}
      />
    </div>
  );
}
