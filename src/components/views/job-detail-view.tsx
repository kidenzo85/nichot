import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Briefcase,
  Clock,
  ExternalLink,
  FileText,
  Globe2,
  Mail,
  MapPin,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  getCountryBySlug,
  getJobBySlugOrId,
  getPlatformPricingConfig,
  listCvProfilesByUser,
} from "@/db/repository";
import { DEFAULT_PLATFORM_PRICING } from "@/lib/pricing-defaults";
import { hasJobApplyAccess, resolveViewerEntitlements } from "@/lib/entitlements";
import type { Locale } from "@/lib/i18n/config";
import { localizeCountry, localizeJob } from "@/lib/i18n/data-en";
import { resolveJobContactEmail } from "@/lib/job-email";
import {
  formatJobExpirationBadge,
  getProgramBadgeLabel,
} from "@/lib/job-program-matcher";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { JsonLd } from "@/components/json-ld";
import { JobApplyClient } from "@/components/job-apply-client";
import type { CvProfileRecord } from "@/types/domain";

export async function JobDetailView({
  locale,
  slug,
}: {
  locale: Locale;
  slug: string;
}) {
  const isEn = locale === "en";
  const rawJob = await getJobBySlugOrId(slug);
  if (!rawJob) {
    notFound();
  }

  const [rawCountry, pricing] = await Promise.all([
    getCountryBySlug(rawJob.countrySlug),
    getPlatformPricingConfig().catch(() => DEFAULT_PLATFORM_PRICING),
  ]);
  const job = localizeJob(rawJob, locale);
  const country = rawCountry ? localizeCountry(rawCountry, locale) : null;
  const contactEmail =
    job.contactEmail?.trim() ||
    resolveJobContactEmail({
      company: job.company,
      applyUrl: job.applyUrl,
      countrySlug: job.countrySlug,
      description: job.description,
    });
  const expiryBadge = formatJobExpirationBadge(job.expiresAt, locale);
  const programSlugs = job.programSlugs ?? [];

  let initialUser: { fullName: string; email: string } | null = null;
  let savedCvs: CvProfileRecord[] = [];
  let canApplyDirect = false;
  try {
    const entitlements = await resolveViewerEntitlements();
    canApplyDirect = hasJobApplyAccess(entitlements, rawJob.id, rawJob.slug);
    if (entitlements.user) {
      initialUser = {
        fullName: entitlements.user.fullName,
        email: entitlements.user.email,
      };
      savedCvs = await listCvProfilesByUser(entitlements.user.id);
    }
  } catch {
    // Ignore when session cookies are unavailable
  }

  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("jobDetail", locale, { slug: job.slug })}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "JobPosting",
        title: job.title,
        description: job.description,
        datePosted: job.publishedAt,
        employmentType: job.contractType,
        inLanguage: locale,
        hiringOrganization: {
          "@type": "Organization",
          name: job.company,
        },
        jobLocation: {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            addressLocality: job.city,
            addressCountry: country?.countryCode || "FR",
          },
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
            name: isEn ? "Job Offers" : "Offres d'emploi",
            item: `${siteUrl}${localizedHref("jobs", locale)}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: job.title,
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
        backHref={localizedHref("jobs", locale)}
        backLabel={isEn ? "<- Back to jobs" : "<- Retour aux offres"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "Job Offers" : "Offres d'emploi", href: localizedHref("jobs", locale) },
          { label: job.title },
        ]}
      />

      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="flex flex-wrap items-center gap-2">
          {country && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
              <span>{country.flagEmoji}</span>
              <span>{country.name}</span>
            </span>
          )}
          {job.visaSponsorship ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isEn ? "Visa sponsorship available" : "Parrainage visa disponible"}
            </span>
          ) : (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-900">
              {isEn ? "Local role" : "Poste local"}
            </span>
          )}
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
            {job.sector}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
              expiryBadge.isExpired
                ? "bg-rose-100 text-rose-900"
                : expiryBadge.isExpiringSoon
                  ? "bg-amber-100 text-amber-900"
                  : "bg-slate-100 text-slate-700"
            }`}
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{expiryBadge.label}</span>
          </span>
        </div>

        <h1 className="mt-4 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          {job.title}
        </h1>

        <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Briefcase className="h-4 w-4 text-slate-400" aria-hidden="true" />
            {job.company}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
            {job.city}
          </span>
          <span className="text-[#0F766E]">{job.salaryLabel}</span>
          <span>{job.contractType}</span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <a
            href="#postuler"
            className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-6 py-3 text-base font-extrabold text-white shadow-sm hover:bg-[#0F766E]"
          >
            <Send className="h-5 w-5" aria-hidden="true" />
            <span>
              {isEn ? "Apply directly here" : "Postuler directement ici"}
            </span>
          </a>

          <Link
            href={`${localizedHref("cvStudio", locale)}?jobId=${encodeURIComponent(
              job.id
            )}&standard=${encodeURIComponent(job.countrySlug)}`}
            className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-6 py-3 text-base font-extrabold text-white shadow-sm hover:bg-[#1E3A5F]"
          >
            <FileText className="h-5 w-5" aria-hidden="true" />
            <span>
              {isEn
                ? "Build tailored ATS resume"
                : "Fabriquer mon CV ciblé"}
            </span>
          </Link>

          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-bold text-[#0F2A4A] hover:bg-slate-50"
          >
            <ExternalLink className="h-5 w-5" aria-hidden="true" />
            <span>
              {isEn ? "Apply on verified portal" : "Postuler sur le portail source"}
            </span>
          </a>
        </div>

        <div className="mt-8 grid gap-8 border-t border-slate-100 pt-8 md:grid-cols-3">
          <div className="space-y-4 md:col-span-2">
            <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
              {isEn ? "Job description" : "Description du poste"}
            </h2>
            <p className="text-base leading-relaxed text-slate-700">{job.description}</p>

            <h2 className="pt-2 font-display text-xl font-bold text-[#0F2A4A]">
              {isEn ? "Candidate profile & requirements" : "Profil et prérequis recherchés"}
            </h2>
            <ul className="space-y-2 text-sm text-slate-700">
              {job.requirements.map((req) => (
                <li key={req}>✓ {req}</li>
              ))}
            </ul>
          </div>

          <aside className="space-y-5 rounded-2xl bg-[#FAF9F6] p-5">
            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500">
                {isEn ? "Detected ATS keywords" : "Mots-clés ATS détectés"}
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#0F2A4A] shadow-2xs"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500">
                {isEn ? "Languages" : "Langues"}
              </h3>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {job.languages.join(" · ")}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500">
                {isEn ? "Hiring contact email" : "E-mail de candidature"}
              </h3>
              <a
                href={`mailto:${contactEmail}`}
                className="mt-1 inline-flex items-center gap-1.5 break-all text-sm font-bold text-[#0F766E] hover:underline"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{contactEmail}</span>
              </a>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500">
                {isEn ? "Source feed" : "Source de l'offre"}
              </h3>
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#0F2A4A] hover:underline"
              >
                <span>{job.sourceName}</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </a>
            </div>

            {(country || programSlugs.length > 0) && (
              <div className="border-t border-slate-200 pt-4">
                <p className="text-xs font-bold uppercase text-slate-500">
                  {isEn ? "Linked visa pathways" : "Programmes associés"}
                </p>
                {programSlugs.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {programSlugs.map((pSlug) => (
                      <Link
                        key={pSlug}
                        href={localizedHref("programDetail", locale, {
                          slug: job.countrySlug,
                          programSlug: pSlug,
                        })}
                        className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-[#0F766E] transition hover:bg-teal-100"
                      >
                        {getProgramBadgeLabel(pSlug, locale)}
                      </Link>
                    ))}
                  </div>
                )}
                {country && (
                  <Link
                    href={localizedHref("countryDetail", locale, { slug: country.slug })}
                    className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8] hover:underline"
                  >
                    <Globe2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isEn
                        ? `Explore work visas for ${country.name} ->`
                        : `Voir les visas et démarches pour ${country.name} ->`}
                    </span>
                  </Link>
                )}
              </div>
            )}
          </aside>
        </div>

        <JobApplyClient
          job={job}
          contactEmail={contactEmail}
          initialUser={initialUser}
          savedCvs={savedCvs}
          canApplyDirect={canApplyDirect}
          pricing={pricing}
        />
      </article>
    </div>
  );
}
