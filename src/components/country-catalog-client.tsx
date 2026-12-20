"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  Banknote,
  Briefcase,
  Calculator,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Globe2,
  GraduationCap,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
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
  jobCountByCountry?: Record<string, number>;
  visitorCountrySlug?: string;
}

type GoalFilter = "all" | "open" | "work" | "study" | "fast";
type SortOption = "recommended" | "fastest" | "most_pathways" | "alpha";

function estimateProcessingWeeks(label: string): number {
  const normalized = label.toLowerCase();
  if (
    normalized.includes("jour") ||
    normalized.includes("day") ||
    normalized.includes("semaine") ||
    normalized.includes("week")
  ) {
    const match = /(\d+(?:[.,]\d+)?)/.exec(normalized);
    if (match) {
      const val = Number.parseFloat(match[1].replace(",", "."));
      if (normalized.includes("jour") || normalized.includes("day")) {
        return Math.max(1, Math.round(val / 7));
      }
      return Math.max(1, Math.round(val));
    }
    return 4;
  }
  const monthMatch = /(\d+(?:[.,]\d+)?)/.exec(normalized);
  if (monthMatch) {
    const months = Number.parseFloat(monthMatch[1].replace(",", "."));
    return Math.max(2, Math.round(months * 4));
  }
  return 16;
}

function isFastProcessing(label: string): boolean {
  return estimateProcessingWeeks(label) <= 12;
}

