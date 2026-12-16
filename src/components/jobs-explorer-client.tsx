"use client";

import { useDeferredValue, useMemo, useState } from "react";
import type { CountryRecord, JobRecord, JobScope } from "@/types/domain";
import { PROGRAM_META_BY_SLUG } from "@/lib/job-program-matcher";
import { JobCard } from "./job-card";
import { useLocale } from "./locale-provider";

interface JobsExplorerClientProps {
  initialJobs: JobRecord[];
  countries: CountryRecord[];
  initialCountry?: string;
  initialProgram?: string;
  initialQuery?: string;
}

export function JobsExplorerClient({
  initialJobs,
  countries,
  initialCountry = "all",
  initialProgram = "all",
  initialQuery = "",
}: JobsExplorerClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [countrySlug, setCountrySlug] = useState(initialCountry);
  const [programSlug, setProgramSlug] = useState(initialProgram);
  const [jobScope, setJobScope] = useState<"all" | JobScope>("all");
  const [visaOnly, setVisaOnly] = useState(false);
  const [query, setQuery] = useState(initialQuery);
  const [mySkills, setMySkills] = useState("");
  const deferredQuery = useDeferredValue(query);
  const deferredMySkills = useDeferredValue(mySkills);

  const availablePrograms = useMemo(() => {
    const activeSlugs = new Set<string>();
    for (const job of initialJobs) {
      for (const p of job.programSlugs ?? []) {
        activeSlugs.add(p);
      }
    }
    const ordered = Object.values(PROGRAM_META_BY_SLUG);
    return ordered.filter(
      (p) => p.slug === programSlug || activeSlugs.size === 0 || activeSlugs.has(p.slug)
    );
  }, [initialJobs, programSlug]);

  const filteredJobs = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const skillTokens = deferredMySkills
      .toLowerCase()
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

    const matched = initialJobs.filter((job) => {
      if (countrySlug !== "all" && job.countrySlug !== countrySlug) return false;
      if (programSlug !== "all" && !(job.programSlugs ?? []).includes(programSlug)) return false;
      if (jobScope !== "all" && job.jobScope !== jobScope) return false;
      if (visaOnly && !job.visaSponsorship) return false;
      if (q) {
        const haystack = [
          job.title,
          job.company,
          job.city,
          job.sector,
          job.description,
          ...job.keywords,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (skillTokens.length === 0) return matched;

    return [...matched].sort((a, b) => {
      const aHay = [...a.keywords, a.title, a.sector, ...a.languages]
        .join(" ")
        .toLowerCase();
      const bHay = [...b.keywords, b.title, b.sector, ...b.languages]
        .join(" ")
        .toLowerCase();
      const aHits = skillTokens.filter((t) => aHay.includes(t)).length;
      const bHits = skillTokens.filter((t) => bHay.includes(t)).length;
      return bHits - aHits;
    });
  }, [initialJobs, countrySlug, programSlug, jobScope, visaOnly, deferredQuery, deferredMySkills]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-3">
            <label htmlFor="job-search" className="mb-1.5 block text-xs font-bold text-[#0F2A4A]">
              {isEn ? "Job title, skill, or city" : "Métier, compétence ou ville"}
            </label>
            <input
              id="job-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isEn
                  ? "E.g., Next.js, Logistics, Nurse, London, Toronto..."
                  : "Ex : Next.js, Logistique, Infirmier, Douala..."
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="job-country" className="mb-1.5 block text-xs font-bold text-[#0F2A4A]">
              {isEn ? "Country" : "Pays"}
            </label>
            <select
              id="job-country"
              value={countrySlug}
              onChange={(e) => setCountrySlug(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
            >
              <option value="all">{isEn ? "All countries" : "Tous les pays"}</option>
              {countries.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.flagEmoji} {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="job-program" className="mb-1.5 block text-xs font-bold text-[#0F2A4A]">
              {isEn ? "Visa / Program pathway" : "Programme d'immigration"}
            </label>
            <select
              id="job-program"
              value={programSlug}
              onChange={(e) => setProgramSlug(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
            >
              <option value="all">
                {isEn ? "All compatible programs" : "Tous les programmes"}
              </option>
              {availablePrograms.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {isEn ? p.labelEn : p.labelFr}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="job-scope" className="mb-1.5 block text-xs font-bold text-[#0F2A4A]">
              {isEn ? "Opportunity scope" : "Type d'offre"}
            </label>
            <select
              id="job-scope"
              value={jobScope}
              onChange={(e) => setJobScope(e.target.value as "all" | JobScope)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
            >
              <option value="all">{isEn ? "International & Local" : "International & Local"}</option>
              <option value="international">
                {isEn ? "International Relocation" : "Recrutement International"}
              </option>
              <option value="local">
                {isEn ? "Local Roles (On-site)" : "Emplois Locaux (sur place)"}
              </option>
            </select>
          </div>

          <div className="flex items-end md:col-span-2">
            <label className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-[#0F2A4A]">
              <input
                type="checkbox"
                checked={visaOnly}
                onChange={(e) => setVisaOnly(e.target.checked)}
                className="h-4 w-4 accent-[#0D9488]"
              />
              <span>{isEn ? "Visa included" : "Visa inclus"}</span>
            </label>
          </div>
        </div>

        {/* Classement personnalisé par profil */}
        <div className="mt-4 border-t border-slate-100 pt-4">
          <label
            htmlFor="job-profile-match"
            className="mb-1.5 block text-xs font-bold text-[#0F766E]"
          >
            {isEn
              ? "Rank by my profile (enter skills or languages to surface your strongest matches first):"
              : "Classer selon mon profil (écris tes compétences ou langues pour voir les meilleures offres en premier) :"}
          </label>
          <input
            id="job-profile-match"
            type="text"
            value={mySkills}
            onChange={(e) => setMySkills(e.target.value)}
            placeholder={
              isEn
                ? "E.g., English, French, React, Accounting, Logistics, AutoCAD..."
                : "Ex : Français, Anglais, React, Comptabilité, Logistique, AutoCAD..."
            }
            className="min-h-[46px] w-full rounded-xl border border-teal-200 bg-teal-50/40 px-3.5 text-sm"
          />
        </div>
      </div>

      <p className="text-sm font-bold text-slate-700">
        {isEn
          ? `${filteredJobs.length} opening(s) found`
          : `${filteredJobs.length} offre(s) trouvée(s)`}
      </p>

      {filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="font-display text-lg font-bold text-[#0F2A4A]">
            {isEn
              ? "No job openings match these filters yet."
              : "Aucune offre ne correspond à ces filtres pour l'instant."}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {isEn
              ? "Try broadening the destination country or unchecking the Visa included filter."
              : "Essaie d'élargir le pays ou de retirer le filtre Visa inclus."}
          </p>
          <button
            type="button"
            onClick={() => {
              setCountrySlug("all");
              setProgramSlug("all");
              setJobScope("all");
              setVisaOnly(false);
              setQuery("");
            }}
            className="mt-4 min-h-[48px] rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-sm font-bold text-white"
          >
            {isEn ? "Show all jobs" : "Voir toutes les offres"}
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}
