import { getPlatformPricingConfig } from "@/db/repository";
import { getCurrentSession } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { DEFAULT_PLATFORM_PRICING } from "@/lib/pricing-defaults";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { PricingCheckoutClient } from "@/components/pricing-checkout-client";
import { JsonLd } from "@/components/json-ld";

export async function PricingView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const [session, pricing, siteUrl] = await Promise.all([
    getCurrentSession().catch(() => null),
    getPlatformPricingConfig().catch(() => DEFAULT_PLATFORM_PRICING),
    resolveRequestSiteUrl(),
  ]);
  const pageUrl = `${siteUrl}${localizedHref("pricing", locale)}`;

  const cvSingle = pricing.products.cv_single;
  const cv = pricing.products.cv_pro;
  const monthly = pricing.products.monthly_pass;
  const horizon = pricing.products.horizon_pass;
  const expert = pricing.products.expert_review;
  const horizonDuration =
    horizon.durationMonths && horizon.durationMonths > 0
      ? isEn
        ? ` (${horizon.durationMonths} months)`
        : ` (${horizon.durationMonths} mois)`
      : "";

  const offerItems = [
    cvSingle.enabled
      ? {
          "@type": "Offer",
          name: isEn ? cvSingle.labelEn : cvSingle.labelFr,
          price: String(cvSingle.eur),
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
          url: pageUrl,
        }
      : null,
    cv.enabled
      ? {
          "@type": "Offer",
          name: isEn ? cv.labelEn : cv.labelFr,
          price: String(cv.eur),
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
          url: pageUrl,
        }
      : null,
    monthly.enabled
      ? {
          "@type": "Offer",
          name: isEn ? monthly.labelEn : monthly.labelFr,
          price: String(monthly.eur),
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
          url: pageUrl,
        }
      : null,
    horizon.enabled
      ? {
          "@type": "Offer",
          name: `${isEn ? horizon.labelEn : horizon.labelFr}${horizonDuration}`,
          price: String(horizon.eur),
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
          url: pageUrl,
        }
      : null,
    expert.enabled
      ? {
          "@type": "Offer",
          name: isEn ? expert.labelEn : expert.labelFr,
          price: String(expert.eur),
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
          url: pageUrl,
        }
      : null,
  ].filter(Boolean);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OfferCatalog",
        name: isEn ? "Nichot Self-Service Packs" : "Packs Autonomes Nichot",
        url: pageUrl,
        inLanguage: locale,
        itemListElement: offerItems,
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
            name: isEn ? "Packs & Pricing" : "Packs & Tarifs",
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
          { label: isEn ? "Packs & Pricing" : "Packs & Tarifs" },
        ]}
      />

      <header className="max-w-3xl">
        <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          {isEn
            ? "Transparent self-service plans to complete your visa journey independently"
            : "Des packs clairs pour réussir tes démarches seul"}
        </h1>
        <p className="mt-2 text-base text-slate-600">
          {isEn
            ? "Exploring job listings, country summaries, guides, and the 60-second eligibility check remain 100% free. Upgrade only when you are ready to assemble and file your official application."
            : "La consultation des offres d'emploi, les résumés pays, le blog et le test d'éligibilité restent 100 % gratuits. Passe au niveau supérieur quand tu es prêt à déposer ton dossier."}
        </p>
      </header>

      <PricingCheckoutClient
        defaultEmail={session?.email || ""}
        pricing={pricing}
      />
    </div>
  );
}
