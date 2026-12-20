import Link from "next/link";
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Calculator,
  CheckCircle2,
  FileText,
  Globe2,
  GraduationCap,
  Plane,
  ShieldCheck,
} from "lucide-react";
import {
  getPlatformStats,
  listBlogPostSummaries,
  listCountries,
  listJobs,
  listMultinationalAlerts,
  listOpportunities,
  listPrograms,
} from "@/db/repository";
import {
  detectVisitorCountryFromServer,
  getVisitorCountryOption,
  prioritizeByVisitorCountry,
} from "@/lib/geo";
import type { Locale } from "@/lib/i18n/config";
import {
  getLocalizedCountryLabel,
  localizeCountries,
  localizeJobs,
  localizeMultinationals,
  localizePrograms,
} from "@/lib/i18n/data-en";
import {
  getOpportunityCategoryMeta,
  localizeOpportunities,
} from "@/lib/opportunities-ui";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { GuidedStartAssistant } from "@/components/guided-start-assistant";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { JobCard } from "@/components/job-card";
import { JsonLd } from "@/components/json-ld";

export async function HomeView({
  locale,
  geo,
}: {
  locale: Locale;
  geo?: string;
}) {
  const isEn = locale === "en";
  const [
    rawCountries,
    rawPrograms,
    rawOpportunities,
    rawJobs,
    posts,
    rawMultinationals,
    stats,
    detectedVisitor,
  ] = await Promise.all([
    listCountries(),
    listPrograms(),
    listOpportunities(),
    listJobs(),
    listBlogPostSummaries(false, locale),
    listMultinationalAlerts(),
    getPlatformStats(),
    detectVisitorCountryFromServer(geo),
  ]);
  const totalJobsCount = Math.max(stats.jobsCount, rawJobs.length);

  const countries = localizeCountries(rawCountries, locale);
  const programs = localizePrograms(rawPrograms, locale);
  const opportunities = localizeOpportunities(rawOpportunities, locale);
  const featuredOpportunities = opportunities.filter((o) => o.isFeatured).slice(0, 4);
  const jobs = localizeJobs(rawJobs, locale);
  const multinationals = localizeMultinationals(rawMultinationals, locale);

  const visitorOption = getVisitorCountryOption(detectedVisitor.slug);
  const visitorCountryLabel = getLocalizedCountryLabel(visitorOption, locale);
  const siteUrl = await resolveRequestSiteUrl();

  const sortedMultinationals = prioritizeByVisitorCountry(
    multinationals,
    detectedVisitor.slug,
    (m) => m.targetCountrySlug
  ).slice(0, 3);

  const localVisitorJobs = jobs.filter(
    (j) => j.countrySlug === detectedVisitor.slug && j.jobScope === "local"
  );
  const regionalLocalJobs =
    localVisitorJobs.length > 0
      ? localVisitorJobs
      : jobs.filter((j) => j.jobScope === "local");
  const internationalPool = [
    ...jobs.filter((j) => j.jobScope === "international" && j.isFeatured),
    ...jobs.filter((j) => j.jobScope === "international" && !j.isFeatured),
  ];
  const featuredJobs = [...regionalLocalJobs.slice(0, 2), ...internationalPool].slice(
    0,
    6
  );

  const prioritizedCountries = prioritizeByVisitorCountry(
    countries,
    detectedVisitor.slug,
    (c) => c.slug
  );
  const featuredPosts = posts.slice(0, 3);

  const orgId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;
  const pageUrl = isEn ? `${siteUrl}/en` : siteUrl;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: "Nichot",
        url: siteUrl,
        availableLanguage: ["fr", "en"],
        knowsAbout: isEn
          ? [
              "Work visa immigration",
              "Canada Express Entry",
              "Germany Opportunity Card (Chancenkarte)",
              "UK Skilled Worker Visa",
              "France Talent Passport",
              "EU Blue Card Lithuania, Spain, Belgium, Luxembourg",
              "Switzerland Work Permit B & Netherlands Kennismigrant",
              "Ireland Critical Skills Employment Permit",
              "ATS Resume formatting",
              "Sponsored international jobs",
            ]
          : [
              "Immigration professionnelle",
              "Visa de travail",
              "Entrée Express Canada",
              "Passeport Talent France",
              "Chancenkarte Allemagne",
              "Permis de travail MIGRIS Lituanie",
              "Carte Bleue UE Espagne, Belgique et Luxembourg",
              "Permis B Suisse, Kennismigrant Pays-Bas et Critical Skills Irlande",
              "CV ATS multi-pays",
              "Offres d'emploi avec parrainage visa",
            ],
        description: isEn
          ? `Engineering team paired with immigration consultants and HR specialists for finding sponsored international or local jobs, simulating costs, and building ATS resumes across ${countries.length} countries.`
          : `Groupe de développeurs accompagné d'experts en immigration et ressources humaines pour travailler à l'étranger ou localement, simuler ses coûts et créer son CV ATS sur ${countries.length} pays.`,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: "Nichot",
        url: pageUrl,
        inLanguage: ["fr", "en"],
        publisher: { "@id": orgId },
        potentialAction: {
          "@type": "SearchAction",
          target: isEn
            ? `${siteUrl}/en/jobs?q={search_term_string}`
            : `${siteUrl}/emplois?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: isEn
          ? "Nichot | Visa Sponsorship Jobs Abroad, Work Visas & ATS Resume"
          : "Nichot | Offres Emploi International Visa, Procédures & CV ATS",
        inLanguage: locale,
        isPartOf: { "@id": websiteId },
        about: { "@id": orgId },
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
              <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isEn
                ? `Americas · Europe · Oceania · Dubai · Asia · ${visitorOption.flagEmoji} ${visitorCountryLabel}`
                : `Occident · Océanie · Dubaï · Chine · Russie · ${visitorOption.flagEmoji} ${visitorCountryLabel}`}
            </span>

            <h1 className="font-display text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
              {isEn
                ? "Find work abroad, follow official visa steps yourself, and build an ATS resume."
                : "Trouve ton travail à l'étranger, suis ta procédure seul et crée ton CV gagnant."}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              {isEn
                ? "Explore verified official pathways (Canada, USA, UK, France, Germany, Switzerland, Belgium, Luxembourg, Netherlands, Ireland, Spain, Portugal, Lithuania, Australia, New Zealand, Dubai, China), simulate total upfront costs before applying, and format a tailored resume."
                : "Découvre les vrais programmes (Canada, États-Unis, Royaume-Uni, France, Allemagne, Suisse, Belgique, Luxembourg, Pays-Bas, Irlande, Espagne, Portugal, Lituanie, Australie, Nouvelle-Zélande, Dubaï, Chine, Russie), simule ton budget réel avant de partir et fabrique un CV calqué sur le pays ou l'offre visée."}
            </p>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p className="font-display text-2xl font-extrabold text-white">
                  {countries.length}
                </p>
                <p className="text-xs text-slate-200">
                  {isEn ? "Countries covered" : "Pays couverts"}
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p className="font-display text-2xl font-extrabold text-emerald-300">
                  {programs.length}
                </p>
                <p className="text-xs text-slate-200">
                  {isEn ? "Official pathways" : "Procédures officielles"}
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <p className="font-display text-2xl font-extrabold text-amber-300">
                  {totalJobsCount}+
                </p>
                <p className="text-xs text-slate-200">
                  {isEn ? "Active openings" : "Offres actives"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={localizedHref("procedures", locale)}
                prefetch={true}
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#0F2A4A] shadow-sm transition active:scale-[0.98] hover:bg-slate-100"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{isEn ? "Track My Visa Procedure" : "Je suis ma procédure"}</span>
              </Link>
              <Link
                href={localizedHref("cvStudio", locale)}
                prefetch={true}
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white transition active:scale-[0.98] hover:bg-white/20"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>{isEn ? "Build Country ATS Resume" : "Faire mon CV par pays"}</span>
              </Link>
              <Link
                href={localizedHref("pricing", locale)}
                prefetch={true}
                className="inline-flex min-h-[54px] items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-400/20 px-4 py-3 text-sm font-bold text-amber-100 transition active:scale-[0.98] hover:bg-amber-400/30 sm:hidden"
              >
                <span>{isEn ? "Packs & Pricing" : "Packs & Tarifs"}</span>
              </Link>
            </div>
          </div>

          <div id="demarrer" className="scroll-mt-32 lg:col-span-6">
            <GuidedStartAssistant countries={prioritizedCountries} />
          </div>
        </div>
      </section>

      {/* Core 4 tools ribbon */}
      <section
        aria-label={isEn ? "Direct access to platform tools" : "Accès directs outils"}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Link
          href={localizedHref("simulator", locale)}
          prefetch={true}
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition active:scale-[0.98] hover:border-[#0D9488]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
            <Calculator className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-base font-extrabold text-[#0F2A4A]">
              {isEn ? "Cost Calculator" : "Simulateur de coûts"}
            </p>
            <p className="text-xs text-slate-600">
              {isEn
                ? "Estimate total budget in EUR / USD / XAF"
                : "Estime ton budget réel en FCFA / €"}
            </p>
          </div>
        </Link>

        <Link
          href={localizedHref("visaFree", locale)}
          prefetch={true}
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition active:scale-[0.98] hover:border-[#0D9488]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Plane className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-base font-extrabold text-[#0F2A4A]">
              {isEn ? "Visa-Free Travel" : "Pays sans visa"}
            </p>
            <p className="text-xs text-slate-600">
              {isEn
                ? `Direct entry & e-Visas (${visitorCountryLabel})`
                : `Billet direct & visa arrivée (${visitorCountryLabel})`}
            </p>
          </div>
        </Link>

        <Link
          href={localizedHref("multinationals", locale)}
          prefetch={true}
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition active:scale-[0.98] hover:border-[#0D9488]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-base font-extrabold text-[#0F2A4A]">
              {isEn ? "Multinationals" : "Multinationales"}
            </p>
            <p className="text-xs text-slate-600">
              {isEn
                ? "Major projects expanding & hiring"
                : "Grands projets qui s'installent"}
            </p>
          </div>
        </Link>

        <Link
          href={localizedHref("procedures", locale)}
          prefetch={true}
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition active:scale-[0.98] hover:border-[#0D9488]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
            <Globe2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-base font-extrabold text-[#0F2A4A]">
              {isEn ? "Work Visa Pathways" : "Je suis ma procédure"}
            </p>
            <p className="text-xs text-slate-600">
              {isEn
                ? "Step-by-step official checklists"
                : "Visas guidés étape par étape"}
            </p>
          </div>
        </Link>
      </section>

      {/* Multinational watch tailored to visitor region */}
      <section aria-labelledby="section-multinationals">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              {isEn ? "Tailored to your zone:" : "Adapté à votre zone :"}{" "}
              {visitorOption.flagEmoji} {visitorCountryLabel}
            </span>
            <h2
              id="section-multinationals"
              className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl"
            >
              {isEn
                ? "Expanding multinationals & large-scale hiring"
                : "Multinationales qui s'installent & grands recrutements"}
            </h2>
            <p className="mt-1 text-base text-slate-600">
              {isEn
                ? "Track corporations launching operations nearby or internationally, with planned headcount and exact skill profiles."
                : "Découvrez les groupes qui recrutent massivement près de chez vous ou à l'international, avec les spécialités exactes demandées."}
            </p>
          </div>
          <Link
            href={localizedHref("multinationals", locale)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#0F2A4A] hover:bg-slate-50"
          >
            <span>
              {isEn
                ? `View all ${multinationals.length} projects`
                : `Voir les ${multinationals.length} projets`}
            </span>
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
                      {isEn
                        ? `~${alert.estimatedJobsCount} jobs`
                        : `~${alert.estimatedJobsCount} postes`}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                    {alert.companyName}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                    {alert.investmentSummary}
                  </p>
                  <p className="mt-3 text-xs font-bold text-[#0F766E]">
                    {isEn ? "Roles: " : "Profils : "}
                    {alert.targetProfiles.slice(0, 2).join(" · ")}
                  </p>
                </div>
                <Link
                  href={localizedHref("multinationals", locale)}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#1D4ED8] hover:underline"
                >
                  <span>
                    {isEn ? "See priority skill profiles" : "Voir les profils recherchés"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* Open countries section */}
      <section aria-labelledby="section-countries">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="section-countries"
              className="font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl"
            >
              {isEn
                ? "Countries open for skilled workers & new horizons"
                : "Pays ouverts à la main-d'œuvre et nouveaux horizons"}
            </h2>
            <p className="mt-1 text-base text-slate-600">
              {isEn
                ? "Compare gross salaries, processing timelines, and official pathways across each destination."
                : "Compare les salaires, les délais et les programmes disponibles dans chaque destination."}
            </p>
          </div>
          <Link
            href={localizedHref("countries", locale)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#0F2A4A] hover:bg-slate-50"
          >
            <span>
              {isEn
                ? `View all ${countries.length} countries`
                : `Voir les ${countries.length} pays`}
            </span>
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
                href={localizedHref("countryDetail", locale, { slug: country.slug })}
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
                    {isEn ? "Typical pay: " : "Salaire indicatif : "}
                    {country.averageSalaryMonthly}
                  </p>
                  <p className="font-semibold text-[#0F766E]">
                    {isEn ? "Timeline: " : "Délai : "}
                    {country.processingSpeedLabel}
                  </p>
                  <p className="font-bold text-[#1D4ED8]">
                    {countryProgramCount > 0
                      ? isEn
                        ? `${countryProgramCount} program(s) & jobs ->`
                        : `${countryProgramCount} programme(s) & offres ->`
                      : isEn
                        ? "Local jobs & mobility ->"
                        : "Offres locales & mobilité ->"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        {prioritizedCountries.length > 8 && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#0F2A4A]">
                  {isEn
                    ? "More destinations with official pathways"
                    : "Autres destinations avec programmes officiels"}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {isEn
                    ? "Click any country to view salaries, official visas, and open jobs."
                    : "Clique sur un pays pour voir ses salaires, ses visas officiels et ses offres d'emploi."}
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {prioritizedCountries.length - 8}{" "}
                {isEn ? "more countries" : "autres pays"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {prioritizedCountries.slice(8).map((country) => {
                const countryProgramCount = programs.filter(
                  (p) => p.countrySlug === country.slug
                ).length;
                return (
                  <Link
                    key={country.id}
                    href={localizedHref("countryDetail", locale, { slug: country.slug })}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0F2A4A] transition hover:border-[#0F2A4A]/40 hover:bg-white hover:shadow-xs"
                  >
                    <span className="text-base" aria-hidden="true">
                      {country.flagEmoji}
                    </span>
                    <span>{country.name}</span>
                    {countryProgramCount > 0 ? (
                      <span className="rounded-md bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
                        {countryProgramCount} {countryProgramCount > 1 ? "visas" : "visa"}
                      </span>
                    ) : (
                      <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                        Local
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Featured International & Local Jobs */}
      <section aria-labelledby="section-jobs">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="section-jobs"
              className="font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl"
            >
              {isEn
                ? `Local (${visitorCountryLabel}) and international job openings`
                : `Offres locales (${visitorCountryLabel}) et internationales`}
            </h2>
            <p className="mt-1 text-base text-slate-600">
              {isEn
                ? 'Click "Resume for this job" to tailor an ATS resume directly to the listing requirements.'
                : "Clique sur « CV pour cette offre » pour fabriquer un CV calqué sur l'annonce en un clic."}
            </p>
          </div>
          <Link
            href={localizedHref("jobs", locale)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1E3A5F]"
          >
            <span>
              {isEn ? `All job openings (${totalJobsCount})` : `Toutes les offres (${totalJobsCount})`}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {featuredJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      </section>

      {/* Study, Scholarships, Visitor & Business Opportunities (Weekly Synced) */}
      <section aria-labelledby="section-opportunities">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
              {isEn ? "Auto-updated every week" : "Mis à jour chaque semaine"}
            </span>
            <h2
              id="section-opportunities"
              className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl"
            >
              {isEn
                ? "Study, Scholarships, Visitor & Business Visas"
                : "Autres opportunités : Études, Bourses, Visiteur & Affaires"}
            </h2>
            <p className="mt-1 text-base text-slate-600">
              {isEn
                ? "Prepare university admissions, 100% funded scholarships, Dubai or Canada visitor stays, and China M-Visa sourcing trips step by step."
                : "Prépare seul tes études à l'étranger, une bourse financée, un visa visiteur (Dubaï, Canada, Chine) ou un visa d'affaires sans intermédiaire."}
            </p>
          </div>
          <Link
            href={localizedHref("opportunities", locale)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F766E]"
          >
            <span>
              {isEn
                ? `Explore ${opportunities.length} pathways`
                : `Voir les ${opportunities.length} opportunités`}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              {
                category: "etudes",
                label: isEn ? "Study Abroad" : "Études",
                icon: GraduationCap,
                tone: "bg-indigo-50 text-indigo-800 border-indigo-200",
              },
              {
                category: "bourse",
                label: isEn ? "Scholarships" : "Bourses",
                icon: Award,
                tone: "bg-amber-50 text-amber-900 border-amber-200",
              },
              {
                category: "visiteur",
                label: isEn ? "Visitor Visa" : "Visa Visiteur",
                icon: Plane,
                tone: "bg-teal-50 text-[#0F766E] border-teal-200",
              },
              {
                category: "affaires",
                label: isEn ? "Business Visa" : "Visa d'Affaires",
                icon: Briefcase,
                tone: "bg-blue-50 text-[#1D4ED8] border-blue-200",
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.category}
                href={`${localizedHref("opportunities", locale)}?category=${item.category}`}
                className={`flex min-h-[56px] items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-bold transition hover:shadow-xs ${item.tone}`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {featuredOpportunities.map((opp) => {
            const catMeta = getOpportunityCategoryMeta(opp.category, locale);
            const countryObj = countries.find((c) => c.slug === opp.countrySlug);
            return (
              <Link
                key={opp.id}
                href={localizedHref("opportunityDetail", locale, { slug: opp.slug })}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#0D9488] hover:shadow-md"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${catMeta.badgeClass}`}
                    >
                      {catMeta.shortLabel}
                    </span>
                    <span className="text-sm" aria-hidden="true">
                      {countryObj?.flagEmoji || "🌍"}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-extrabold leading-snug text-[#0F2A4A]">
                    {opp.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {opp.shortSummary}
                  </p>
                </div>
                <p className="mt-4 text-xs font-bold text-[#0F766E]">
                  {isEn ? "View checklist ->" : "Voir les étapes ->"}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Method / Value prop */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl">
            {isEn
              ? "A transparent workflow without costly middlemen"
              : "Une méthode claire, sans intermédiaire coûteux"}
          </h2>
          <p className="mt-2 text-base text-slate-600">
            {isEn
              ? "Built by software engineers alongside immigration and HR specialists to guide you cleanly from exploration to filing."
              : "Un collectif de développeurs entouré d'experts immigration et RH pour te guider du début à la fin."}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl bg-[#FAF9F6] p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-[#0F766E]">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
              {isEn
                ? "1. Multi-Country & Job-Targeted ATS Resume"
                : "1. Studio CV Multi-Pays & Offre"}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {isEn
                ? "Generate a resume following exact formatting rules for Canada, Australia, the UK, Lithuania, France, Germany, Dubai, China, or Russia."
                : "Génère ton CV au format exact du Canada, de l'Australie, du Royaume-Uni, de la Lituanie, de la France, de Dubaï, de la Chine ou de la Russie, ou adapté à une offre."}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF9F6] p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-[#1D4ED8]">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
              {isEn
                ? "2. Visa Tracker & Cost Calculator"
                : "2. Je suis ma procédure & Coûts"}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {isEn
                ? "Estimate your full relocation budget upfront, run a 60-second eligibility test for free, and check off every step with official letter templates."
                : "Simule le budget réel de ton départ, teste ton éligibilité gratuitement et coche chaque étape avec nos modèles de lettres officielles."}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF9F6] p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
              {isEn ? "3. Continuously Synced Feeds" : "3. Données Actualisées en Continu"}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {isEn
                ? "Our sync engine refreshes job feeds, multinational project expansion alerts, and official visa program statuses on a regular automated schedule."
                : "Notre moteur vérifie et synchronise automatiquement les offres, les implantations et les programmes à intervalle régulier configurable."}
            </p>
          </div>
        </div>

        <Link
          href={localizedHref("about", locale)}
          className="mt-6 inline-flex min-h-[48px] items-center gap-2 text-base font-bold text-[#1D4ED8] hover:underline"
        >
          <span>
            {isEn
              ? "Meet the Nichot engineering & advisory team"
              : "Découvrir l'équipe et la mission Nichot"}
          </span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>

      {/* Latest verified guides */}
      <section aria-labelledby="section-blog">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="section-blog"
              className="font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl"
            >
              {isEn
                ? "Verified 2026 Immigration Guides & News"
                : "Guides pratiques et actualités vérifiées"}
            </h2>
            <p className="mt-1 text-base text-slate-600">
              {isEn
                ? "Exact government fee tables, country comparisons, and direct answers to avoid costly mistakes."
                : "Des chiffres précis, des comparatifs clairs et des réponses directes pour éviter les erreurs."}
            </p>
          </div>
          <Link
            href={localizedHref("blog", locale)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#0F2A4A] hover:bg-slate-50"
          >
            <span>{isEn ? "Read all guides" : "Lire tous les guides"}</span>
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
                  <span className="text-slate-500">
                    {isEn
                      ? `${post.readingTimeMinutes} min read`
                      : `${post.readingTimeMinutes} min de lecture`}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold leading-snug text-[#0F2A4A]">
                  <Link
                    href={localizedHref("blogDetail", locale, { slug: post.slug })}
                    className="hover:underline"
                  >
                    {post.title}
                  </Link>
                </h3>
                <p className="mt-2 line-clamp-3 text-sm text-slate-600">{post.excerpt}</p>
              </div>
              <Link
                href={localizedHref("blogDetail", locale, { slug: post.slug })}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8] hover:underline"
              >
                <span>{isEn ? "Read full guide" : "Lire le guide complet"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
