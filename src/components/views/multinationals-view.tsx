import { listCountries, listMultinationalAlerts } from "@/db/repository";
import {
  detectVisitorCountryFromServer,
  getVisitorCountryOption,
  prioritizeByVisitorCountry,
} from "@/lib/geo";
import type { Locale } from "@/lib/i18n/config";
import {
  getLocalizedCountryLabel,
  localizeCountries,
  localizeMultinationals,
} from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { MultinationalsExplorerClient } from "@/components/multinationals-explorer-client";
import { JsonLd } from "@/components/json-ld";

export async function MultinationalsView({
  locale,
  geo,
}: {
  locale: Locale;
  geo?: string;
}) {
  const isEn = locale === "en";
  const [rawAlerts, rawCountries, detected] = await Promise.all([
    listMultinationalAlerts(),
    listCountries(),
    detectVisitorCountryFromServer(geo),
  ]);

  const alerts = localizeMultinationals(rawAlerts, locale);
  const countries = localizeCountries(rawCountries, locale);
  const visitorOption = getVisitorCountryOption(detected.slug);
  const visitorLabel = getLocalizedCountryLabel(visitorOption, locale);

  const prioritizedAlerts = prioritizeByVisitorCountry(
    alerts,
    detected.slug,
    (a) => a.targetCountrySlug
  );

  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("multinationals", locale)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        name: isEn
          ? "Nichot Multinational Expansions & Mass Hiring Watch"
          : "Veille Multinationales et Grands Recrutements Nichot",
        inLanguage: locale,
        url: pageUrl,
        itemListElement: prioritizedAlerts.map((a, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: isEn
            ? `${a.companyName} (${a.city}) - ~${a.estimatedJobsCount} jobs`
            : `${a.companyName} (${a.city}) - ~${a.estimatedJobsCount} recrutements`,
        })),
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
            name: isEn ? "Multinationals & Major Hiring" : "Multinationales & Grands Recrutements",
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
              ? "Multinationals & Major Hiring"
              : "Multinationales & Grands Recrutements",
          },
        ]}
      />

      <header className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
          {isEn ? "Expansion Watch ·" : "Veille Exclusive ·"} {visitorOption.flagEmoji}{" "}
          {isEn ? `Priority: ${visitorLabel}` : `Priorité : ${visitorLabel}`}
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          {isEn
            ? "Expanding multinationals & large-scale hiring drives"
            : "Multinationales qui s'installent et grands recrutements annoncés"}
        </h1>
        <p className="mt-2 text-base text-slate-600">
          {isEn
            ? "Stay ahead of major hiring waves: review global corporations launching factories, ports, data centers, and energy projects, along with exact technical roles needed."
            : "Anticipe les vagues d'embauche avant tout le monde : découvre les groupes qui investissent, le nombre de postes prévus et les spécialités exactes recherchées."}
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
