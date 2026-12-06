import type { Metadata } from "next";
import { listCountries, listMultinationalAlerts } from "@/db/repository";
import {
  detectVisitorCountryFromServer,
  getVisitorCountryOption,
  prioritizeByVisitorCountry,
} from "@/lib/geo";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { MultinationalsExplorerClient } from "@/components/multinationals-explorer-client";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Multinationales qui s'installent & Grands Recrutements 2026",
  description:
    "Veille exclusive sur les nouvelles usines, datacenters, ports et multinationales qui s'implantent : nombre de postes prévus et profils exacts recherchés.",
};

export default async function MultinationalsPage({
  searchParams,
}: {
  searchParams: Promise<{ geo?: string }>;
}) {
  const sp = await searchParams;
  const [alerts, countries, detected] = await Promise.all([
    listMultinationalAlerts(),
    listCountries(),
    detectVisitorCountryFromServer(sp.geo),
  ]);

  const visitorOption = getVisitorCountryOption(detected.slug);
  const prioritizedAlerts = prioritizeByVisitorCountry(
    alerts,
    detected.slug,
    (a) => a.targetCountrySlug
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Veille Multinationales et Grands Recrutements Nichot",
    itemListElement: prioritizedAlerts.map((a, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${a.companyName} (${a.city}) — ~${a.estimatedJobsCount} recrutements`,
    })),
  };

  return (
    <div className="space-y-8">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[
          { label: "Accueil", href: "/" },
          { label: "Multinationales & Grands Recrutements" },
        ]}
      />

      <header className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
          🏢 Veille Exclusive · {visitorOption.flagEmoji} Priorité : {visitorOption.name}
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          Multinationales qui s&apos;installent et grands recrutements annoncés
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Anticipe les vagues d&apos;embauche avant tout le monde : découvre les groupes qui
          investissent, le nombre de postes prévus et les spécialités exactes recherchées.
        </p>
      </header>

      <MultinationalsExplorerClient
        alerts={prioritizedAlerts}
        countries={countries}
        visitorCountrySlug={detected.slug}
      />
    </div>
  );
}
