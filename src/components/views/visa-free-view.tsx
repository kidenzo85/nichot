import { PASSPORT_MOBILITY_PROFILES } from "@/db/seed-passports";
import { detectVisitorCountryFromServer, getVisitorCountryOption } from "@/lib/geo";
import type { Locale } from "@/lib/i18n/config";
import { getLocalizedCountryLabel, localizePassports } from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { VisaFreeExplorerClient } from "@/components/visa-free-explorer-client";
import { JsonLd } from "@/components/json-ld";

export async function VisaFreeView({
  locale,
  geo,
}: {
  locale: Locale;
  geo?: string;
}) {
  const isEn = locale === "en";
  const detected = await detectVisitorCountryFromServer(geo);
  const visitorOption = getVisitorCountryOption(detected.slug);
  const visitorLabel = getLocalizedCountryLabel(visitorOption, locale);
  const profiles = localizePassports(PASSPORT_MOBILITY_PROFILES, locale);
  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("visaFree", locale)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        inLanguage: locale,
        mainEntity: isEn
          ? [
              {
                "@type": "Question",
                name: "Which countries can Cameroonian or Gabonese passport holders visit visa-free in 2026?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Cameroonian and Gabonese passport holders enter CEMAC states, Benin, and Rwanda visa-free. Gabonese citizens add Morocco, South Africa, and Mauritius, while Cameroonian citizens also enter Senegal, Ivory Coast, and the Philippines visa-free, alongside fast e-Visas or arrival permits across East Africa.",
                },
              },
            ]
          : [
              {
                "@type": "Question",
                name: "Quels pays sont accessibles sans visa avec un passeport camerounais ou gabonais ?",
                acceptedAnswer: {
                  "@type": "Answer",
                  text: "Les détenteurs de passeports camerounais et gabonais voyagent sans visa dans l'espace CEMAC, au Bénin et au Rwanda. Le passeport gabonais ajoute notamment le Maroc, l'Afrique du Sud et l'Île Maurice, tandis que le passeport camerounais accède aussi sans visa au Sénégal, à la Côte d'Ivoire et aux Philippines.",
                },
              },
            ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: isEn ? "Home" : "Accueil",
            item: isEn ? `${siteUrl}/en` : siteUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: isEn ? "Visa-Free Travel" : "Pays sans visa",
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="space-y-8">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref={localizedHref("home", locale)}
        backLabel={isEn ? "<- Back to home" : "<- Retour à l'accueil"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "Visa-Free Travel" : "Pays sans visa" },
        ]}
      />

      <header className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
            {isEn
              ? "Mobility Guide · Direct ticket or Visa on Arrival"
              : "Bonus Mobilité · Billet direct ou visa à l'arrivée"}
          </span>
          <span className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-[#0F2A4A]">
            <span>{isEn ? "Passport matched to:" : "Passeport adapté à :"}</span>
            <span>
              {visitorOption.flagEmoji} {visitorLabel}
            </span>
            <span className="font-medium text-slate-500">
              {isEn ? "(change in top bar)" : "(modifiable en haut)"}
            </span>
          </span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          {isEn
            ? "Where to travel visa-free or with Visa on Arrival by passport"
            : "Où partir sans visa ou avec visa à l'arrivée selon ton passeport"}
        </h1>
        <p className="mt-2 text-base text-slate-600">
          {isEn
            ? "Practical lookup of destinations where you can book a direct flight with zero pre-embassy paperwork, plus fast Visa on Arrival and e-Visa access."
            : "Liste pratique des destinations où il suffit de prendre ton billet d'avion (sans visa préalable) ou de récupérer ton visa à l'arrivée / en ligne."}
        </p>
      </header>

      <VisaFreeExplorerClient
        profiles={profiles}
        initialPassportSlug={visitorOption.passportSlug}
      />
    </div>
  );
}
