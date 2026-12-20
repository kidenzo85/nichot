"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useLocale } from "./locale-provider";
import { CountryStatusBadge } from "./country-status-badge";
import { localizedHref } from "@/lib/i18n/routes";
import type {
  CountryRecord,
  ImmigrationProgramRecord,
  OpenStatus,
} from "@/types/domain";

interface ProceduresExplorerClientProps {
  programs: ImmigrationProgramRecord[];
  countries: CountryRecord[];
}

export function ProceduresExplorerClient({
  programs,
  countries,
}: ProceduresExplorerClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [countrySlug, setCountrySlug] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | OpenStatus>("all");
  const [search, setSearch] = useState<string>("");

  const countryBySlug = useMemo(
    () => new Map(countries.map((c) => [c.slug, c])),
    [countries]
  );

  const availableCountries = useMemo(() => {
    const slugs = Array.from(new Set(programs.map((p) => p.countrySlug)));
    return slugs
      .map((s) => countryBySlug.get(s))
      .filter((c): c is CountryRecord => Boolean(c));
  }, [programs, countryBySlug]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return programs.filter((p) => {
      if (countrySlug !== "all" && p.countrySlug !== countrySlug) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (q) {
        const cName = countryBySlug.get(p.countrySlug)?.name ?? "";
        const haystack = `${p.name} ${p.category} ${p.shortSummary} ${cName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [programs, countrySlug, statusFilter, search, countryBySlug]);

  const statusOptions: Array<{ value: "all" | OpenStatus; label: string }> = [
    { value: "all", label: isEn ? "All statuses" : "Tout voir" },
    { value: "ouvert", label: isEn ? "Actively open" : "Ouvert activement" },
    { value: "selectif", label: isEn ? "Selective" : "Sélectif" },
    { value: "sur-quota", label: isEn ? "Quota-based" : "Sur quota" },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="space-y-4">
          <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {statusOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`min-h-[48px] shrink-0 rounded-xl px-4 py-2 text-sm font-bold whitespace-nowrap transition ${
                  statusFilter === opt.value
                    ? "bg-[#0F2A4A] text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label
                htmlFor="proc-country-select"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                {isEn ? "Filter by destination country" : "Choisir un pays"}
              </label>
              <select
                id="proc-country-select"
                value={countrySlug}
                onChange={(e) => setCountrySlug(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold"
              >
                <option value="all">
                  {isEn
                    ? `All countries (${programs.length})`
                    : `Tous les pays (${programs.length})`}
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
                htmlFor="proc-search-input"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                {isEn ? "Search a program" : "Chercher un programme"}
              </label>
              <input
                id="proc-search-input"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isEn
                    ? "E.g., Express Entry, Switzerland, Spain, Ireland, MIGRIS..."
                    : "Ex : Entrée Express, Suisse, Espagne, Irlande, MIGRIS..."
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
              ? "No procedure matches your filter."
              : "Aucune procédure ne correspond à cette recherche."}
          </p>
          <button
            type="button"
            onClick={() => {
              setCountrySlug("all");
              setStatusFilter("all");
              setSearch("");
            }}
            className="mt-4 inline-flex min-h-[48px] items-center rounded-xl bg-[#0F2A4A] px-5 py-2 text-sm font-bold text-white"
          >
            {isEn ? "Show all procedures" : "Afficher toutes les procédures"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((program) => {
            const country = countryBySlug.get(program.countrySlug);
            return (
              <article
                key={program.id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md sm:p-6"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#0F2A4A]">
                      <span>{country?.flagEmoji || "🌍"}</span>
                      <span>{country?.name || program.countrySlug}</span>
                    </span>
                    <CountryStatusBadge status={program.status} />
                  </div>

                  <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
                    {program.name}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600">{program.shortSummary}</p>

                  <div className="mt-4 space-y-1 text-xs text-slate-700">
                    <p>
                      <strong>
                        {isEn ? "Official fees:" : "Frais officiels :"}
                      </strong>{" "}
                      {program.estimatedCostLabel}
                    </p>
                    <p>
                      <strong>
                        {isEn ? "Average timeline:" : "Délai moyen :"}
                      </strong>{" "}
                      {program.processingTimeLabel}
                    </p>
                  </div>
                </div>

                <Link
                  href={localizedHref("programDetail", locale, {
                    slug: program.countrySlug,
                    programSlug: program.slug,
                  })}
                  className="mt-5 flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-bold text-white hover:bg-[#1E3A5F]"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isEn ? "Follow Official Steps ->" : "Voir les étapes simples ->"}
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
