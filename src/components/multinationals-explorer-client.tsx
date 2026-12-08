"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, FileText, MapPin, Users } from "lucide-react";
import type { CountryRecord, MultinationalAlertRecord } from "@/types/domain";
import { useLocale } from "./locale-provider";
import { localizedHref } from "@/lib/i18n/routes";

interface MultinationalsExplorerClientProps {
  alerts: MultinationalAlertRecord[];
  countries: CountryRecord[];
  visitorCountrySlug: string;
}

export function MultinationalsExplorerClient({
  alerts,
  countries,
  visitorCountrySlug,
}: MultinationalsExplorerClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const countryBySlug = useMemo(
    () => new Map(countries.map((c) => [c.slug, c])),
    [countries]
  );

  const availableCountries = useMemo(() => {
    const slugs = Array.from(new Set(alerts.map((a) => a.targetCountrySlug)));
    return slugs.map((slug) => ({
      slug,
      label: countryBySlug.get(slug)?.name || slug,
      flag: countryBySlug.get(slug)?.flagEmoji || "🌍",
    }));
  }, [alerts, countryBySlug]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alerts.filter((alert) => {
      if (countryFilter !== "all" && alert.targetCountrySlug !== countryFilter) {
        return false;
      }
      if (q) {
        const hay = [
          alert.companyName,
          alert.city,
          alert.sector,
          alert.investmentSummary,
          ...alert.targetProfiles,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [alerts, countryFilter, search]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => setCountryFilter("all")}
              className={`min-h-[46px] shrink-0 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap ${
                countryFilter === "all"
                  ? "bg-[#0F2A4A] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              {isEn ? `All projects (${alerts.length})` : `Tous les projets (${alerts.length})`}
            </button>
            {availableCountries.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => setCountryFilter(c.slug)}
                className={`min-h-[46px] shrink-0 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap ${
                  countryFilter === c.slug
                    ? "bg-[#0D9488] text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                {c.flag} {c.label}
                {c.slug === visitorCountrySlug
                  ? isEn
                    ? " (Your country)"
                    : " (Votre pays)"
                  : ""}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isEn
                ? "Search role, sector, or city..."
                : "Chercher un métier, secteur, ville..."
            }
            aria-label={isEn ? "Search project" : "Chercher une implantation"}
            className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm md:w-64"
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {filtered.map((alert) => {
          const country = countryBySlug.get(alert.targetCountrySlug);
          const isVisitorCountry = alert.targetCountrySlug === visitorCountrySlug;
          const statusBadge =
            alert.status === "recrutement_ouvert"
              ? {
                  label: isEn ? "Hiring open" : "Recrutement ouvert",
                  cls: "bg-emerald-100 text-emerald-900",
                }
              : alert.status === "lancement_imminent"
                ? {
                    label: isEn ? "Upcoming launch" : "Lancement imminent",
                    cls: "bg-amber-100 text-amber-900",
                  }
                : {
                    label: isEn ? "Announced project" : "Implantation annoncée",
                    cls: "bg-blue-100 text-blue-900",
                  };

          return (
            <article
              key={alert.id}
              className={`flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-xs ${
                isVisitorCountry ? "border-[#0D9488] ring-1 ring-[#0D9488]/30" : "border-slate-200"
              }`}
            >
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#0F2A4A]">
                    <span>{country?.flagEmoji || "🌍"}</span>
                    <span>{country?.name || alert.targetCountrySlug}</span>
                    {isVisitorCountry && (isEn ? " · Near you" : " · Près de chez toi")}
                  </span>

                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadge.cls}`}>
                    {statusBadge.label}
                  </span>
                </div>

                <h2 className="font-display text-xl font-extrabold text-[#0F2A4A]">
                  {alert.companyName}
                </h2>

                <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    {alert.city}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    {alert.sector}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#0F766E]">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {isEn
                      ? `~${alert.estimatedJobsCount} projected hires`
                      : `~${alert.estimatedJobsCount} postes prévus`}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-700">
                  {alert.investmentSummary}
                </p>

                <p className="mt-2 text-xs font-bold text-amber-800">
                  {alert.hiringTimeline}
                </p>

                <div className="mt-4 rounded-2xl bg-[#FAF9F6] p-4">
                  <p className="text-xs font-bold uppercase text-[#0F2A4A]">
                    {isEn ? "In-demand roles & profiles:" : "Profils et spécialités recherchés :"}
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {alert.targetProfiles.map((prof) => (
                      <li key={prof}>• {prof}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <Link
                  href={`${localizedHref("cvStudio", locale)}?standard=${
                    country?.cvStandardCode || "cameroun"
                  }`}
                  className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3 py-2 text-xs font-bold text-white hover:bg-[#1E3A5F]"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>{isEn ? "Tailor my ATS resume" : "Préparer mon CV adapté"}</span>
                </Link>
                <Link
                  href={`${localizedHref("jobs", locale)}?country=${alert.targetCountrySlug}`}
                  className="flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-slate-50"
                >
                  {isEn
                    ? `View jobs (${country?.name || alert.targetCountrySlug})`
                    : `Voir les offres (${country?.name || alert.targetCountrySlug})`}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
