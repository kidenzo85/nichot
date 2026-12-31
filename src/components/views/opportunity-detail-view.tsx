import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Calculator,
  Calendar,
  ExternalLink,
  FileText,
  MapPin,
  Plane,
  RefreshCw,
} from "lucide-react";
import {
  getCountryBySlug,
  getOpportunityBySlug,
  getPlatformPricingConfig,
  getProcedureProgress,
} from "@/db/repository";
import { DEFAULT_PLATFORM_PRICING } from "@/lib/pricing-defaults";
import { isGuideFreeForViewer } from "@/lib/premium-actions";
import {
  hasProgramOrOpportunityAccess,
  resolveViewerEntitlements,
} from "@/lib/entitlements";
import type { Locale } from "@/lib/i18n/config";
import { localizeCountry } from "@/lib/i18n/data-en";
import {
  getOpportunityCategoryMeta,
  localizeOpportunity,
} from "@/lib/opportunities-ui";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { OpportunityChecklistClient } from "@/components/opportunity-checklist-client";
import { JsonLd } from "@/components/json-ld";

export async function OpportunityDetailView({
  locale,
  slug,
}: {
  locale: Locale;
  slug: string;
}) {
  const isEn = locale === "en";
  const rawOpp = await getOpportunityBySlug(slug);
  if (!rawOpp) {
    notFound();
  }

  const [rawCountry, entitlements, pricing] = await Promise.all([
    getCountryBySlug(rawOpp.countrySlug),
    resolveViewerEntitlements().catch(() => null),
    getPlatformPricingConfig().catch(() => DEFAULT_PLATFORM_PRICING),
  ]);
  const country = rawCountry ? localizeCountry(rawCountry, locale) : null;
  const opp = localizeOpportunity(rawOpp, locale);
  const catMeta = getOpportunityCategoryMeta(opp.category, locale);

  const oppTariff = pricing.products.opportunity_pack;
  const isPaidGuide = rawOpp.isPaidGuide ?? true;
  const oppPriceEur =
    typeof rawOpp.guidePriceEur === "number" ? rawOpp.guidePriceEur : oppTariff.eur;
  const oppPriceXaf =
    typeof rawOpp.guidePriceXaf === "number" ? rawOpp.guidePriceXaf : oppTariff.xaf;

  const initialUnlocked =
    isGuideFreeForViewer(
      {
        isPaidGuide,
        guidePriceEur: oppPriceEur,
        guidePriceXaf: oppPriceXaf,
      },
      "opportunity",
      pricing
    ) ||
    (entitlements
      ? hasProgramOrOpportunityAccess(entitlements, opp.slug, "opportunity")
      : false);
  const progress =
    initialUnlocked && entitlements?.user
      ? await getProcedureProgress(entitlements.user.id, opp.slug)
      : null;

  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("opportunityDetail", locale, {
    slug: opp.slug,
  })}`;

  const syncedDateLabel = new Date(opp.syncedAt).toLocaleDateString(
    isEn ? "en-US" : "fr-FR",
    { day: "numeric", month: "long", year: "numeric" }
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: opp.seoTitle,
        description: opp.seoDescription,
        inLanguage: locale,
        url: pageUrl,
        dateModified: opp.updatedAt,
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
            item: `${siteUrl}${localizedHref("opportunities", locale)}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: opp.title,
            item: pageUrl,
          },
        ],
      },
      ...(opp.faq.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: opp.faq.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: f.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="space-y-10">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref={localizedHref("opportunities", locale)}
        backLabel={
          isEn ? "<- Back to opportunities" : "<- Retour aux opportunités"
        }
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          {
            label: isEn ? "Opportunities" : "Opportunités",
            href: localizedHref("opportunities", locale),
          },
          { label: opp.title },
        ]}
      />

      {/* Header */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-2xl" aria-hidden="true">
                {country?.flagEmoji || "🌍"}
              </span>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${catMeta.badgeClass}`}
              >
                {catMeta.label}
              </span>
              <CountryStatusBadge status={opp.status} />
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                {isEn ? `Verified ${syncedDateLabel}` : `Vérifié le ${syncedDateLabel}`}
              </span>
            </div>

            <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
              {opp.title}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`${localizedHref("simulator", locale)}?program=${encodeURIComponent(
                opp.slug
              )}`}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2 text-sm font-bold text-white hover:bg-[#0F766E]"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? "Estimate budget" : "Simuler mon budget"}</span>
            </Link>
            {opp.category === "visiteur" && (
              <Link
                href={localizedHref("visaFree", locale)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-bold text-[#0F2A4A] hover:bg-slate-100"
              >
                <Plane className="h-4 w-4" aria-hidden="true" />
                <span>{isEn ? "Visa-Free List" : "Pays sans visa"}</span>
              </Link>
            )}
            {country && (
              <Link
                href={`${localizedHref("cvStudio", locale)}?standard=${
                  country.cvStandardCode
                }`}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-bold text-white hover:bg-[#1E3A5F]"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isEn ? `${country.name} Resume` : `CV format ${country.name}`}
                </span>
              </Link>
            )}
            <a
              href={opp.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#0F2A4A] hover:bg-slate-50"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? "Official portal" : "Portail officiel"}</span>
            </a>
          </div>
        </div>

        <p className="mt-4 max-w-4xl text-base leading-relaxed text-slate-700">
          {opp.shortSummary}
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-[#FAF9F6] p-5">
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              {isEn ? "Key eligibility criteria" : "Ce qu'il faut remplir"}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {opp.eligibilityCriteria.map((item) => (
                <li key={item}>✓ {item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-[#FAF9F6] p-5">
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              {isEn
                ? "Required documents & key dates"
                : "Documents à préparer & Période"}
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {opp.requiredDocuments.map((doc) => (
                <li key={doc}>• {doc}</li>
              ))}
            </ul>
            <div className="mt-4 space-y-1 rounded-xl bg-white p-3.5 text-xs">
              <p className="font-bold text-[#0F766E]">
                {opp.category === "bourse"
                  ? isEn
                    ? "Funding:"
                    : "Financement :"
                  : isEn
                    ? "Estimated cost:"
                    : "Coût estimé :"}{" "}
                {opp.fundingOrBudgetLabel}
              </p>
              <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-[#0F2A4A]" aria-hidden="true" />
                <span>
                  {opp.intakeWindowLabel} · {opp.processingTimeLabel}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* On-ground arrival & orientation guidance */}
        <div className="mt-5 rounded-2xl border border-teal-200 bg-teal-50/70 p-5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#0F766E]">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>
              {isEn
                ? "On-ground arrival & orientation tips"
                : "Accueil & installation une fois sur place"}
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-800">
            {opp.arrivalSupportNote}
          </p>
        </div>
      </section>

      {/* Interactive step-by-step checklist (Step 1 free, full auto-tracking & templates premium) */}
      <OpportunityChecklistClient
        opportunitySlug={opp.slug}
        opportunityTitle={opp.title}
        steps={opp.steps}
        priceEur={oppPriceEur}
        priceXaf={oppPriceXaf}
        creditsGranted={oppTariff.creditsGranted}
        initialUnlocked={initialUnlocked}
        initialCompletedSteps={progress?.completedSteps ?? []}
        isLoggedIn={Boolean(entitlements?.user)}
        defaultEmail={entitlements?.user?.email || ""}
        pricing={pricing}
      />

      {/* FAQ */}
      {opp.faq.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="mb-5 font-display text-2xl font-extrabold text-[#0F2A4A]">
            {isEn
              ? `Frequently asked questions: ${opp.title}`
              : `Questions fréquentes : ${opp.title}`}
          </h2>
          <div className="space-y-4">
            {opp.faq.map((item) => (
              <div key={item.question} className="rounded-2xl bg-[#FAF9F6] p-5">
                <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                  {item.question}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
