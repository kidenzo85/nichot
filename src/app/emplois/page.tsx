import type { Metadata } from "next";
import { listCountries, listJobs } from "@/db/repository";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { JobsExplorerClient } from "@/components/jobs-explorer-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Offres d'emploi internationales avec Visa & Emplois locaux 2026",
  description:
    "Consultez les offres d'emploi ouvertes aux candidats internationaux (Canada, Lituanie, France, Allemagne, Chine, Russie) et les opportunités locales.",
};

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const [jobs, countries] = await Promise.all([listJobs(), listCountries()]);

  return (
    <div>
      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[{ label: "Accueil", href: "/" }, { label: "Offres d'emploi" }]}
      />

      <header className="mb-8">
        <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          Offres d&apos;emploi internationales et locales
        </h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600">
          Filtre par pays, par type de recrutement ou selon tes compétences, puis génère en 1 clic
          un CV optimisé pour l&apos;offre qui t&apos;intéresse.
        </p>
      </header>

      <JobsExplorerClient
        initialJobs={jobs}
        countries={countries}
        initialCountry={sp.country || "all"}
        initialQuery={sp.q || ""}
      />
    </div>
  );
}
