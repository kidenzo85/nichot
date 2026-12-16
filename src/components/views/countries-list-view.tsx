import { listCountries, listJobs, listOpportunities, listPrograms } from "@/db/repository";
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
  const [rawCountries, rawPrograms, rawOpportunities, rawJobs, detected] = await Promise.all([
    listCountries(),
    listPrograms(),
    listOpportunities(),
    listJobs(),
    detectVisitorCountryFromServer(geo),
  ]);

  const countries = localizeCountries(rawCountries, locale);
  const programs = localizePrograms(rawPrograms, locale);
  const opportunities = localizeOpportunities(rawOpportunities, locale);

  const jobCountByCountry: Record<string, number> = {};
  for (const job of rawJobs) {
    if (!job.isActive) continue;
    jobCountByCountry[job.countrySlug] = (jobCountByCountry[job.countrySlug] ?? 0) + 1;
  }
  const activeJobsCount = Object.values(jobCountByCountry).reduce((a, b) => a + b, 0);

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
        backLabel={isEn ? "Back to home" : "Retour à l'accueil"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "Countries & Programs" : "Pays & Programmes" },
        ]}
      />

      <header className="mb-5 sm:mb-7">
        <div className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          <span>{isEn ? "Your country:" : "Pays détecté :"}</span>
          <span>
            {visitorOption.flagEmoji} {visitorLabel}
          </span>
          <span className="font-medium text-[#0F766E]/80">
            {isEn ? "(change in top bar)" : "(modifiable en haut)"}
          </span>
        </div>

        <h1 className="mt-2.5 font-display text-2xl font-extrabold leading-tight text-[#0F2A4A] sm:text-4xl">
          {isEn
            ? "Countries open for international work & immigration"
            : "Pays ouverts au travail et à l'immigration"}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          {isEn
            ? "Compare salaries, visa timelines, official work or study pathways, and open job offers across every destination."
            : "Comparez les salaires, délais estimés, programmes officiels (travail, études, visite) et offres d'emploi ouvertes par destination."}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700">
          <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1">
            {countries.length} {isEn ? "destinations" : "destinations"}
          </span>
          <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1">
            {programs.length} {isEn ? "work visa programs" : "visas travail"}
          </span>
          <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1">
            {opportunities.length} {isEn ? "study, grant & visit tracks" : "études, bourses & visite"}
          </span>
          {activeJobsCount > 0 && (
            <span className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 font-bold text-[#0F766E]">
              {activeJobsCount} {isEn ? "active jobs" : "offres actives"}
            </span>
          )}
        </div>
      </header>

      <CountryCatalogClient
        countries={prioritizedCountries}
        programs={programs}
        opportunities={opportunities}
        jobCountByCountry={jobCountByCountry}
        visitorCountrySlug={detected.slug}
      />
    </div>
  );
}
