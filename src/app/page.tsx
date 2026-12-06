import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  FileText,
  Globe2,
  Plane,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  listBlogPosts,
  listCountries,
  listJobs,
  listMultinationalAlerts,
  listPrograms,
} from "@/db/repository";
import {
  detectVisitorCountryFromServer,
  getVisitorCountryOption,
  prioritizeByVisitorCountry,
} from "@/lib/geo";
import { GuidedStartAssistant } from "@/components/guided-start-assistant";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { JobCard } from "@/components/job-card";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ geo?: string }>;
}) {
  const sp = await searchParams;
  const [countries, programs, jobs, posts, multinationals, detectedVisitor] =
    await Promise.all([
      listCountries(),
      listPrograms(),
      listJobs(),
      listBlogPosts(),
      listMultinationalAlerts(),
      detectVisitorCountryFromServer(sp.geo),
    ]);

  const visitorOption = getVisitorCountryOption(detectedVisitor.slug);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nichot.vercel.app";

  // Mettre en priorité les pays ouverts internationaux + pays du visiteur pour les offres/implantations
  const sortedMultinationals = prioritizeByVisitorCountry(
    multinationals,
    detectedVisitor.slug,
    (m) => m.targetCountrySlug
  ).slice(0, 3);

  const localVisitorJobs = jobs.filter(
    (j) => j.countrySlug === detectedVisitor.slug && j.jobScope === "local"
  );
  const internationalFeatured = jobs.filter(
    (j) => j.jobScope === "international" && j.isFeatured
  );
  const featuredJobs = [...localVisitorJobs.slice(0, 2), ...internationalFeatured].slice(
    0,
    6
  );

  // Dans la grille pays d'accueil, garder Occident/Asie/Nouveaux Horizons en vedette + pays du visiteur en premier des marchés locaux
  const prioritizedCountries = prioritizeByVisitorCountry(
    countries,
    detectedVisitor.slug,
    (c) => c.slug
  );
  const featuredPosts = posts.slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Nichot",
        url: siteUrl,
        description:
          "Groupe de développeurs accompagné d'experts en immigration et ressources humaines pour travailler à l'étranger ou localement, simuler ses coûts et créer son CV ATS.",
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
    <div className="space-y-14">
      <JsonLd data={jsonLd} />

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-[#0F2A4A] via-[#133660] to-[#0D5D63] p-6 text-white shadow-xl sm:p-10 lg:p-12">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Occident · Océanie · Dubaï · Chine · Russie · {visitorOption.flagEmoji}{" "}
              {visitorOption.name}
            </span>

            <h1 className="font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
              Trouve ton travail à l&apos;étranger, suis ta procédure seul et crée ton CV gagnant.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Découvre les vrais programmes (Canada, Australie, Royaume-Uni, Portugal, Lituanie,
              Dubaï, Chine, Russie), simule ton budget réel avant de partir et fabrique un CV
              calqué sur le pays ou l&apos;offre visée.
            </p>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p className="font-display text-2xl font-extrabold text-white">
                  {countries.length}
                </p>
                <p className="text-xs text-slate-200">Pays couverts</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p className="font-display text-2xl font-extrabold text-emerald-300">
                  {programs.length}
                </p>
                <p className="text-xs text-slate-200">Procédures officielles</p>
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
                href="/procedures"
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#0F2A4A] shadow-sm transition hover:bg-slate-100"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Je suis ma procédure</span>
              </Link>
              <Link
                href="/cv-studio"
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Faire mon CV par pays</span>
              </Link>
              <Link
                href="/tarifs"
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-400/20 px-4 py-3 text-sm font-bold text-amber-100 transition hover:bg-amber-400/30 sm:hidden"
              >
                <span>⭐ Packs &amp; Tarifs</span>
              </Link>
            </div>
          </div>

          <div id="demarrer" className="scroll-mt-32 lg:col-span-6">
            <GuidedStartAssistant countries={prioritizedCountries} />
          </div>
        </div>
      </section>

      {/* Ruban des 4 outils phares */}
      <section aria-label="Accès directs outils" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/simulateur"
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-[#0D9488]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
            <Calculator className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-base font-extrabold text-[#0F2A4A]">
              Simulateur de coûts
            </p>
            <p className="text-xs text-slate-600">Estime ton budget réel en FCFA / €</p>
          </div>
        </Link>

        <Link
          href="/sans-visa"
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-[#0D9488]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Plane className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-base font-extrabold text-[#0F2A4A]">
              Pays sans visa
            </p>
            <p className="text-xs text-slate-600">
              Billet direct &amp; visa arrivée ({visitorOption.name})
            </p>
          </div>
        </Link>

        <Link
          href="/implantations"
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-[#0D9488]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-base font-extrabold text-[#0F2A4A]">
              Multinationales
            </p>
            <p className="text-xs text-slate-600">Grands projets qui s&apos;installent</p>
          </div>
        </Link>

        <Link
          href="/procedures"
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-[#0D9488]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
            <Globe2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-base font-extrabold text-[#0F2A4A]">
              Je suis ma procédure
            </p>
            <p className="text-xs text-slate-600">Visas guidés étape par étape</p>
          </div>
        </Link>
      </section>

      {/* Veille Multinationales adaptée au pays du visiteur */}
      <section aria-labelledby="section-multinationals">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              📍 Adapté à votre zone : {visitorOption.flagEmoji} {visitorOption.name}
            </span>
            <h2
              id="section-multinationals"
              className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl"
            >
              Multinationales qui s&apos;installent &amp; grands recrutements
            </h2>
            <p className="mt-1 text-base text-slate-600">
              Découvrez les groupes qui recrutent massivement près de chez vous ou à
              l&apos;international, avec les spécialités exactes demandées.
            </p>
          </div>
          <Link
            href="/implantations"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#0F2A4A] hover:bg-slate-50"
          >
            <span>Voir les {multinationals.length} projets</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {sortedMultinationals.map((alert) => {
            const isLocal = alert.targetCountrySlug === detectedVisitor.slug;
            return (
              <article
                key={alert.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs ${
                  isLocal ? "border-[#0D9488] ring-1 ring-[#0D9488]/30" : "border-slate-200"
                }`}
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[#0F2A4A]">
                      {alert.city}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-900">
                      ~{alert.estimatedJobsCount} postes
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                    {alert.companyName}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                    {alert.investmentSummary}
                  </p>
                  <p className="mt-3 text-xs font-bold text-[#0F766E]">
                    Profils : {alert.targetProfiles.slice(0, 2).join(" · ")}
                  </p>
                </div>
                <Link
                  href="/implantations"
                  className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#1D4ED8] hover:underline"
                >
                  <span>Voir les profils recherchés</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </article>
            );
          })}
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
              Pays ouverts à la main-d&apos;œuvre et nouveaux horizons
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
          {prioritizedCountries.slice(0, 8).map((country) => {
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
                    {countryProgramCount > 0
                      ? `${countryProgramCount} programme(s) & offres →`
                      : "Offres locales & mobilité →"}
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
              Offres locales ({visitorOption.name}) et internationales
            </h2>
            <p className="mt-1 text-base text-slate-600">
              Clique sur « CV pour cette offre » pour fabriquer un CV calqué sur l&apos;annonce en
              un clic.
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
            Un collectif de développeurs entouré d&apos;experts immigration et RH pour te guider du
            début à la fin.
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
              Génère ton CV au format exact du Canada, de l&apos;Australie, du Royaume-Uni, de la
              Lituanie, de la France, de Dubaï, de la Chine ou de la Russie, ou adapté à une offre.
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF9F6] p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-[#1D4ED8]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
              2. Je suis ma procédure &amp; Coûts
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Simule le budget réel de ton départ, teste ton éligibilité gratuitement et coche
              chaque étape avec nos modèles de lettres officielles.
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
              Notre moteur vérifie et synchronise automatiquement les offres, les implantations et
              les programmes à intervalle régulier configurable.
            </p>
          </div>
        </div>

        <Link
          href="/a-propos"
          className="mt-6 inline-flex min-h-[48px] items-center gap-2 text-base font-bold text-[#1D4ED8] hover:underline"
        >
          <span>Découvrir l&apos;équipe et la mission Nichot</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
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
              Des chiffres précis, des comparatifs clairs et des réponses directes pour éviter les
              erreurs.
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
