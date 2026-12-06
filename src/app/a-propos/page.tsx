import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, Code2, Compass, Globe2, ShieldCheck, Users } from "lucide-react";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { JsonLd } from "@/components/json-ld";

export const metadata: Metadata = {
  title: "À propos de nous — Développeurs, Experts Immigration & RH",
  description:
    "Découvrez l'équipe Nichot : un groupe de développeurs entouré de consultants en immigration et ressources humaines pour réussir vos démarches seul sans payer d'agence coûteuse.",
};

export default function AboutPage() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nichot.vercel.app";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "À propos de Nichot",
    url: `${siteUrl}/a-propos`,
    mainEntity: {
      "@type": "Organization",
      name: "Nichot",
      description:
        "Groupe de développeurs accompagné de consultants en immigration et experts ressources humaines pour guider les candidats en autonomie dans le monde entier.",
    },
  };

  return (
    <div className="space-y-10">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[{ label: "Accueil", href: "/" }, { label: "À propos de nous" }]}
      />

      <section className="rounded-3xl border border-slate-200 bg-gradient-to-br from-[#0F2A4A] to-[#133660] p-6 text-white shadow-md sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-emerald-200">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          Qui sommes-nous ?
        </span>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
          Des développeurs entourés d&apos;experts en immigration et ressources humaines
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-200 sm:text-lg">
          Nichot est né d&apos;un constat simple : trop de candidats dépensent des millions de
          francs CFA ou des milliers d&apos;euros auprès d&apos;agences opaques, souvent sans
          résultat ni suite favorable, alors que les portails officiels permettent de faire ses
          démarches soi-même quand on a les bonnes informations.
        </p>
      </section>

      {/* Piliers de l'équipe */}
      <section className="grid gap-6 md:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-[#1D4ED8]">
            <Code2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
            Un collectif de développeurs
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Nous construisons des outils rapides, simples et accessibles sur mobile (simulateur de
            coûts, générateur de CV multi-pays, checklists interactives et veille automatisée en
            temps réel).
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-[#0F766E]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
            Des consultants en immigration
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Nos experts décryptent chaque programme pays par pays (où commencer, quels documents
            fournir, quelles erreurs éviter, quel budget prévoir) pour que tu avances seul en toute
            sécurité.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <Globe2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
            Des spécialistes RH &amp; réseau mondial
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Nos partenaires RH calibrent les standards de CV par pays (Canada, Europe, Australie,
            Chine, Russie, Afrique). Nous continuons activement de nouer des contacts avec de
            nouveaux experts pour ouvrir davantage de destinations.
          </p>
        </article>
      </section>

      {/* Ce que vous pouvez faire seul sur Nichot */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
          Notre engagement : clarté totale et autonomie
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-[#FAF9F6] p-5">
            <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
              1. Zéro promesse miracle
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Nous ne vendons jamais de visa ni de faux contrat. Chaque procédure renvoie vers les
              sources officielles gouvernementales et les frais légaux exacts.
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] p-5">
            <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
              2. Guidé du premier clic jusqu&apos;à l&apos;envoi
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Tu sais toujours quoi faire en premier, combien cela va te coûter grâce au
              simulateur, quels documents préparer et comment adapter ton CV à l&apos;offre visée.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/simulateur"
            className="inline-flex min-h-[54px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#0F766E]"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            <span>Simuler le coût de mon départ</span>
          </Link>
          <Link
            href="/procedures"
            className="inline-flex min-h-[54px] items-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-3 text-sm font-bold text-white hover:bg-[#1E3A5F]"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Je suis ma procédure →</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
