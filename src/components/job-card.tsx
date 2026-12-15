"use client";

import Link from "next/link";
import { Briefcase, Clock, FileText, Mail, MapPin, ShieldCheck } from "lucide-react";
import { findVisitorCountryOption } from "@/lib/geo-shared";
import { resolveJobContactEmail } from "@/lib/job-email";
import {
  formatJobExpirationBadge,
  getProgramBadgeLabel,
} from "@/lib/job-program-matcher";
import { useLocale } from "./locale-provider";
import { localizedHref } from "@/lib/i18n/routes";
import { COUNTRY_NAME_EN_BY_SLUG, getLocalizedCountryLabel } from "@/lib/i18n/data-en";
import type { JobRecord } from "@/types/domain";

const COUNTRY_META: Record<string, { flag: string; labelFr: string; labelEn: string }> = {
  canada: { flag: "🇨🇦", labelFr: "Canada", labelEn: "Canada" },
  lituanie: { flag: "🇱🇹", labelFr: "Lituanie", labelEn: "Lithuania" },
  france: { flag: "🇫🇷", labelFr: "France", labelEn: "France" },
  allemagne: { flag: "🇩🇪", labelFr: "Allemagne", labelEn: "Germany" },
  chine: { flag: "🇨🇳", labelFr: "Chine", labelEn: "China" },
  russie: { flag: "🇷🇺", labelFr: "Russie", labelEn: "Russia" },
  usa: { flag: "🇺🇸", labelFr: "États-Unis", labelEn: "United States" },
  cameroun: { flag: "🇨🇲", labelFr: "Cameroun", labelEn: "Cameroon" },
  australie: { flag: "🇦🇺", labelFr: "Australie", labelEn: "Australia" },
  "royaume-uni": { flag: "🇬🇧", labelFr: "Royaume-Uni", labelEn: "United Kingdom" },
  portugal: { flag: "🇵🇹", labelFr: "Portugal", labelEn: "Portugal" },
  "nouvelle-zelande": { flag: "🇳🇿", labelFr: "Nouvelle-Zélande", labelEn: "New Zealand" },
  emirats: { flag: "🇦🇪", labelFr: "Émirats / Dubaï", labelEn: "UAE / Dubai" },
  espagne: { flag: "🇪🇸", labelFr: "Espagne", labelEn: "Spain" },
  "pays-bas": { flag: "🇳🇱", labelFr: "Pays-Bas", labelEn: "Netherlands" },
  irlande: { flag: "🇮🇪", labelFr: "Irlande", labelEn: "Ireland" },
  suisse: { flag: "🇨🇭", labelFr: "Suisse", labelEn: "Switzerland" },
  belgique: { flag: "🇧🇪", labelFr: "Belgique", labelEn: "Belgium" },
  luxembourg: { flag: "🇱🇺", labelFr: "Luxembourg", labelEn: "Luxembourg" },
  gabon: { flag: "🇬🇦", labelFr: "Gabon", labelEn: "Gabon" },
  "cote-divoire": { flag: "🇨🇮", labelFr: "Côte d'Ivoire", labelEn: "Ivory Coast" },
  senegal: { flag: "🇸🇳", labelFr: "Sénégal", labelEn: "Senegal" },
};

export function JobCard({ job }: { job: JobRecord }) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const worldOption = findVisitorCountryOption(job.countrySlug);
  const mapped = COUNTRY_META[job.countrySlug];
  const meta = mapped
    ? { flag: mapped.flag, label: isEn ? mapped.labelEn : mapped.labelFr }
    : worldOption
      ? { flag: worldOption.flagEmoji, label: getLocalizedCountryLabel(worldOption, locale) }
      : {
          flag: "🌍",
          label: isEn
            ? (COUNTRY_NAME_EN_BY_SLUG[job.countrySlug] ?? job.countrySlug)
            : job.countrySlug,
        };

  const detailHref = localizedHref("jobDetail", locale, { slug: job.slug });
  const applyHref = `${detailHref}#postuler`;
  const cvHref = `${localizedHref("cvStudio", locale)}?jobId=${encodeURIComponent(
    job.id
  )}&standard=${encodeURIComponent(job.countrySlug)}`;
  const contactEmail =
    job.contactEmail?.trim() ||
    resolveJobContactEmail({
      company: job.company,
      applyUrl: job.applyUrl,
      countrySlug: job.countrySlug,
      description: job.description,
    });
  const expiryBadge = formatJobExpirationBadge(job.expiresAt, locale);
  const programSlugs = (job.programSlugs ?? []).slice(0, 2);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
            <span aria-hidden="true">{meta.flag}</span>
            <span>{meta.label}</span>
          </span>

          {job.visaSponsorship ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isEn ? "Visa sponsorship included" : "Parrainage visa inclus"}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-900">
              {isEn ? "Local opening" : "Emploi local"}
            </span>
          )}
        </div>

        <h3 className="font-display text-lg font-bold leading-snug text-[#0F2A4A]">
          <Link href={detailHref} className="hover:underline">
            {job.title}
          </Link>
        </h3>

        <p className="mt-1.5 flex flex-wrap items-center gap-3 text-sm font-medium text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Briefcase className="h-4 w-4 text-slate-400" aria-hidden="true" />
            {job.company}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
            {job.city}
          </span>
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              expiryBadge.isExpired
                ? "bg-rose-100 text-rose-900"
                : expiryBadge.isExpiringSoon
                  ? "bg-amber-100 text-amber-900"
                  : "bg-slate-100 text-slate-700"
            }`}
          >
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{expiryBadge.label}</span>
          </span>

          {programSlugs.map((pSlug) => (
            <Link
              key={pSlug}
              href={localizedHref("programDetail", locale, {
                slug: job.countrySlug,
                programSlug: pSlug,
              })}
              className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E] transition hover:bg-teal-100"
            >
              {getProgramBadgeLabel(pSlug, locale)}
            </Link>
          ))}
        </div>

        <p className="mt-3 line-clamp-2 text-sm text-slate-700">{job.description}</p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {job.keywords.slice(0, 4).map((kw) => (
            <span
              key={kw}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
            >
              {kw}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-[#0F766E]">{job.salaryLabel}</p>
          <span className="truncate text-[11px] font-semibold text-slate-500">
            {job.sourceName}
          </span>
        </div>
        <p className="mb-3 flex items-center gap-1.5 truncate text-xs font-semibold text-slate-600">
          <Mail className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" aria-hidden="true" />
          <span className="truncate">{contactEmail}</span>
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Link
            href={applyHref}
            className="flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-3 py-2 text-sm font-bold text-white transition hover:bg-[#0F766E]"
          >
            {isEn ? "Apply now" : "Postuler ici"}
          </Link>
          <Link
            href={cvHref}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3 py-2 text-sm font-bold text-white transition hover:bg-[#1E3A5F]"
          >
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isEn ? "Tailor resume for this job" : "CV pour cette offre"}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
