import { getPlatformPricingConfig, listCountries, listOpportunities, listPrograms } from "@/db/repository";
import { detectVisitorCountryFromServer, getVisitorCountryOption } from "@/lib/geo";
import { resolveViewerEntitlements } from "@/lib/entitlements";
import { DEFAULT_PLATFORM_PRICING } from "@/lib/pricing-defaults";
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
import { CostSimulatorClient } from "@/components/cost-simulator-client";
import { JsonLd } from "@/components/json-ld";

export async function SimulatorView({
  locale,
  program,
  geo,
}: {
  locale: Locale;
  program?: string;
  geo?: string;
}) {
  const isEn = locale === "en";
  const [rawCountries, rawPrograms, rawOpportunities, detected, entitlements, pricing] = await Promise.all([
    listCountries(),
    listPrograms(),
    listOpportunities(),
    detectVisitorCountryFromServer(geo),
    resolveViewerEntitlements().catch(() => null),
    getPlatformPricingConfig().catch(() => DEFAULT_PLATFORM_PRICING),
  ]);

  const countries = localizeCountries(rawCountries, locale);
  const programs = localizePrograms(rawPrograms, locale);
  const opportunities = localizeOpportunities(rawOpportunities, locale);
  const visitorOption = getVisitorCountryOption(detected.slug);
  const visitorLabel = getLocalizedCountryLabel(visitorOption, locale);
  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("simulator", locale)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: isEn
          ? "Nichot Immigration & Relocation Cost Calculator"
          : "Simulateur de coût d'immigration Nichot",
        applicationCategory: "FinanceApplication",
        operatingSystem: "All",
        inLanguage: locale,
        url: pageUrl,
        description: isEn
          ? "Transparent cost calculator for official work visa fees, language tests, degree evaluations, airfare, and settlement proof of funds."
          : "Calculateur transparent des coûts officiels de visa, tests, équivalences, billets d'avion et preuves de fonds par pays.",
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
            name: isEn ? "Cost Calculator" : "Simulateur de coûts",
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
          { label: isEn ? "Cost Calculator" : "Simulateur de coûts" },
        ]}
      />

      <header className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
            {isEn
              ? "Full transparency · Zero hidden markups"
              : "Transparence totale · Zéro frais cachés"}
          </span>
          <span className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-[#0F2A4A]">
            <span>{isEn ? "Detected departure:" : "Départ détecté :"}</span>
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
            ? "How much will your immigration move actually cost?"
            : "Combien va te coûter ton projet d'immigration ?"}
        </h1>
        <p className="mt-2 text-base text-slate-600">
          {isEn
            ? "Estimate your full upfront budget in 10 seconds (government fees, language exams, airfare, proof of funds) before applying alone, and compare savings against private agencies."
            : "Simule en 10 secondes le budget réel (frais officiels, tests, billet d'avion, preuve de fonds) avant de te lancer seul, et compare avec le coût d'une agence."}
        </p>
      </header>

      <CostSimulatorClient
        countries={countries}
        programs={programs}
        opportunities={opportunities}
        initialProgramSlug={program}
        initialDepartureZone={visitorOption.departureZone}
        unlockedSlugs={entitlements?.unlockedSimulatorSlugs ?? []}
        hasAllAccessPass={Boolean(
          entitlements?.hasAllAccessPass ||
            entitlements?.isAdmin ||
            entitlements?.freeActions.simulator_breakdown
        )}
        pricing={pricing}
        defaultEmail={entitlements?.user?.email || ""}
      />
    </div>
  );
}
