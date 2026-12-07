"use client";

import Link from "next/link";
import { Briefcase, FileText, MapPin, ShieldCheck } from "lucide-react";
import { findVisitorCountryOption } from "@/lib/geo-shared";
import type { JobRecord } from "@/types/domain";

const COUNTRY_META: Record<string, { flag: string; label: string }> = {
  canada: { flag: "🇨🇦", label: "Canada" },
  lituanie: { flag: "🇱🇹", label: "Lituanie" },
  france: { flag: "🇫🇷", label: "France" },
  allemagne: { flag: "🇩🇪", label: "Allemagne" },
  chine: { flag: "🇨🇳", label: "Chine" },
  russie: { flag: "🇷🇺", label: "Russie" },
  usa: { flag: "🇺🇸", label: "États-Unis" },
  cameroun: { flag: "🇨🇲", label: "Cameroun" },
  australie: { flag: "🇦🇺", label: "Australie" },
  "royaume-uni": { flag: "🇬🇧", label: "Royaume-Uni" },
  portugal: { flag: "🇵🇹", label: "Portugal" },
  "nouvelle-zelande": { flag: "🇳🇿", label: "Nouvelle-Zélande" },
  emirats: { flag: "🇦🇪", label: "Émirats / Dubaï" },
  gabon: { flag: "🇬🇦", label: "Gabon" },
  "cote-divoire": { flag: "🇨🇮", label: "Côte d'Ivoire" },
  senegal: { flag: "🇸🇳", label: "Sénégal" },
};

export function JobCard({ job }: { job: JobRecord }) {
  const worldOption = findVisitorCountryOption(job.countrySlug);
  const meta = COUNTRY_META[job.countrySlug] ||
    (worldOption ? { flag: worldOption.flagEmoji, label: worldOption.name } : null) || {
      flag: "🌍",
      label: job.countrySlug,
    };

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
              Parrainage visa inclus
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-900">
              Emploi local
            </span>
          )}
        </div>

        <h3 className="font-display text-lg font-bold leading-snug text-[#0F2A4A]">
          <Link href={`/emplois/${job.slug}`} className="hover:underline">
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
        <p className="mb-3 text-sm font-bold text-[#0F766E]">{job.salaryLabel}</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Link
            href={`/emplois/${job.slug}`}
            className="flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-[#0F2A4A] transition hover:bg-slate-50"
          >
            Voir l&apos;offre
          </Link>
          <Link
            href={`/cv-studio?jobId=${encodeURIComponent(job.id)}&standard=${encodeURIComponent(
              job.countrySlug
            )}`}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3 py-2 text-sm font-bold text-white transition hover:bg-[#1E3A5F]"
          >
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>CV pour cette offre</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
