import { listCountries, listJobs } from "@/db/repository";
import {
  detectVisitorCountryFromServer,
  getVisitorCountryOption,
  prioritizeByVisitorCountry,
} from "@/lib/geo";
import type { Locale } from "@/lib/i18n/config";
import {
  getLocalizedCountryLabel,
  localizeCountries,
  localizeJobs,
} from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { JobsExplorerClient } from "@/components/jobs-explorer-client";
import { JsonLd } from "@/components/json-ld";

export async function JobsListView({
  locale,
  country,
  program,
  q,
  geo,
}: {
  locale: Locale;
  country?: string;
  program?: string;
  q?: string;
  geo?: string;
}) {
  const isEn = locale === "en";
  const [rawJobs, rawCountries, detected] = await Promise.all([
    listJobs(),
    listCountries(),
    detectVisitorCountryFromServer(geo),
  ]);

  const jobs = localizeJobs(rawJobs, locale);
  const countries = localizeCountries(rawCountries, locale);

  const visitorOption = getVisitorCountryOption(detected.slug);
  const visitorLabel = getLocalizedCountryLabel(visitorOption, locale);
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

  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("jobs", locale)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: isEn
          ? "International Sponsored & Local Job Openings"
          : "Offres d'emploi internationales et locales",
        url: pageUrl,
        inLanguage: locale,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: prioritizedJobs.slice(0, 20).map((j, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: `${j.title} - ${j.company} (${j.city})`,
            url: `${siteUrl}${localizedHref("jobDetail", locale, { slug: j.slug })}`,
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
            name: isEn ? "Job Offers" : "Offres d'emploi",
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
          { label: isEn ? "Job Offers" : "Offres d'emploi" },
        ]}
      />

      <header className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          {isEn ? "Local jobs prioritized for:" : "Offres locales priorisées pour :"}{" "}
          {visitorOption.flagEmoji} {visitorLabel}
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          {isEn
            ? "International sponsored & local job openings"
            : "Offres d'emploi internationales et locales"}
        </h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600">
          {isEn
            ? "Filter by destination country, visa pathway, hiring scope, or skill keywords, then apply directly or tailor an ATS resume in one click."
            : "Filtre par pays, programme d'immigration, type de recrutement ou compétences, puis postule directement ou génère un CV ciblé."}
        </p>
      </header>

      <JobsExplorerClient
        initialJobs={prioritizedJobs}
        countries={prioritizedCountries}
        initialCountry={country || "all"}
        initialProgram={program || "all"}
        initialQuery={q || ""}
      />
    </div>
  );
}
