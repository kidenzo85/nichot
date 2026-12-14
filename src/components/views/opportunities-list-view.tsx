import {
  getSyncSettings,
  listCountries,
  listOpportunities,
} from "@/db/repository";
import type { Locale } from "@/lib/i18n/config";
import { localizeCountries } from "@/lib/i18n/data-en";
import { localizeOpportunities } from "@/lib/opportunities-ui";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { OpportunitiesExplorerClient } from "@/components/opportunities-explorer-client";
import { JsonLd } from "@/components/json-ld";
import type { OpportunityCategory } from "@/types/domain";

export async function OpportunitiesListView({
  locale,
  initialCategory = "all",
  initialCountrySlug = "all",
}: {
  locale: Locale;
  initialCategory?: OpportunityCategory | "all";
  initialCountrySlug?: string;
}) {
  const isEn = locale === "en";
  const [rawOpportunities, rawCountries, syncSettings] = await Promise.all([
    listOpportunities(),
    listCountries(),
    getSyncSettings(),
  ]);

  const countries = localizeCountries(rawCountries, locale);
  const opportunities = localizeOpportunities(rawOpportunities, locale);
  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("opportunities", locale)}`;

  const lastWeeklySyncDate = syncSettings.lastWeeklySyncAt
    ? new Date(syncSettings.lastWeeklySyncAt)
    : new Date(syncSettings.lastSyncAt);
  const lastWeeklySyncLabel = Number.isNaN(lastWeeklySyncDate.getTime())
    ? ""
    : lastWeeklySyncDate.toLocaleDateString(isEn ? "en-US" : "fr-FR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: isEn
          ? "Study Abroad, Scholarships, Visitor & Business Visas"
          : "Études, Bourses, Visas Visiteur & Visas d'Affaires",
        url: pageUrl,
        inLanguage: locale,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: opportunities.map((o, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: o.title,
            url: `${siteUrl}${localizedHref("opportunityDetail", locale, {
              slug: o.slug,
            })}`,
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
            name: isEn ? "Opportunities" : "Opportunités",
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
          {
            label: isEn
              ? "Study, Scholarships, Visitor & Business"
              : "Études, Bourses, Visiteur & Affaires",
          },
        ]}
      />

      <header className="rounded-3xl border border-slate-200 bg-gradient-to-br from-[#0F2A4A] to-[#133660] p-6 text-white shadow-md sm:p-8">
        <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-emerald-200">
          {isEn
            ? "Updated automatically every week"
            : "Mise à jour automatique chaque semaine"}
        </span>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
          {isEn
            ? "Study, Scholarships, Visitor & Business Visas"
            : "Études, Bourses, Visas Visiteur & Visas d'Affaires"}
        </h1>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-200">
          {isEn
            ? "Work visas are not the only pathway abroad. Explore verified university admissions, fully funded scholarships, Dubai and Canada visitor options, and China/UAE business trips you can prepare independently."
            : "Il n'y a pas que le contrat de travail pour voyager et réussir à l'étranger. Prépare seul ton dossier d'études, une bourse financée, un visa visiteur (Dubaï, Canada, Chine) ou un visa d'affaires."}
        </p>
      </header>

      <OpportunitiesExplorerClient
        opportunities={opportunities}
        countries={countries}
        initialCategory={initialCategory}
        initialCountrySlug={initialCountrySlug}
        lastWeeklySyncLabel={lastWeeklySyncLabel}
      />
    </div>
  );
}
