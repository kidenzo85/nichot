import { getCurrentSession } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import { localizedHref } from "@/lib/i18n/routes";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { PricingCheckoutClient } from "@/components/pricing-checkout-client";

export async function PricingView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const session = await getCurrentSession().catch(() => null);

  return (
    <div className="space-y-8">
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

      <PricingCheckoutClient defaultEmail={session?.email || ""} />
    </div>
  );
}
