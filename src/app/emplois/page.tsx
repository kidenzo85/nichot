import type { Metadata } from "next";
import { listCountries, listJobs } from "@/db/repository";
import {
  detectVisitorCountryFromServer,
  getVisitorCountryOption,
  prioritizeByVisitorCountry,
} from "@/lib/geo";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { JobsExplorerClient } from "@/components/jobs-explorer-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Offres d'emploi internationales avec Visa & Emplois locaux 2026",
  description:
    "Consultez les offres d'emploi ouvertes aux candidats internationaux (Canada, Australie, Royaume-Uni, Portugal, Lituanie, France, Dubaï, Chine, Russie) et les opportunités locales.",
};

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; q?: string; geo?: string }>;
}) {
  const sp = await searchParams;
  const [jobs, countries, detected] = await Promise.all([
    listJobs(),
    listCountries(),
    detectVisitorCountryFromServer(sp.geo),
  ]);

  const visitorOption = getVisitorCountryOption(detected.slug);
  const prioritizedJobs = prioritizeByVisitorCountry(
    jobs,
    detected.slug,
    (j) => j.countrySlug
  );
  const prioritizedCountries = prioritizeByVisitorCountry(
    countries,
    detected.slug,
    (c) => c.slug
  );

  return (
    <div>
      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[{ label: "Accueil", href: "/" }, { label: "Offres d'emploi" }]}
      />

      <header className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          📍 Offres locales priorisées pour : {visitorOption.flagEmoji} {visitorOption.name}
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          Offres d&apos;emploi internationales et locales
        </h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600">
          Filtre par pays, par type de recrutement ou selon tes compétences, puis génère en 1 clic
          un CV optimisé pour l&apos;offre qui t&apos;intéresse.
        </p>
      </header>

      <JobsExplorerClient
        initialJobs={prioritizedJobs}
        countries={prioritizedCountries}
        initialCountry={sp.country || "all"}
        initialQuery={sp.q || ""}
      />
    </div>
  );
}
