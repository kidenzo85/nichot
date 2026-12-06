import type { Metadata } from "next";
import { listCountries, listPrograms } from "@/db/repository";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CountryCatalogClient } from "@/components/country-catalog-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pays ouverts à l'immigration et Programmes de travail 2026",
  description:
    "Explorez tous les pays ouverts à l'immigration (Canada, Lituanie, France, Allemagne, Chine, Russie, États-Unis, Cameroun) et comparez leurs programmes officiels.",
};

export default async function CountriesPage() {
  const [countries, programs] = await Promise.all([listCountries(), listPrograms()]);

  return (
    <div>
      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[{ label: "Accueil", href: "/" }, { label: "Pays & Programmes" }]}
      />

      <header className="mb-8">
        <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          Pays ouverts au travail et à l&apos;immigration
        </h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600">
          Choisis une région ou recherche un pays pour consulter ses programmes officiels, ses
          délais, le format de CV attendu et les offres d&apos;emploi ouvertes.
        </p>
      </header>

      <CountryCatalogClient countries={countries} programs={programs} />
    </div>
  );
}
