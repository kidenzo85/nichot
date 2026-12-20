"use client";

import { startTransition, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, FileText, Globe2, GraduationCap } from "lucide-react";
import { useLocale } from "./locale-provider";
import { useVisitorCountry } from "./visitor-country-provider";
import { dispatchNavigationStart } from "./navigation-feedback";
import { trackClientEvent } from "@/lib/analytics-client";
import { getLocalizedCountryLabel } from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import type { CountryRecord } from "@/types/domain";

interface GuidedStartAssistantProps {
  countries: CountryRecord[];
}

export function GuidedStartAssistant({ countries }: GuidedStartAssistantProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const { visitorOption } = useVisitorCountry();
  const isEn = locale === "en";
  const [selectedCountry, setSelectedCountry] = useState<string>("canada");
  const [profession, setProfession] = useState<string>("");
  const [goal, setGoal] = useState<"jobs" | "programs" | "opportunities" | "cv">("jobs");
  const [isOpening, setIsOpening] = useState(false);

  const quickPickCountries = useMemo(() => countries.slice(0, 8), [countries]);
  const isCustomCountrySelected = !quickPickCountries.some((c) => c.slug === selectedCountry);
  const visitorCountryLabel = getLocalizedCountryLabel(visitorOption, locale);

  const targetUrl = useMemo(() => {
    if (goal === "programs") {
      return localizedHref("countryDetail", locale, { slug: selectedCountry });
    }
    if (goal === "opportunities") {
      const oppParams = new URLSearchParams();
      oppParams.set("country", selectedCountry);
      return `${localizedHref("opportunities", locale)}?${oppParams.toString()}`;
    }
    if (goal === "cv") {
      const standard = countries.find((c) => c.slug === selectedCountry)?.cvStandardCode || "canada";
      const cvParams = new URLSearchParams();
      cvParams.set("standard", standard);
      if (profession.trim()) {
        cvParams.set("profession", profession.trim());
      }
      return `${localizedHref("cvStudio", locale)}?${cvParams.toString()}`;
    }
    const params = new URLSearchParams();
    params.set("country", selectedCountry);
    if (profession.trim()) params.set("q", profession.trim());
    return `${localizedHref("jobs", locale)}?${params.toString()}`;
  }, [goal, locale, selectedCountry, countries, profession]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      router.prefetch?.(targetUrl);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [router, targetUrl]);

  const handleGo = (e: React.FormEvent) => {
    e.preventDefault();
    trackClientEvent("guided_assistant_submitted", {
      category: "tools",
      metadata: {
        countrySlug: selectedCountry,
        goal,
      },
    });
    setIsOpening(true);
    dispatchNavigationStart();
    startTransition(() => {
      router.push(targetUrl);
    });
  };

  return (
    <form
      onSubmit={handleGo}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-900/5 sm:p-7"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
          {isEn ? "Quick 3-click setup" : "Guide rapide en 3 clics"}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
            {isEn ? "From:" : "Départ :"} {visitorOption.flagEmoji} {visitorCountryLabel}
          </span>
          <span className="text-xs font-medium text-slate-500">
            {isEn ? "Simple & free" : "Simple & gratuit"}
          </span>
        </div>
      </div>

      {/* Étape 1 : Choix visuel du pays */}
      <div className="mb-5">
        <p className="mb-2.5 text-sm font-bold text-[#0F2A4A]">
          {isEn
            ? "1. Where do you want to work or relocate?"
            : "1. Où veux-tu travailler ou t'installer ?"}
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {quickPickCountries.map((c) => {
            const active = selectedCountry === c.slug;
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => setSelectedCountry(c.slug)}
                className={`flex min-h-[52px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-semibold transition ${
                  active
                    ? "border-[#0F2A4A] bg-[#0F2A4A] text-white shadow-sm"
                    : "border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-400 hover:bg-white"
                }`}
              >
                <span className="shrink-0 text-xl" aria-hidden="true">
                  {c.flagEmoji}
                </span>
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-2.5">
          <label
            htmlFor="quick-country-select"
            className="mb-1 block text-xs font-semibold text-slate-600"
          >
            {isEn
              ? `All destinations (${countries.length} countries: UK, Switzerland, Spain, Australia...)`
              : `Toutes les destinations (${countries.length} pays : Suisse, Royaume-Uni, Espagne, Australie...)`}
          </label>
          <select
            id="quick-country-select"
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            className={`min-h-[46px] w-full rounded-xl border bg-white px-3.5 text-sm font-semibold text-[#0F2A4A] transition ${
              isCustomCountrySelected
                ? "border-[#0F2A4A] ring-1 ring-[#0F2A4A]/20"
                : "border-slate-300"
            }`}
          >
            {countries.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.flagEmoji} {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Étape 2 : Métier */}
      <div className="mb-5">
        <label
          htmlFor="quick-profession"
          className="mb-2 block text-sm font-bold text-[#0F2A4A]"
        >
          {isEn
            ? "2. What is your occupation or field? (optional)"
            : "2. Quel est ton métier ou domaine ? (facultatif)"}
        </label>
        <input
          id="quick-profession"
          type="text"
          value={profession}
          onChange={(e) => setProfession(e.target.value)}
          placeholder={
            isEn
              ? "E.g., Software Engineer, Nurse, Logistics, Accountant..."
              : "Ex : Développeur, Infirmier, Logistique, Comptable, BTP..."
          }
          className="min-h-[54px] w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 placeholder:text-slate-400"
        />
      </div>

      {/* Étape 3 : Que veux-tu faire ? */}
      <div className="mb-6">
        <p className="mb-2.5 text-sm font-bold text-[#0F2A4A]">
          {isEn ? "3. What do you want to see first?" : "3. Que veux-tu voir en premier ?"}
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setGoal("jobs")}
            className={`flex min-h-[56px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
              goal === "jobs"
                ? "border-[#0D9488] bg-teal-50 text-[#0F766E]"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isEn ? "Job openings" : "Offres d'emploi"}</span>
          </button>
          <button
            type="button"
            onClick={() => setGoal("programs")}
            className={`flex min-h-[56px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
              goal === "programs"
                ? "border-[#0D9488] bg-teal-50 text-[#0F766E]"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Globe2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isEn ? "Work visa guide" : "Je suis ma procédure"}</span>
          </button>
          <button
            type="button"
            onClick={() => setGoal("opportunities")}
            className={`flex min-h-[56px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
              goal === "opportunities"
                ? "border-[#0D9488] bg-teal-50 text-[#0F766E]"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isEn ? "Study, Grants & Visit" : "Études, Bourses & Visite"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setGoal("cv")}
            className={`flex min-h-[56px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
              goal === "cv"
                ? "border-[#0D9488] bg-teal-50 text-[#0F766E]"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isEn ? "Build my resume" : "Faire mon CV"}</span>
          </button>
        </div>
      </div>

      {(() => {
        const activeCountry = countries.find((c) => c.slug === selectedCountry);
        const goalLabel =
          goal === "jobs"
            ? isEn
              ? "Job openings"
              : "Offres d'emploi"
            : goal === "programs"
              ? isEn
                ? "Work visa guide"
                : "Guide procédure visa"
              : goal === "opportunities"
                ? isEn
                  ? "Study, Grants & Visit"
                  : "Études, Bourses & Visite"
                : isEn
                  ? "Resume Studio"
                  : "Studio CV adapté";
        return (
          <p
            aria-live="polite"
            className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
          >
            <span className="text-slate-500">
              {isEn ? "Next screen: " : "Prochaine étape : "}
            </span>
            <span className="text-[#0F2A4A]">{goalLabel}</span>
            {activeCountry && (
              <span className="text-[#0F2A4A]">
                {` · ${activeCountry.flagEmoji} ${activeCountry.name}`}
              </span>
            )}
            {profession.trim() && (
              <>
                {" · "}
                <span className="text-[#0F766E]">{profession.trim()}</span>
              </>
            )}
          </p>
        );
      })()}

      <button
        type="submit"
        onMouseEnter={() => router.prefetch?.(targetUrl)}
        onTouchStart={() => router.prefetch?.(targetUrl)}
        onFocus={() => router.prefetch?.(targetUrl)}
        className="flex min-h-[60px] w-full items-center justify-center gap-2 rounded-xl bg-[#D97706] px-6 py-3.5 text-base font-extrabold text-white shadow-md transition active:scale-[0.98] hover:bg-amber-700"
      >
        <span>
          {isOpening
            ? isEn
              ? "Opening results..."
              : "Ouverture en cours..."
            : isEn
              ? "See results now"
              : "Voir les résultats maintenant"}
        </span>
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </form>
  );
}
