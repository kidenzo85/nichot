import type { Metadata } from "next";
import { listCountries, listPrograms } from "@/db/repository";
import {
  detectVisitorCountryFromServer,
  getVisitorCountryOption,
  prioritizeByVisitorCountry,
} from "@/lib/geo";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CountryCatalogClient } from "@/components/country-catalog-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pays ouverts à l'immigration et Programmes de travail 2026",
  description:
    "Explorez tous les pays ouverts à l'immigration (Canada, Australie, Royaume-Uni, Portugal, Nouvelle-Zélande, Dubaï, Lituanie, France, Allemagne, Chine, Russie) et les marchés locaux.",
};

export default async function CountriesPage({
  searchParams,
}: {
  searchParams: Promise<{ geo?: string }>;
}) {
  const sp = await searchParams;
  const [countries, programs, detected] = await Promise.all([
    listCountries(),
    listPrograms(),
    detectVisitorCountryFromServer(sp.geo),
  ]);

  const visitorOption = getVisitorCountryOption(detected.slug);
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
        items={[{ label: "Accueil", href: "/" }, { label: "Pays & Programmes" }]}
      />

      <header className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          📍 Pays détecté : {visitorOption.flagEmoji} {visitorOption.name} (modifiez en haut si besoin)
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          Pays ouverts au travail et à l&apos;immigration
        </h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600">
          Choisis une région ou recherche un pays pour consulter ses programmes officiels, ses
          délais, le format de CV attendu et les offres d&apos;emploi ouvertes.
        </p>
      </header>

      <CountryCatalogClient
        countries={prioritizedCountries}
        programs={programs}
        visitorCountrySlug={detected.slug}
      />
    </div>
  );
}
