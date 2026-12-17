import Link from "next/link";
import {
  Calculator,
  Code2,
  Compass,
  Globe2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getPlatformPricingConfig, getPlatformStats } from "@/db/repository";
import { buildAboutJsonLd, getAboutContent } from "@/lib/about-content";
import { DEFAULT_PLATFORM_PRICING } from "@/lib/pricing-defaults";
import type { Locale } from "@/lib/i18n/config";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { JsonLd } from "@/components/json-ld";

export async function AboutView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const [stats, pricing, siteUrl] = await Promise.all([
    getPlatformStats(),
    getPlatformPricingConfig().catch(() => DEFAULT_PLATFORM_PRICING),
    resolveRequestSiteUrl(),
  ]);
  const { faq, steps } = getAboutContent(locale, pricing);
  const jsonLd = buildAboutJsonLd({
    siteUrl,
    countriesCount: stats.countriesCount,
    programsCount: stats.programsCount,
    locale,
    pricing,
  });

  return (
    <div className="space-y-10">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref={localizedHref("home", locale)}
        backLabel={isEn ? "<- Back to home" : "<- Retour à l'accueil"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "About Nichot" : "À propos de nous" },
        ]}
      />

      <section className="rounded-3xl border border-slate-200 bg-gradient-to-br from-[#0F2A4A] to-[#133660] p-6 text-white shadow-md sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-emerald-200">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          {isEn ? "Who are we?" : "Qui sommes-nous ?"}
        </span>
        <h1
          id="about-title"
          className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl"
        >
          {isEn
            ? "Software engineers paired with immigration consultants and HR specialists"
            : "Des développeurs entourés d'experts en immigration et ressources humaines"}
        </h1>
        <p className="speakable mt-4 max-w-3xl text-base leading-relaxed text-slate-200 sm:text-lg">
          {isEn
            ? "Nichot began with one observation: too many skilled applicants pay thousands to opaque agencies with no guaranteed outcome, even though official government portals make DIY applications straightforward once fees, timelines, and document rules are clear."
            : "Nichot est né d'un constat simple : trop de candidats dépensent des millions de francs CFA ou des milliers d'euros auprès d'agences opaques, souvent sans résultat ni suite favorable, alors que les portails officiels permettent de faire ses démarches soi-même quand on a les bonnes informations."}
        </p>
      </section>

      {/* Team pillars */}
      <section className="grid gap-6 md:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-[#1D4ED8]">
            <Code2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
            {isEn ? "An Engineering Collective" : "Un collectif de développeurs"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {isEn
              ? "We engineer fast mobile-first utilities including our cost calculator, multi-country ATS resume formatter, interactive visa checklists, and automated job feed synchronization."
              : "Nous construisons des outils rapides, simples et accessibles sur mobile (simulateur de coûts, générateur de CV multi-pays, checklists interactives et veille automatisée en temps réel)."}
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-[#0F766E]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
            {isEn ? "Immigration Specialists" : "Des consultants en immigration"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {isEn
              ? "Our advisors break down every official pathway country by country (where to begin, required legal records, common pitfalls, and upfront financial thresholds) so you apply safely on your own."
              : "Nos experts décryptent chaque programme pays par pays (où commencer, quels documents fournir, quelles erreurs éviter, quel budget prévoir) pour que tu avances seul en toute sécurité."}
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <Globe2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
            {isEn ? "HR & Global Career Network" : "Des spécialistes RH & réseau mondial"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {isEn
              ? "HR partners calibrate resume standards across North America, Europe, Australia, UAE, Asia, and Africa while steadily expanding verified employer and mobility corridors."
              : "Nos partenaires RH calibrent les standards de CV par pays (Canada, Europe, Australie, Chine, Russie, Afrique). Nous continuons activement de nouer des contacts avec de nouveaux experts pour ouvrir davantage de destinations."}
          </p>
        </article>
      </section>

      {/* How it works 3 steps */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
          {isEn
            ? "How Nichot works in 3 clear steps"
            : "Notre engagement : clarté totale et autonomie"}
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <div key={step.name} className="rounded-2xl bg-[#FAF9F6] p-5">
              <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                {index + 1}. {step.name}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">{step.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={localizedHref("simulator", locale)}
            className="inline-flex min-h-[54px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#0F766E]"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            <span>
              {isEn ? "Simulate my relocation cost" : "Simuler le coût de mon départ"}
            </span>
          </Link>
          <Link
            href={localizedHref("procedures", locale)}
            className="inline-flex min-h-[54px] items-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-3 text-sm font-bold text-white hover:bg-[#1E3A5F]"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>
              {isEn ? "Follow my work visa ->" : "Je suis ma procédure ->"}
            </span>
          </Link>
        </div>
      </section>

      {/* FAQ aligned with JSON-LD */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="mb-5 font-display text-2xl font-extrabold text-[#0F2A4A]">
          {isEn ? "Frequently Asked Questions" : "Foire aux questions"}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {faq.map((item) => (
            <div key={item.question} className="rounded-2xl bg-[#FAF9F6] p-5">
              <h3 className="font-display text-base font-bold text-[#0F2A4A]">
                {item.question}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
