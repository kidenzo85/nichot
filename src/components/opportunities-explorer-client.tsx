"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Briefcase,
  Calendar,
  Compass,
  GraduationCap,
  Info,
  Plane,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useLocale } from "./locale-provider";
import { CountryStatusBadge } from "./country-status-badge";
import { localizedHref } from "@/lib/i18n/routes";
import {
  getOpportunityCategoryMeta,
  type LocalizedOpportunity,
} from "@/lib/opportunities-ui";
import type { CountryRecord, OpportunityCategory } from "@/types/domain";

interface OpportunitiesExplorerClientProps {
  opportunities: LocalizedOpportunity[];
  countries: CountryRecord[];
  initialCategory?: OpportunityCategory | "all";
  initialCountrySlug?: string;
  lastWeeklySyncLabel?: string;
}

export function OpportunitiesExplorerClient({
  opportunities,
  countries,
  initialCategory = "all",
  initialCountrySlug = "all",
  lastWeeklySyncLabel,
}: OpportunitiesExplorerClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const countryBySlug = useMemo(
    () => new Map(countries.map((c) => [c.slug, c])),
    [countries]
  );

  const availableCountries = useMemo(() => {
    const slugs = Array.from(new Set(opportunities.map((o) => o.countrySlug)));
    return slugs
      .map((s) => countryBySlug.get(s))
      .filter((c): c is CountryRecord => Boolean(c));
  }, [opportunities, countryBySlug]);

  const initialHasMatches =
    !initialCountrySlug ||
    initialCountrySlug === "all" ||
    opportunities.some((o) => o.countrySlug === initialCountrySlug);

  const [category, setCategory] = useState<OpportunityCategory | "all">(initialCategory);
  const [countrySlug, setCountrySlug] = useState<string>(
    initialHasMatches ? initialCountrySlug || "all" : "all"
  );
  const [search, setSearch] = useState("");

  const fallbackCountryName =
    !initialHasMatches && initialCountrySlug && initialCountrySlug !== "all"
      ? countryBySlug.get(initialCountrySlug)?.name || initialCountrySlug
      : null;

  const categories: Array<{
    value: OpportunityCategory | "all";
    label: string;
    helper: string;
    icon: typeof Compass;
  }> = [
    {
      value: "all",
      label: isEn ? "All pathways" : "Tout voir",
      helper: isEn
        ? "Browse university studies, funded scholarships, visitor trips, and business visas."
        : "Découvre les études, bourses financées, visas visiteur et visas d'affaires prêts à préparer seul.",
      icon: Compass,
    },
    {
      value: "etudes",
      label: isEn ? "Study Abroad" : "Études",
      helper: isEn
        ? "Enroll at a university or college abroad and work part-time during classes."
        : "Pour t'inscrire à l'université ou en école à l'étranger et obtenir ton permis d'études.",
      icon: GraduationCap,
    },
    {
      value: "bourse",
      label: isEn ? "Scholarships" : "Bourses",
      helper: isEn
        ? "Apply for 100% funded government awards covering tuition, housing, and flights."
        : "Pour étudier avec scolarité, logement et billet pris en charge par une bourse officielle.",
      icon: Award,
    },
    {
      value: "visiteur",
      label: isEn ? "Visitor Visa" : "Visa Visiteur",
      helper: isEn
        ? "Travel legally for tourism, family visits, or on-site networking (e.g. Dubai, Canada)."
        : "Pour voyager, visiter des proches ou prospecter sur place (ex : Dubaï, Canada, Chine).",
      icon: Plane,
    },
    {
      value: "affaires",
      label: isEn ? "Business Visa" : "Visa d'Affaires",
      helper: isEn
        ? "Meet suppliers, attend trade fairs (Canton Fair, Dubai), or launch a company."
        : "Pour visiter des usines, acheter des marchandises (ex : Chine) ou lancer un business.",
      icon: Briefcase,
    },
  ];

  const activeCategoryMeta = categories.find((c) => c.value === category) ?? categories[0];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return opportunities.filter((opp) => {
      if (category !== "all" && opp.category !== category) return false;
      if (countrySlug !== "all" && opp.countrySlug !== countrySlug) return false;
      if (q) {
        const countryName = countryBySlug.get(opp.countrySlug)?.name ?? "";
        const haystack = [
          opp.title,
          opp.shortSummary,
          opp.fundingOrBudgetLabel,
          opp.intakeWindowLabel,
          countryName,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [opportunities, category, countrySlug, search, countryBySlug]);

  return (
    <div className="space-y-6">
      {fallbackCountryName && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            {isEn
              ? `No specific study, visitor, or business track is listed for ${fallbackCountryName} yet. Showing all active international destinations below (Dubai, China, Canada, France, Germany, UK, Portugal).`
              : `Pas encore de parcours Études, Bourses, Visiteur ou Affaires spécifique pour ${fallbackCountryName}. Voici toutes nos destinations ouvertes ci-dessous (Dubaï, Chine, Canada, France, Allemagne, Royaume-Uni, Portugal).`}
          </p>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-[#0F766E]">
            <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {isEn
                ? `Auto-updated weekly${lastWeeklySyncLabel ? ` · Last check: ${lastWeeklySyncLabel}` : ""}`
                : `Mise à jour automatique chaque semaine${lastWeeklySyncLabel ? ` · Vérifié ${lastWeeklySyncLabel}` : ""}`}
            </span>
          </div>
          <span className="text-xs font-bold text-slate-600">
            {filtered.length}{" "}
            {isEn ? "verified pathway(s)" : "opportunité(s) affichée(s)"}
          </span>
        </div>

        <div className="space-y-4">
          <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`inline-flex min-h-[52px] shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold whitespace-nowrap transition ${
                    active
                      ? "border-[#0F2A4A] bg-[#0F2A4A] text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <p className="rounded-xl bg-[#FAF9F6] px-3.5 py-2.5 text-xs font-semibold text-slate-700">
            {activeCategoryMeta.helper}
          </p>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label
                htmlFor="opp-country-filter"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                {isEn ? "Filter by country" : "Choisir un pays"}
              </label>
              <select
                id="opp-country-filter"
                value={countrySlug}
                onChange={(e) => setCountrySlug(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold"
              >
                <option value="all">
                  {isEn ? "All countries" : "Tous les pays"}
                </option>
                {availableCountries.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.flagEmoji} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="opp-search-input"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                {isEn ? "Search by keyword" : "Chercher un mot (ex : Dubaï, Chine, CSC)"}
              </label>
              <input
                id="opp-search-input"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isEn
                    ? "Search Dubai, China, CSC, Study..."
                    : "Ex : Dubaï, Chine, bourse, affaires..."
                }
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="font-display text-lg font-bold text-[#0F2A4A]">
            {isEn
              ? "No opportunity matches this filter."
              : "Aucune opportunité ne correspond à ce choix."}
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setCountrySlug("all");
              setSearch("");
            }}
            className="mt-4 inline-flex min-h-[48px] items-center rounded-xl bg-[#0F2A4A] px-5 py-2 text-sm font-bold text-white"
          >
            {isEn ? "Show all opportunities" : "Afficher toutes les opportunités"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((opp) => {
            const country = countryBySlug.get(opp.countrySlug);
            const catMeta = getOpportunityCategoryMeta(opp.category, locale);

            return (
              <article
                key={opp.id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md sm:p-6"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${catMeta.badgeClass}`}
                      >
                        {catMeta.label}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-[#0F2A4A]">
                        <span>{country?.flagEmoji || "🌍"}</span>
                        <span>{country?.name || opp.countrySlug}</span>
                      </span>
                    </div>
                    <CountryStatusBadge status={opp.status} />
                  </div>

                  <h2 className="font-display text-xl font-extrabold text-[#0F2A4A]">
                    {opp.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {opp.shortSummary}
                  </p>

                  <div className="mt-4 space-y-2 rounded-xl bg-[#FAF9F6] p-3.5 text-xs text-slate-700">
                    <p>
                      <strong className="text-[#0F2A4A]">
                        {opp.category === "bourse"
                          ? isEn
                            ? "Scholarship funding:"
                            : "Financement bourse :"
                          : isEn
                            ? "Estimated budget:"
                            : "Coût / Budget :"}
                      </strong>{" "}
                      {opp.fundingOrBudgetLabel}
                    </p>
                    <p className="flex items-start gap-1.5">
                      <Calendar
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="text-[#0F2A4A]">
                          {isEn ? "Window:" : "Période :"}
                        </strong>{" "}
                        {opp.intakeWindowLabel}
                      </span>
                    </p>
                  </div>
                </div>

                <Link
                  href={localizedHref("opportunityDetail", locale, { slug: opp.slug })}
                  className="mt-5 flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#1E3A5F]"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isEn ? "Open step-by-step guide ->" : "Voir les étapes simples ->"}
                  </span>
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
