import type { Metadata } from "next";
import { listCountries, listPrograms } from "@/db/repository";
import { detectVisitorCountryFromServer, getVisitorCountryOption } from "@/lib/geo";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CostSimulatorClient } from "@/components/cost-simulator-client";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Simulateur de Coût d'Immigration & Voyage 2026 (FCFA, EUR, CAD)",
  description:
    "Calculez gratuitement à l'avance combien coûte réellement votre départ (frais de visa officiels, tests de langue, billet d'avion, preuve de fonds) par pays et taille de famille.",
};

export default async function CostSimulatorPage({
  searchParams,
}: {
  searchParams: Promise<{ program?: string; geo?: string }>;
}) {
  const sp = await searchParams;
  const [countries, programs, detected] = await Promise.all([
    listCountries(),
    listPrograms(),
    detectVisitorCountryFromServer(sp.geo),
  ]);

  const visitorOption = getVisitorCountryOption(detected.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Simulateur de coût d'immigration Nichot",
    applicationCategory: "FinanceApplication",
    operatingSystem: "All",
    description:
      "Calculateur transparent des coûts officiels de visa, tests, équivalences, billets d'avion et preuves de fonds par pays.",
  };

  return (
    <div className="space-y-8">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[{ label: "Accueil", href: "/" }, { label: "Simulateur de coûts" }]}
      />

      <header className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          🧮 Transparence totale · Zéro frais cachés
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          Combien va te coûter ton projet d&apos;immigration ?
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Simule en 10 secondes le budget réel (frais officiels, tests, billet d&apos;avion,
          preuve de fonds) avant de te lancer seul, et compare avec le coût d&apos;une agence.
        </p>
      </header>

      <CostSimulatorClient
        countries={countries}
        programs={programs}
        initialProgramSlug={sp.program}
        initialDepartureZone={visitorOption.departureZone}
      />
    </div>
  );
}
