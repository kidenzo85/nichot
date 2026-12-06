import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, Globe2, ShieldCheck, Sparkles } from "lucide-react";
import { listBlogPosts, listCountries, listJobs, listPrograms } from "@/db/repository";
import { GuidedStartAssistant } from "@/components/guided-start-assistant";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { JobCard } from "@/components/job-card";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [countries, programs, jobs, posts] = await Promise.all([
    listCountries(),
    listPrograms(),
    listJobs(),
    listBlogPosts(),
  ]);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nichot.vercel.app";
  const featuredJobs = jobs.filter((j) => j.isFeatured).slice(0, 6);
  const featuredPosts = posts.slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Nichot",
        url: siteUrl,
        description:
          "Plateforme d'opportunités de travail locales et internationales, procédures d'immigration guidées par pays et générateur de CV ATS multi-standards.",
      },
      {
        "@type": "WebSite",
        name: "Nichot",
        url: siteUrl,
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl}/emplois?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <div className="space-y-16">
      <JsonLd data={jsonLd} />

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-[#0F2A4A] via-[#133660] to-[#0D5D63] p-6 text-white shadow-xl sm:p-10 lg:p-12">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Occident · Chine · Russie · Emplois Locaux
            </span>

            <h1 className="font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
              Trouve ton travail à l&apos;étranger, suis ta procédure seul et crée ton CV gagnant.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Découvre les vrais programmes d&apos;immigration (Entrée Express, Contrat de travail,
              MIGRIS, Passeport Talent, Visa Z, HQS), les offres qui recrutent et fabrique en
              2 minutes un CV adapté au pays ou à l&apos;offre visée.
            </p>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p className="font-display text-2xl font-extrabold text-white">
                  {countries.length}
                </p>
                <p className="text-xs text-slate-200">Pays analysés</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p className="font-display text-2xl font-extrabold text-emerald-300">
                  {programs.length}
                </p>
                <p className="text-xs text-slate-200">Programmes officiels</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p className="font-display text-2xl font-extrabold text-amber-300">
                  {jobs.length}+
                </p>
                <p className="text-xs text-slate-200">Offres actives</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/cv-studio"
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#0F2A4A] shadow-sm transition hover:bg-slate-100"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Créer mon CV par pays</span>
              </Link>
              <Link
                href="/pays"
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
              >
                <Globe2 className="h-4 w-4" aria-hidden="true" />
                <span>Explorer tous les pays</span>
              </Link>
              <Link
                href="/tarifs"
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-400/20 px-4 py-3 text-sm font-bold text-amber-100 transition hover:bg-amber-400/30 sm:hidden"
              >
                <span>⭐ Packs &amp; Tarifs</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <GuidedStartAssistant countries={countries} />
          </div>
        </div>
      </section>

      {/* Pays ouverts à l'immigration */}
      <section aria-labelledby="section-countries">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="section-countries"
              className="font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl"
            >
              Pays ouverts et nouveaux horizons
            </h2>
            <p className="mt-1 text-base text-slate-600">
              Compare les salaires, les délais et les programmes disponibles dans chaque destination.
            </p>
          </div>
          <Link
            href="/pays"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#0F2A4A] hover:bg-slate-50"
          >
            <span>Voir les {countries.length} pays</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {countries.map((country) => {
            const countryProgramCount = programs.filter(
              (p) => p.countrySlug === country.slug
            ).length;
            return (
              <Link
                key={country.id}
                href={`/pays/${country.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#0F2A4A]/40 hover:shadow-md"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-3xl" aria-hidden="true">
                      {country.flagEmoji}
                    </span>
                    <CountryStatusBadge status={country.openStatus} />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0F2A4A] group-hover:text-[#1D4ED8]">
                    {country.name}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                    {country.summary}
                  </p>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                  <p className="font-semibold text-slate-700">
                    💰 {country.averageSalaryMonthly}
                  </p>
                  <p className="font-semibold text-[#0F766E]">
                    ⏱️ {country.processingSpeedLabel}
                  </p>
                  <p className="font-bold text-[#1D4ED8]">
                    {countryProgramCount} programme(s) &amp; offres →
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Offres d'emploi internationales & locales */}
      <section aria-labelledby="section-jobs">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="section-jobs"
              className="font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl"
            >
              Offres d&apos;emploi internationales et locales
            </h2>
            <p className="mt-1 text-base text-slate-600">
              Clique sur « CV pour cette offre » pour fabriquer un CV calqué sur l&apos;annonce en un clic.
            </p>
          </div>
          <Link
            href="/emplois"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1E3A5F]"
          >
            <span>Toutes les offres ({jobs.length})</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featuredJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      </section>

      {/* Valeur ajoutée : Comment ça marche simplement */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl">
            Une méthode claire, sans intermédiaire coûteux
          </h2>
          <p className="mt-2 text-base text-slate-600">
            Tout ce dont tu as besoin pour candidater sérieusement et gérer tes démarches toi-même.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl bg-[#FAF9F6] p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-[#0F766E]">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
              1. Studio CV Multi-Pays &amp; Offre
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Génère ton CV au format exact du Canada, de la Lituanie, de la France, du Cameroun,
              de la Chine ou de la Russie, ou adapté mot pour mot à une offre d&apos;emploi précise.
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF9F6] p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-[#1D4ED8]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
              2. Procédures Guidées Pas-à-Pas
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Teste ton éligibilité gratuitement en 60 secondes, puis débloque la checklist exacte,
              les modèles de lettres officielles et le budget converti dans ta devise.
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF9F6] p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
              3. Données Actualisées en Continu
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Notre moteur vérifie et synchronise automatiquement les offres et les statuts
              d&apos;ouverture des programmes à intervalle régulier configurable.
            </p>
          </div>
        </div>
      </section>

      {/* Derniers articles SEO / AIO / GEO */}
      <section aria-labelledby="section-blog">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="section-blog"
              className="font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl"
            >
              Guides pratiques et actualités vérifiées
            </h2>
            <p className="mt-1 text-base text-slate-600">
              Des chiffres précis, des comparatifs clairs et des réponses directes pour éviter les erreurs.
            </p>
          </div>
          <Link
            href="/blog"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#0F2A4A] hover:bg-slate-50"
          >
            <span>Lire tous les guides</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {featuredPosts.map((post) => (
            <article
              key={post.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md"
            >
              <div>
                <div className="mb-3 flex items-center justify-between text-xs font-bold">
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-[#0F766E]">
                    {post.category}
                  </span>
                  <span className="text-slate-500">{post.readingTimeMinutes} min de lecture</span>
                </div>
                <h3 className="font-display text-lg font-bold leading-snug text-[#0F2A4A]">
                  <Link href={`/blog/${post.slug}`} className="hover:underline">
                    {post.title}
                  </Link>
                </h3>
                <p className="mt-2 line-clamp-3 text-sm text-slate-600">{post.excerpt}</p>
              </div>
              <Link
                href={`/blog/${post.slug}`}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8] hover:underline"
              >
                <span>Lire le guide complet</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
