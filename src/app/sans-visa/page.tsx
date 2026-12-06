import type { Metadata } from "next";
import { PASSPORT_MOBILITY_PROFILES } from "@/db/seed-passports";
import { detectVisitorCountryFromServer, getVisitorCountryOption } from "@/lib/geo";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { VisaFreeExplorerClient } from "@/components/visa-free-explorer-client";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Où voyager sans visa ou avec visa à l'arrivée en 2026 (par passeport)",
  description:
    "Découvrez selon votre passeport (Cameroun, Gabon, Côte d'Ivoire, Sénégal, RD Congo, Bénin, France) les pays accessibles sans visa (billet direct) et avec visa à l'arrivée.",
};

export default async function VisaFreePage({
  searchParams,
}: {
  searchParams: Promise<{ geo?: string }>;
}) {
  const sp = await searchParams;
  const detected = await detectVisitorCountryFromServer(sp.geo);
  const visitorOption = getVisitorCountryOption(detected.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Quels pays sont accessibles sans visa avec un passeport camerounais ou gabonais ?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Les détenteurs de passeports camerounais et gabonais voyagent sans visa dans l'espace CEMAC, au Bénin et au Rwanda. Le passeport gabonais ajoute notamment le Maroc, l'Afrique du Sud et l'Île Maurice, tandis que le passeport camerounais accède aussi sans visa au Sénégal, à la Côte d'Ivoire et aux Philippines.",
        },
      },
    ],
  };

  return (
    <div className="space-y-8">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[{ label: "Accueil", href: "/" }, { label: "Pays sans visa" }]}
      />

      <header className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
          ✈️ Bonus Mobilité · Billet direct ou visa à l&apos;arrivée
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          Où partir sans visa ou avec visa à l&apos;arrivée selon ton passeport
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Liste pratique des destinations où il suffit de prendre ton billet d&apos;avion (sans
          visa préalable) ou de récupérer ton visa à l&apos;arrivée / en ligne.
        </p>
      </header>

      <VisaFreeExplorerClient
        profiles={PASSPORT_MOBILITY_PROFILES}
        initialPassportSlug={visitorOption.passportSlug}
      />
    </div>
  );
}
