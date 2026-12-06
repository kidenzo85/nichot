import type { Metadata } from "next";
import { getCurrentSession } from "@/lib/auth";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { PricingCheckoutClient } from "@/components/pricing-checkout-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tarifs & Packs Procédures d'Immigration et CV Pro",
  description:
    "Débloquez les checklists guidées de procédures visa (Canada, Lituanie, France, Chine, Russie) et le générateur de CV ATS par offre.",
};

export default async function PricingPage() {
  const session = await getCurrentSession().catch(() => null);

  return (
    <div className="space-y-8">
      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[{ label: "Accueil", href: "/" }, { label: "Packs & Tarifs" }]}
      />

      <header className="max-w-3xl">
        <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          Des packs clairs pour réussir tes démarches seul
        </h1>
        <p className="mt-2 text-base text-slate-600">
          La consultation des offres d&apos;emploi, les résumés pays, le blog et le test
          d&apos;éligibilité restent 100 % gratuits. Passe au niveau supérieur quand tu es prêt à
          déposer ton dossier.
        </p>
      </header>

      <PricingCheckoutClient defaultEmail={session?.email || ""} />
    </div>
  );
}
