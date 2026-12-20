"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { PassportMobilityProfile, VisaAccessType } from "@/types/domain";
import { useLocale } from "./locale-provider";
import { localizedHref } from "@/lib/i18n/routes";

interface VisaFreeExplorerClientProps {
  profiles: PassportMobilityProfile[];
  initialPassportSlug: string;
}

export function VisaFreeExplorerClient({
  profiles,
  initialPassportSlug,
}: VisaFreeExplorerClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const defaultSlug = profiles.some((p) => p.passportSlug === initialPassportSlug)
    ? initialPassportSlug
    : profiles[0]?.passportSlug || "cameroun";

  const [selectedSlug, setSelectedSlug] = useState(defaultSlug);
  const passportTouchedRef = useRef(false);
  useEffect(() => {
    if (!passportTouchedRef.current) {
      setSelectedSlug(defaultSlug);
    }
  }, [defaultSlug]);
  const [accessFilter, setAccessFilter] = useState<"all" | VisaAccessType>("all");
  const [search, setSearch] = useState("");

  const activeProfile = useMemo(
    () =>
      profiles.find((p) => p.passportSlug === selectedSlug) || profiles[0],
    [profiles, selectedSlug]
  );

  const filteredDestinations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeProfile.destinations.filter((dest) => {
      if (accessFilter !== "all" && dest.accessType !== accessFilter) return false;
      if (q) {
        return (
          dest.destinationName.toLowerCase().includes(q) ||
          dest.regionLabel.toLowerCase().includes(q) ||
          dest.travelTip.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeProfile, accessFilter, search]);

  const counts = useMemo(() => {
    const sansVisa = activeProfile.destinations.filter(
      (d) => d.accessType === "sans_visa"
    ).length;
    const arrivee = activeProfile.destinations.filter(
      (d) => d.accessType === "visa_arrivee"
    ).length;
    const eVisa = activeProfile.destinations.filter(
      (d) => d.accessType === "e_visa"
    ).length;
    return { sansVisa, arrivee, eVisa };
  }, [activeProfile]);

  return (
    <div className="space-y-6">
      {/* Sélection du passeport */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <p className="text-sm font-bold text-[#0F2A4A]">
          {isEn ? "1. Select your passport:" : "1. Quel est ton passeport actuel ?"}
        </p>
        <div className="mt-3 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {profiles.map((p) => {
            const active = p.passportSlug === activeProfile.passportSlug;
            return (
              <button
                key={p.passportSlug}
                type="button"
                onClick={() => {
                  passportTouchedRef.current = true;
                  setSelectedSlug(p.passportSlug);
                }}
                className={`flex min-h-[50px] shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold whitespace-nowrap transition ${
                  active
                    ? "border-[#0F2A4A] bg-[#0F2A4A] text-white"
                    : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span className="text-lg" aria-hidden="true">
                  {p.flagEmoji}
                </span>
                <span>{p.countryName}</span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 rounded-2xl bg-[#FAF9F6] p-4 text-sm leading-relaxed text-slate-700">
          {activeProfile.summary}
        </p>

        {/* Filtres par type d'entrée + recherche */}
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => setAccessFilter("all")}
              className={`min-h-[44px] shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap ${
                accessFilter === "all"
                  ? "bg-[#0F2A4A] text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {isEn
                ? `All (${activeProfile.destinations.length})`
                : `Tout (${activeProfile.destinations.length})`}
            </button>
            <button
              type="button"
              onClick={() => setAccessFilter("sans_visa")}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap ${
                accessFilter === "sans_visa"
                  ? "bg-emerald-700 text-white"
                  : "bg-emerald-50 text-emerald-900"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              <span>{isEn ? `Visa-free (${counts.sansVisa})` : `Sans visa (${counts.sansVisa})`}</span>
            </button>
            <button
              type="button"
              onClick={() => setAccessFilter("visa_arrivee")}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap ${
                accessFilter === "visa_arrivee"
                  ? "bg-amber-600 text-white"
                  : "bg-amber-50 text-amber-900"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
              <span>
                {isEn
                  ? `Visa on arrival (${counts.arrivee})`
                  : `Visa à l'arrivée (${counts.arrivee})`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setAccessFilter("e_visa")}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap ${
                accessFilter === "e_visa"
                  ? "bg-blue-700 text-white"
                  : "bg-blue-50 text-blue-900"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-blue-400" aria-hidden="true" />
              <span>{isEn ? `Online e-Visa (${counts.eVisa})` : `e-Visa en ligne (${counts.eVisa})`}</span>
            </button>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isEn ? "Search destination country..." : "Chercher un pays de destination..."
            }
            aria-label={isEn ? "Search destination" : "Chercher une destination"}
            className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm md:w-64"
          />
        </div>
      </section>

      {/* Grille des destinations */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filteredDestinations.map((dest) => {
          const badgeStyle =
            dest.accessType === "sans_visa"
              ? "bg-emerald-100 text-emerald-900"
              : dest.accessType === "visa_arrivee"
                ? "bg-amber-100 text-amber-900"
                : "bg-blue-100 text-blue-900";
          const badgeLabel =
            dest.accessType === "sans_visa"
              ? isEn
                ? "Direct entry · Visa-free"
                : "Billet direct · Sans visa"
              : dest.accessType === "visa_arrivee"
                ? isEn
                  ? "Visa on arrival"
                  : "Visa à l'arrivée"
                : isEn
                  ? "Online e-Visa"
                  : "e-Visa en ligne";

          return (
            <article
              key={`${activeProfile.passportSlug}-${dest.destinationName}`}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-3xl" aria-hidden="true">
                    {dest.destinationFlag}
                  </span>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${badgeStyle}`}>
                    {badgeLabel}
                  </span>
                </div>

                <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
                  {dest.destinationName}
                </h2>
                <p className="text-xs font-semibold text-slate-500">{dest.regionLabel}</p>

                <div className="mt-3 space-y-1 text-xs text-slate-700">
                  <p>
                    <strong>{isEn ? "Stay limit:" : "Séjour :"}</strong> {dest.maxStayLabel}
                  </p>
                  <p>
                    <strong>{isEn ? "Entry fee:" : "Frais d'entrée :"}</strong> {dest.feeLabel}
                  </p>
                </div>

                <p className="mt-3 rounded-xl bg-[#FAF9F6] p-3 text-xs leading-relaxed text-slate-700">
                  {isEn ? "Tip:" : "Conseil :"} {dest.travelTip}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {/* Note légale & passerelle travail */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
        <p className="font-bold text-[#0F2A4A]">
          {isEn
            ? "Important: visa-free entry is not an automatic work permit"
            : "Important : voyager sans visa n'est pas un permis de travail automatique"}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          {isEn
            ? "Visa-free entry or visa-on-arrival covers short-term visits, business meetings, or conferences. To sign a salaried employment contract abroad, explore our "
            : "L'entrée sans visa ou avec visa à l'arrivée autorise le séjour court terme (visite, prospection, salons professionnels). Pour signer un emploi salarié sur place, consultez nos "}
          <Link href={localizedHref("procedures", locale)} className="font-bold text-[#1D4ED8] underline">
            {isEn ? "official work visa programs" : "programmes officiels de permis de travail"}
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