export function CountryCatalogClient({
  countries,
  programs,
  opportunities = [],
  jobCountByCountry = {},
  visitorCountrySlug,
}: CountryCatalogClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [region, setRegion] = useState<"all" | RegionCode>("all");
  const [goalFilter, setGoalFilter] = useState<GoalFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("recommended");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 480);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const programsByCountry = useMemo(() => {
    const map = new Map<string, ImmigrationProgramRecord[]>();
    for (const prog of programs) {
      const list = map.get(prog.countrySlug) ?? [];
      list.push(prog);
      map.set(prog.countrySlug, list);
    }
    return map;
  }, [programs]);

  const opportunitiesByCountry = useMemo(() => {
    const map = new Map<string, LocalizedOpportunity[]>();
    for (const opp of opportunities) {
      const list = map.get(opp.countrySlug) ?? [];
      list.push(opp);
      map.set(opp.countrySlug, list);
    }
    return map;
  }, [opportunities]);

  const regionCounts = useMemo(() => {
    const counts: Record<"all" | RegionCode, number> = {
      all: countries.length,
      occident: 0,
      asie: 0,
      "nouveaux-horizons": 0,
      afrique: 0,
    };
    for (const c of countries) {
      counts[c.region] = (counts[c.region] ?? 0) + 1;
    }
    return counts;
  }, [countries]);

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

  const goalOptions: { value: GoalFilter; label: string }[] = isEn
    ? [
        { value: "all", label: "All profiles" },
        { value: "open", label: "Actively open" },
        { value: "work", label: "Work visas" },
        { value: "study", label: "Study, grants & visit" },
        { value: "fast", label: "Fast track (<= 3 mo)" },
      ]
    : [
        { value: "all", label: "Tout voir" },
        { value: "open", label: "Ouvert activement" },
        { value: "work", label: "Visas travail" },
        { value: "study", label: "Études, bourses & visite" },
        { value: "fast", label: "Délai rapide (<= 3 mois)" },
      ];

  const filtered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const list = countries.filter((c) => {
      if (region !== "all" && c.region !== region) return false;

      const cPrograms = programsByCountry.get(c.slug) ?? [];
      const cOpps = opportunitiesByCountry.get(c.slug) ?? [];

      if (goalFilter === "open" && c.openStatus !== "ouvert") return false;
      if (goalFilter === "work" && cPrograms.length === 0) return false;
      if (goalFilter === "study" && cOpps.length === 0) return false;
      if (goalFilter === "fast" && !isFastProcessing(c.processingSpeedLabel)) return false;

      if (q) {
        const haystack = [
          c.name,
          c.summary,
          c.heroHighlight,
          c.languageRequirements,
          ...cPrograms.map((p) => `${p.name} ${p.category}`),
          ...cOpps.map((o) => o.title),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "recommended") {
      return list;
    }

    const sorted = [...list];
    if (sortBy === "fastest") {
      sorted.sort(
        (a, b) =>
          estimateProcessingWeeks(a.processingSpeedLabel) -
          estimateProcessingWeeks(b.processingSpeedLabel)
      );
    } else if (sortBy === "most_pathways") {
      sorted.sort((a, b) => {
        const countA =
          (programsByCountry.get(a.slug)?.length ?? 0) +
          (opportunitiesByCountry.get(a.slug)?.length ?? 0) +
          (jobCountByCountry[a.slug] ?? 0);
        const countB =
          (programsByCountry.get(b.slug)?.length ?? 0) +
          (opportunitiesByCountry.get(b.slug)?.length ?? 0) +
          (jobCountByCountry[b.slug] ?? 0);
        return countB - countA;
      });
    } else if (sortBy === "alpha") {
      sorted.sort((a, b) => a.name.localeCompare(b.name, isEn ? "en" : "fr"));
    }
    return sorted;
  }, [
    countries,
    region,
    goalFilter,
    deferredSearch,
    sortBy,
    programsByCountry,
    opportunitiesByCountry,
    jobCountByCountry,
    isEn,
  ]);

  const hasActiveFilters =
    region !== "all" || goalFilter !== "all" || sortBy !== "recommended" || search.trim() !== "";

  const resetFilters = () => {
    setRegion("all");
    setGoalFilter("all");
    setSortBy("recommended");
    setSearch("");
  };

  const toggleCardExpanded = (slug: string) => {
    setExpandedCards((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Panneau de recherche et filtres optimisé mobile */}
      <section
        aria-label={isEn ? "Country filters" : "Filtres des pays"}
        className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5"
      >
        <div className="space-y-3.5">
          {/* Ligne 1 : Recherche + Tri */}
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-center">
            <div className="relative md:col-span-7 lg:col-span-8">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isEn
                    ? "Search a country, visa (Express Entry, MIGRIS) or scholarship..."
                    : "Chercher un pays, un visa (Entrée Express, MIGRIS, Chancenkarte)..."
                }
                aria-label={isEn ? "Search a country" : "Chercher un pays"}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2 pr-11 pl-10 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#0F2A4A] focus:bg-white"
              />
              {search.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label={isEn ? "Clear search" : "Effacer la recherche"}
                  className="absolute top-1/2 right-1.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 md:col-span-5 lg:col-span-4">
              <SlidersHorizontal
                className="h-4 w-4 shrink-0 text-slate-500"
                aria-hidden="true"
              />
              <label htmlFor="country-sort-select" className="sr-only">
                {isEn ? "Sort countries" : "Trier les pays"}
              </label>
              <select
                id="country-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-[#0F2A4A]"
              >
                <option value="recommended">
                  {isEn ? "Sort: Recommended" : "Tri : Recommandés"}
                </option>
                <option value="fastest">
                  {isEn ? "Sort: Fastest processing" : "Tri : Délai le plus rapide"}
                </option>
                <option value="most_pathways">
                  {isEn ? "Sort: Most pathways & jobs" : "Tri : Plus d'opportunités"}
                </option>
                <option value="alpha">
                  {isEn ? "Sort: Alphabetical (A-Z)" : "Tri : Ordre alphabétique (A-Z)"}
                </option>
              </select>
            </div>
          </div>

          {/* Ligne 2 : Régions (swipe fluide sans barre de défilement épaisse) */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {isEn ? "Region" : "Zone géographique"}
            </p>
            <div className="no-scrollbar -mx-1 flex flex-nowrap gap-2 overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {regions.map((item) => {
                const count = regionCounts[item.value] ?? 0;
                const active = region === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRegion(item.value)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition sm:text-sm ${
                      active
                        ? "bg-[#0F2A4A] text-white shadow-xs"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[11px] ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-white text-slate-600"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ligne 3 : Objectifs rapides */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {isEn ? "Quick filter by goal" : "Filtrer par objectif"}
            </p>
            <div className="no-scrollbar -mx-1 flex flex-nowrap gap-2 overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {goalOptions.map((opt) => {
                const active = goalFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGoalFilter(opt.value)}
                    className={`inline-flex min-h-[42px] shrink-0 items-center rounded-xl border px-3 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                      active
                        ? "border-[#0D9488] bg-teal-50 text-[#0F766E]"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Résumé dynamique + bouton réinitialiser */}
          <div
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs"
          >
            <p className="font-semibold text-slate-600">
              <strong className="text-[#0F2A4A]">{filtered.length}</strong>{" "}
              {isEn
                ? filtered.length === 1
                  ? "country matching your criteria"
                  : "countries matching your criteria"
                : filtered.length <= 1
                  ? "pays correspondant"
                  : "pays correspondants"}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-[#0F2A4A] transition hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? "Reset filters" : "Réinitialiser"}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* État vide guidé */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-10">
          <Globe2 className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-extrabold text-[#0F2A4A] sm:text-xl">
            {isEn
              ? "No country matches these filters"
              : "Aucun pays ne correspond à ces critères"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            {isEn
              ? "Reset your filters or pick one of the top requested destinations below."
              : "Réinitialise tes filtres ou essaie l'une des destinations les plus consultées ci-dessous."}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1E3A5F]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? "Show all countries" : "Afficher tous les pays"}</span>
            </button>
            {[
              "Canada",
              isEn ? "Switzerland" : "Suisse",
              isEn ? "United Kingdom" : "Royaume-Uni",
              isEn ? "Lithuania" : "Lituanie",
              isEn ? "Germany" : "Allemagne",
              isEn ? "Dubai" : "Dubaï",
            ].map(
              (suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setRegion("all");
                    setGoalFilter("all");
                    setSearch(suggestion);
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-slate-100"
                >
                  {suggestion}
                </button>
              )
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((country) => {
            const countryPrograms = programsByCountry.get(country.slug) ?? [];
            const countryOpportunities = opportunitiesByCountry.get(country.slug) ?? [];
            const activeJobCount = jobCountByCountry[country.slug] ?? 0;
            const isVisitorCountry = country.slug === visitorCountrySlug;
            const isExpanded = Boolean(expandedCards[country.slug]);

            const visiblePrograms = isExpanded
              ? countryPrograms
              : countryPrograms.slice(0, 2);
            const visibleOpportunities = isExpanded
              ? countryOpportunities
              : countryOpportunities.slice(0, 2);
            const hiddenCount =
              Math.max(0, countryPrograms.length - visiblePrograms.length) +
              Math.max(0, countryOpportunities.length - visibleOpportunities.length);

            const subtitleParts: string[] = [];
            if (countryPrograms.length > 0) {
              subtitleParts.push(
                isEn
                  ? `${countryPrograms.length} work visa${countryPrograms.length > 1 ? "s" : ""}`
                  : `${countryPrograms.length} visa${countryPrograms.length > 1 ? "s" : ""} travail`
              );
            }
            if (countryOpportunities.length > 0) {
              subtitleParts.push(
                isEn
                  ? `${countryOpportunities.length} study/visit`
                  : `${countryOpportunities.length} étude${countryOpportunities.length > 1 ? "s" : ""}/visite`
              );
            }
            if (activeJobCount > 0) {
              subtitleParts.push(
                isEn
                  ? `${activeJobCount} open job${activeJobCount > 1 ? "s" : ""}`
                  : `${activeJobCount} offre${activeJobCount > 1 ? "s" : ""}`
              );
            }
            const subtitleText =
              subtitleParts.length > 0
                ? subtitleParts.join(" · ")
                : isEn
                  ? "Local job market & multinationals"
                  : "Marché local & projets";

            return (
              <article
                key={country.id}
                className={`flex min-w-0 flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition hover:shadow-md sm:p-6 ${
                  isVisitorCountry
                    ? "border-teal-300 ring-1 ring-teal-200/70"
                    : "border-slate-200"
                }`}
              >
                <div className="min-w-0">
                  {/* En-tête carte responsive sans débordement */}
                  <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="shrink-0 text-3xl sm:text-4xl" aria-hidden="true">
                        {country.flagEmoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h2 className="font-display text-xl font-extrabold leading-tight text-[#0F2A4A] sm:text-2xl">
                            {country.name}
                          </h2>
                          {isVisitorCountry && (
                            <span className="inline-flex shrink-0 items-center rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0F766E]">
                              {isEn ? "Your country" : "Votre pays"}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs font-semibold text-slate-500 break-words">
                          {subtitleText}
                        </p>
                      </div>
                    </div>
                    <CountryStatusBadge status={country.openStatus} locale={locale} />
                  </div>

                  {/* Indicateurs clés (Salaire & Délai) */}
                  <div className="mb-3.5 grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 font-bold text-slate-500">
                        <Banknote className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                        <span className="truncate">{isEn ? "Avg. salary" : "Salaire moyen"}</span>
                      </p>
                      <p className="mt-0.5 font-bold leading-snug text-[#0F2A4A] break-words">
                        {country.averageSalaryMonthly}
                      </p>
                    </div>
                    <div className="min-w-0 border-l border-slate-200/80 pl-2">
                      <p className="flex items-center gap-1 font-bold text-slate-500">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
                        <span className="truncate">{isEn ? "Timeline" : "Délai estimé"}</span>
                      </p>
                      <p className="mt-0.5 font-bold leading-snug text-[#0F2A4A] break-words">
                        {country.processingSpeedLabel}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700 break-words">
                    {country.summary}
                  </p>

                  <div className="mt-3 rounded-xl bg-[#FAF9F6] p-3 text-xs text-slate-700">
                    <p className="font-bold text-[#0F2A4A]">
                      {isEn ? "Key advantage:" : "Point fort :"}
                    </p>
                    <p className="mt-0.5 leading-relaxed break-words">{country.heroHighlight}</p>
                  </div>

                  {countryPrograms.length > 0 && (
                    <div className="mt-4 space-y-1.5">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                        <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{isEn ? "Work visa pathways:" : "Programmes travail :"}</span>
                      </p>
                      <ul className="space-y-1.5">
                        {visiblePrograms.map((prog) => (
                          <li key={prog.id} className="min-w-0">
                            <Link
                              href={localizedHref("programDetail", locale, {
                                slug: country.slug,
                                programSlug: prog.slug,
                              })}
                              className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#0F2A4A] transition hover:border-[#0D9488] hover:bg-teal-50"
                            >
                              <span className="min-w-0 flex-1 leading-snug break-words">
                                {prog.name}
                              </span>
                              <ArrowRight
                                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                                aria-hidden="true"
                              />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {countryOpportunities.length > 0 && (
                    <div className="mt-4 space-y-1.5">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#0F766E]">
                        <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {isEn
                            ? "Study, Grants, Visitor & Business:"
                            : "Études, Bourses, Visiteur & Affaires :"}
                        </span>
                      </p>
                      <ul className="space-y-1.5">
                        {visibleOpportunities.map((opp) => {
                          const catMeta = getOpportunityCategoryMeta(opp.category, locale);
                          return (
                            <li key={opp.id} className="min-w-0">
                              <Link
                                href={localizedHref("opportunityDetail", locale, {
                                  slug: opp.slug,
                                })}
                                className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-teal-100 bg-teal-50/60 px-3 py-2 text-xs font-bold text-[#0F2A4A] transition hover:border-[#0D9488] hover:bg-teal-50"
                              >
                                <span className="min-w-0 flex-1 leading-snug break-words">
                                  {opp.title}
                                </span>
                                <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#0F766E]">
                                  {catMeta.shortLabel}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {(hiddenCount > 0 || isExpanded) && (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleCardExpanded(country.slug)}
                      className="mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0F2A4A] transition hover:bg-slate-50"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isEn ? "Show fewer pathways" : "Réduire la liste"}</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {isEn
                              ? `Show ${hiddenCount} more pathway${hiddenCount > 1 ? "s" : ""}`
                              : `Voir ${hiddenCount} autre${hiddenCount > 1 ? "s" : ""} parcours`}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Pied de carte : Actions principales */}
                <div className="mt-5 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 min-[340px]:grid-cols-2">
                  <Link
                    href={localizedHref("countryDetail", locale, { slug: country.slug })}
                    className="flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F2A4A] px-3 py-2 text-center text-sm font-bold text-white transition hover:bg-[#1E3A5F]"
                  >
                    {isEn ? "Country Guide" : "Fiche Pays"}
                  </Link>
                  <Link
                    href={`${localizedHref("jobs", locale)}?country=${country.slug}`}
                    className="flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm font-bold text-[#0F2A4A] transition hover:bg-slate-50"
                  >
                    {activeJobCount > 0
                      ? isEn
                        ? `Jobs (${activeJobCount})`
                        : `Offres (${activeJobCount})`
                      : isEn
                        ? "View Jobs"
                        : "Voir les offres"}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Passerelle outils complémentaires en bas de page */}
      <section
        aria-label={isEn ? "Next steps" : "Étapes suivantes"}
        className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 sm:gap-4"
      >
        <Link
          href={localizedHref("simulator", locale)}
          className="flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-[#0D9488] hover:shadow-sm"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
              <Calculator className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-sm font-extrabold text-[#0F2A4A]">
                {isEn ? "Estimate your total budget" : "Estimer votre budget complet"}
              </p>
              <p className="text-xs text-slate-600">
                {isEn
                  ? "Visa fees, tests, flights & proof of funds"
                  : "Frais officiels, tests, billet & preuve de fonds"}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        </Link>

        <Link
          href={localizedHref("cvStudio", locale)}
          className="flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-[#0D9488] hover:shadow-sm"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-sm font-extrabold text-[#0F2A4A]">
                {isEn ? "Create a country-standard ATS resume" : "Créer un CV conforme au pays"}
              </p>
              <p className="text-xs text-slate-600">
                {isEn
                  ? "Canada US-Letter, Europass, UK, Gulf & CEMAC"
                  : "Canada sans photo, Europass, UK, Golfe & CEMAC"}
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        </Link>
      </section>

      {/* Bouton flottant retour en haut sur mobile/desktop après scroll */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label={isEn ? "Back to top" : "Remonter en haut"}
          className="no-print fixed right-4 bottom-20 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-[#0F2A4A] text-white shadow-lg transition hover:bg-[#1E3A5F] lg:bottom-6"
        >
          <ArrowUp className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
