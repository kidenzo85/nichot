import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, FileText, Globe2, ShieldCheck } from "lucide-react";
import {
  getCountryBySlug,
  listBlogPostSummaries,
  listJobs,
  listOpportunities,
  listPrograms,
} from "@/db/repository";
import type { Locale } from "@/lib/i18n/config";
import {
  localizeCountry,
  localizeJobs,
  localizePrograms,
} from "@/lib/i18n/data-en";
import {
  getOpportunityCategoryMeta,
  localizeOpportunities,
} from "@/lib/opportunities-ui";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { JobCard } from "@/components/job-card";
import { JsonLd } from "@/components/json-ld";

export async function CountryDetailView({
  locale,
  slug,
}: {
  locale: Locale;
  slug: string;
}) {
  const isEn = locale === "en";
  const rawCountry = await getCountryBySlug(slug);
  if (!rawCountry) {
    notFound();
  }

  const country = localizeCountry(rawCountry, locale);
  const [rawPrograms, rawOpportunities, rawJobs, posts] = await Promise.all([
    listPrograms(country.slug),
    listOpportunities({ countrySlug: country.slug }),
    listJobs({ countrySlug: country.slug }),
    listBlogPostSummaries(false, locale),
  ]);

  const programs = localizePrograms(rawPrograms, locale);
  const opportunities = localizeOpportunities(rawOpportunities, locale);
  const jobs = localizeJobs(rawJobs, locale);
  const relatedPosts = posts.filter((p) => p.countrySlug === country.slug);

  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("countryDetail", locale, {
    slug: country.slug,
  })}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: country.seoTitle,
        description: country.seoDescription,
        inLanguage: locale,
        url: pageUrl,
        about: {
          "@type": "Country",
          name: country.name,
        },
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
            name: isEn ? "Countries" : "Pays",
            item: `${siteUrl}${localizedHref("countries", locale)}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: country.name,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="space-y-10">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref={localizedHref("countries", locale)}
        backLabel={isEn ? "<- Back to countries" : "<- Retour aux pays"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "Countries" : "Pays", href: localizedHref("countries", locale) },
          { label: country.name },
        ]}
      />

      {/* Country Header */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="text-5xl" aria-hidden="true">
              {country.flagEmoji}
            </span>
            <div>
              <CountryStatusBadge status={country.openStatus} />
              <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
                {isEn
                  ? `Work & Immigrate: ${country.name}`
                  : `Travailler et immigrer : ${country.name}`}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`${localizedHref("cvStudio", locale)}?standard=${country.cvStandardCode}`}
              className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 py-3 text-sm font-bold text-white hover:bg-[#0F766E]"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>
                {isEn
                  ? `Create ${country.name} Resume`
                  : `Créer un CV format ${country.name}`}
              </span>
            </Link>
            <a
              href={country.officialPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-bold text-[#0F2A4A] hover:bg-slate-100"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>
                {isEn ? "Official Government Portal" : "Portail officiel gouvernemental"}
              </span>
            </a>
          </div>
        </div>

        <p className="mt-5 max-w-4xl text-base leading-relaxed text-slate-700">
          {country.summary}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">
              {isEn ? "Typical salaries" : "Salaires constatés"}
            </p>
            <p className="mt-1 text-sm font-extrabold text-[#0F2A4A]">
              {country.averageSalaryMonthly}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">
              {isEn ? "Average timeline" : "Délai moyen"}
            </p>
            <p className="mt-1 text-sm font-extrabold text-[#0F766E]">
              {country.processingSpeedLabel}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">
              {isEn ? "Required languages" : "Langues demandées"}
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {country.languageRequirements}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">
              {isEn ? "Expected resume format" : "Format de CV exigé"}
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {country.cvStandardNotes}
            </p>
          </div>
        </div>
      </section>

      {/* Immigration Programs */}
      <section>
        <h2 className="mb-4 font-display text-2xl font-extrabold text-[#0F2A4A]">
          {isEn
            ? `Work Visas & Immigration Pathways (${programs.length})`
            : `Programmes d'immigration et visas de travail (${programs.length})`}
        </h2>

        {programs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700">
            <p>
              {isEn
                ? "This country primarily focuses on direct local hiring or regional mobility routes. Review the open jobs below and generate an aligned resume."
                : "Ce pays est principalement axé sur le recrutement local ou les passerelles de mobilité. Consultez les offres d'emploi ci-dessous et créez votre CV adapté."}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {programs.map((program) => (
              <article
                key={program.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                      {program.category}
                    </span>
                    <CountryStatusBadge status={program.status} />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0F2A4A]">
                    {program.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-700">{program.shortSummary}</p>
                  <div className="mt-4 space-y-1 text-xs text-slate-600">
                    <p>
                      <strong>
                        {isEn ? "Estimated official fees:" : "Frais officiels estimés :"}
                      </strong>{" "}
                      {program.estimatedCostLabel}
                    </p>
                    <p>
                      <strong>{isEn ? "Processing time:" : "Délai moyen :"}</strong>{" "}
                      {program.processingTimeLabel}
                    </p>
                    <p>
                      <strong>{isEn ? "Guided checklist:" : "Étapes guidées :"}</strong>{" "}
                      {program.steps.length}{" "}
                      {isEn
                        ? "steps with letter templates"
                        : "étapes avec modèles de lettres"}
                    </p>
                  </div>
                </div>

                <Link
                  href={localizedHref("programDetail", locale, {
                    slug: country.slug,
                    programSlug: program.slug,
                  })}
                  className="mt-5 flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-bold text-white hover:bg-[#1E3A5F]"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isEn ? "Follow Official Steps ->" : "Je suis ma procédure ->"}
                  </span>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Other Opportunities: Study, Scholarships, Visitor & Business */}
      {opportunities.length > 0 && (
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
              {isEn
                ? `Study, Scholarships, Visitor & Business in ${country.name} (${opportunities.length})`
                : `Études, Bourses, Visa Visiteur & Affaires : ${country.name} (${opportunities.length})`}
            </h2>
            <Link
              href={`${localizedHref("opportunities", locale)}?country=${country.slug}`}
              className="text-sm font-bold text-[#1D4ED8] hover:underline"
            >
              {isEn ? "All opportunities ->" : "Toutes les opportunités ->"}
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {opportunities.map((opp) => {
              const catMeta = getOpportunityCategoryMeta(opp.category, locale);
              return (
                <article
                  key={opp.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${catMeta.badgeClass}`}
                      >
                        {catMeta.label}
                      </span>
                      <CountryStatusBadge status={opp.status} />
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#0F2A4A]">
                      {opp.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-700">{opp.shortSummary}</p>
                    <p className="mt-3 text-xs font-semibold text-[#0F766E]">
                      {opp.fundingOrBudgetLabel} · {opp.intakeWindowLabel}
                    </p>
                  </div>

                  <Link
                    href={localizedHref("opportunityDetail", locale, {
                      slug: opp.slug,
                    })}
                    className="mt-5 flex min-h-[50px] items-center justify-center rounded-xl bg-[#0D9488] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0F766E]"
                  >
                    {isEn ? "View official steps ->" : "Voir les étapes ->"}
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Jobs in this country */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
            {isEn
              ? `Job openings in ${country.name} (${jobs.length})`
              : `Offres d'emploi en ${country.name} (${jobs.length})`}
          </h2>
          <Link
            href={`${localizedHref("jobs", locale)}?country=${country.slug}`}
            className="text-sm font-bold text-[#1D4ED8] hover:underline"
          >
            {isEn ? "Filter all openings ->" : "Filtrer toutes les offres ->"}
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      </section>

      {/* Related blog guides */}
      {relatedPosts.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-2xl font-extrabold text-[#0F2A4A]">
            {isEn
              ? `In-depth guides for ${country.name}`
              : `Guides détaillés sur ${country.name}`}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {relatedPosts.map((post) => (
              <Link
                key={post.id}
                href={localizedHref("blogDetail", locale, { slug: post.slug })}
                className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#0F2A4A]"
              >
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E]">
                  <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {post.category}
                </span>
                <h3 className="mt-1 font-display text-lg font-bold text-[#0F2A4A]">
                  {post.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">{post.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
