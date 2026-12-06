import type { Metadata } from "next";
import { listJobs } from "@/db/repository";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CvStudioClient } from "@/components/cv-studio-client";
import type { CvCountryStandard } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio CV Multi-Pays & Ciblé Offre (Canada, Lituanie, France, Cameroun)",
  description:
    "Générez gratuitement un CV conforme aux normes de chaque pays (Canada ATS, Europass Lituanie, France, Cameroun, Chine, Russie) ou adapté mot pour mot à une offre d'emploi.",
};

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

export default async function CvStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ standard?: string; jobId?: string }>;
}) {
  const sp = await searchParams;
  const jobs = await listJobs();

  const initialStandard: CvCountryStandard = VALID_STANDARDS.includes(
    sp.standard as CvCountryStandard
  )
    ? (sp.standard as CvCountryStandard)
    : "canada";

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
            Fabriquer mon CV adapté au pays ou à une offre
          </h1>
          <p className="mt-2 max-w-3xl text-base text-slate-600">
            Choisis le pays ou sélectionne une offre d&apos;emploi : Nichot ajuste la mise en
            page, le score ATS, tes mots-clés et génère ta lettre d&apos;accompagnement.
          </p>
        </header>
      </div>

      <CvStudioClient
        jobs={jobs}
        initialStandard={initialStandard}
        initialJobId={sp.jobId ?? null}
      />
    </div>
  );
}
