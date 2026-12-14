"use client";

import { useState } from "react";
import Link from "next/link";
import type { CountryRecord, ImmigrationProgramRecord, RegionCode } from "@/types/domain";
import {
  getOpportunityCategoryMeta,
  type LocalizedOpportunity,
} from "@/lib/opportunities-ui";
import { CountryStatusBadge } from "./country-status-badge";
import { useLocale } from "./locale-provider";
import { localizedHref } from "@/lib/i18n/routes";

interface CountryCatalogClientProps {
  countries: CountryRecord[];
  programs: ImmigrationProgramRecord[];
  opportunities?: LocalizedOpportunity[];
  visitorCountrySlug?: string;
}

export function CountryCatalogClient({
  countries,
  programs,
  opportunities = [],
  visitorCountrySlug,
}: CountryCatalogClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [region, setRegion] = useState<"all" | RegionCode>("all");
  const [search, setSearch] = useState("");

  const regions: { value: "all" | RegionCode; label: string }[] = isEn
    ? [
        { value: "all", label: "All countries" },
        { value: "occident", label: "Europe, Americas & Oceania" },
        { value: "asie", label: "Asia & Gulf (Dubai, China)" },
        { value: "nouveaux-horizons", label: "Eurasia (Russia)" },
        { value: "afrique", label: "Africa (Local Hubs)" },
      ]
    : [
        { value: "all", label: "Tous les pays" },
        { value: "occident", label: "Occident & Océanie" },
        { value: "asie", label: "Asie & Golfe (Dubaï, Chine)" },
        { value: "nouveaux-horizons", label: "Nouveaux Horizons (Russie)" },
        { value: "afrique", label: "Afrique (Marchés locaux)" },
      ];

  const filtered = countries.filter((c) => {
    if (region !== "all" && c.region !== region) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.heroHighlight.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {regions.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setRegion(item.value)}
                className={`min-h-[48px] shrink-0 rounded-xl px-4 py-2 text-sm font-bold whitespace-nowrap transition ${
                  region === item.value
                    ? "bg-[#0F2A4A] text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isEn ? "Search a country..." : "Chercher un pays..."}
            aria-label={isEn ? "Search a country" : "Chercher un pays"}
            className="min-h-[48px] w-full rounded-xl border border-slate-300 px-4 text-sm md:w-64"
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((country) => {
          const countryPrograms = programs.filter(
            (p) => p.countrySlug === country.slug
          );
          const countryOpportunities = opportunities.filter(
            (o) => o.countrySlug === country.slug
          );
          const totalCount = countryPrograms.length + countryOpportunities.length;
          return (
            <article
              key={country.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:shadow-md"
            >
              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-4xl" aria-hidden="true">
                      {country.flagEmoji}
                    </span>
                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
                        {country.name}
                      </h2>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {country.slug === visitorCountrySlug
                          ? isEn
                            ? "Your country · "
                            : "Votre pays · "
                          : ""}
                        {isEn
                          ? `${totalCount} structured pathway(s)`
                          : `${totalCount} parcours structuré(s)`}
                      </p>
                    </div>
                  </div>
                  <CountryStatusBadge status={country.openStatus} />
                </div>

                <p className="text-sm leading-relaxed text-slate-700">{country.summary}</p>

                <div className="mt-4 rounded-xl bg-[#FAF9F6] p-3.5 text-xs text-slate-700">
                  <p className="font-bold text-[#0F2A4A]">
                    {isEn ? "Key advantage:" : "Point fort :"}
                  </p>
                  <p className="mt-0.5">{country.heroHighlight}</p>
                </div>

                {countryPrograms.length > 0 && (
                  <div className="mt-4 space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      {isEn ? "Work visa pathways:" : "Programmes travail :"}
                    </p>
                    <ul className="space-y-1.5">
                      {countryPrograms.map((prog) => (
                        <li key={prog.id}>
                          <Link
                            href={localizedHref("programDetail", locale, {
                              slug: country.slug,
                              programSlug: prog.slug,
                            })}
                            className="block rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#0F2A4A] hover:border-[#0D9488] hover:bg-teal-50"
                          >
                            {prog.name} →
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {countryOpportunities.length > 0 && (
                  <div className="mt-4 space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#0F766E]">
                      {isEn
                        ? "Study, Grants, Visitor & Business:"
                        : "Études, Bourses, Visiteur & Affaires :"}
                    </p>
                    <ul className="space-y-1.5">
                      {countryOpportunities.slice(0, 3).map((opp) => {
                        const catMeta = getOpportunityCategoryMeta(opp.category, locale);
                        return (
                          <li key={opp.id}>
                            <Link
                              href={localizedHref("opportunityDetail", locale, {
                                slug: opp.slug,
                              })}
                              className="flex items-center justify-between gap-2 rounded-lg border border-teal-100 bg-teal-50/60 px-3 py-2 text-xs font-bold text-[#0F2A4A] hover:border-[#0D9488] hover:bg-teal-50"
                            >
                              <span className="truncate">{opp.title}</span>
                              <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-[#0F766E]">
                                {catMeta.shortLabel}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
                <Link
                  href={localizedHref("countryDetail", locale, { slug: country.slug })}
                  className="flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F2A4A] px-3 py-2 text-center text-sm font-bold text-white hover:bg-[#1E3A5F]"
                >
                  {isEn ? "Country Guide" : "Fiche Pays"}
                </Link>
                <Link
                  href={`${localizedHref("jobs", locale)}?country=${country.slug}`}
                  className="flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm font-bold text-[#0F2A4A] hover:bg-slate-50"
                >
                  {isEn ? "View Jobs" : "Voir les offres"}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
