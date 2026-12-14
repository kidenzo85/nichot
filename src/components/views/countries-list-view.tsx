import { listCountries, listOpportunities, listPrograms } from "@/db/repository";
import {
  detectVisitorCountryFromServer,
  getVisitorCountryOption,
  prioritizeByVisitorCountry,
} from "@/lib/geo";
import type { Locale } from "@/lib/i18n/config";
import {
  getLocalizedCountryLabel,
  localizeCountries,
  localizePrograms,
} from "@/lib/i18n/data-en";
import { localizeOpportunities } from "@/lib/opportunities-ui";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CountryCatalogClient } from "@/components/country-catalog-client";
import { JsonLd } from "@/components/json-ld";

export async function CountriesListView({
  locale,
  geo,
}: {
  locale: Locale;
  geo?: string;
}) {
  const isEn = locale === "en";
  const [rawCountries, rawPrograms, rawOpportunities, detected] = await Promise.all([
    listCountries(),
    listPrograms(),
    listOpportunities(),
    detectVisitorCountryFromServer(geo),
  ]);

  const countries = localizeCountries(rawCountries, locale);
  const programs = localizePrograms(rawPrograms, locale);
  const opportunities = localizeOpportunities(rawOpportunities, locale);

  const visitorOption = getVisitorCountryOption(detected.slug);
  const visitorLabel = getLocalizedCountryLabel(visitorOption, locale);
  const prioritizedCountries = prioritizeByVisitorCountry(
    countries,
    detected.slug,
    (c) => c.slug
  );

  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("countries", locale)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: isEn
          ? "Countries open for international work and immigration"
          : "Pays ouverts au travail et à l'immigration",
        url: pageUrl,
        inLanguage: locale,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: prioritizedCountries.map((c, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: c.name,
            url: `${siteUrl}${localizedHref("countryDetail", locale, { slug: c.slug })}`,
          })),
        },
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
            name: isEn ? "Countries & Programs" : "Pays & Programmes",
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div>
      <JsonLd data={jsonLd} />
      <PageBreadcrumb
        backHref={localizedHref("home", locale)}
        backLabel={isEn ? "<- Back to home" : "<- Retour à l'accueil"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "Countries & Programs" : "Pays & Programmes" },
        ]}
      />

      <header className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          {isEn ? "Detected country:" : "Pays détecté :"} {visitorOption.flagEmoji}{" "}
          {visitorLabel}{" "}
          {isEn ? "(switch in top bar if needed)" : "(modifiez en haut si besoin)"}
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          {isEn
            ? "Countries open for international work & immigration"
            : "Pays ouverts au travail et à l'immigration"}
        </h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600">
          {isEn
            ? "Pick a region or search for a destination country to review its official visa pathways, processing timelines, local resume rules, and active job openings."
            : "Choisis une région ou recherche un pays pour consulter ses programmes officiels, ses délais, le format de CV attendu et les offres d'emploi ouvertes."}
        </p>
      </header>

      <CountryCatalogClient
        countries={prioritizedCountries}
        programs={programs}
        opportunities={opportunities}
        visitorCountrySlug={detected.slug}
      />
    </div>
  );
}
