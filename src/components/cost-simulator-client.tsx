"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, CheckCircle2, FileText, Lock, ShieldCheck } from "lucide-react";
import type { CountryRecord, ImmigrationProgramRecord } from "@/types/domain";
import {
  getOpportunityCategoryMeta,
  type LocalizedOpportunity,
} from "@/lib/opportunities-ui";
import {
  getProgramPreparationConfig,
  simulateImmigrationCost,
  type DepartureZoneType,
  type FamilyProfileType,
} from "@/lib/cost-simulator";
import { useCurrency } from "./currency-provider";
import { useLocale } from "./locale-provider";
import { localizedHref } from "@/lib/i18n/routes";

interface CostSimulatorClientProps {
  countries: CountryRecord[];
  programs: ImmigrationProgramRecord[];
  opportunities?: LocalizedOpportunity[];
  initialProgramSlug?: string;
  initialDepartureZone: DepartureZoneType;
  unlockedSlugs?: string[];
  hasAllAccessPass?: boolean;
}

interface SimulatorTarget {
  kind: "program" | "opportunity";
  slug: string;
  countrySlug: string;
  name: string;
  category: string;
  estimatedCostEur: number;
  guidePriceEur: number;
  processingTimeLabel: string;
}

export function CostSimulatorClient({
  countries,
  programs,
  opportunities = [],
  initialProgramSlug,
  initialDepartureZone,
  unlockedSlugs = [],
  hasAllAccessPass = false,
}: CostSimulatorClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const { formatEur } = useCurrency();

  const allTargets: SimulatorTarget[] = useMemo(() => {
    const workTargets: SimulatorTarget[] = programs.map((p) => ({
      kind: "program",
      slug: p.slug,
      countrySlug: p.countrySlug,
      name: p.name,
      category: p.category,
      estimatedCostEur: p.estimatedCostEur,
      guidePriceEur: p.guidePriceEur,
      processingTimeLabel: p.processingTimeLabel,
    }));
    const oppTargets: SimulatorTarget[] = opportunities.map((o) => ({
      kind: "opportunity",
      slug: o.slug,
      countrySlug: o.countrySlug,
      name: o.title,
      category: getOpportunityCategoryMeta(o.category, locale).label,
      estimatedCostEur: o.estimatedCostEur,
      guidePriceEur: 0,
      processingTimeLabel: o.processingTimeLabel,
    }));
    return [...workTargets, ...oppTargets];
  }, [programs, opportunities, locale]);

  const [selectedProgramSlug, setSelectedProgramSlug] = useState(
    initialProgramSlug && allTargets.some((t) => t.slug === initialProgramSlug)
      ? initialProgramSlug
      : allTargets[0]?.slug || ""
  );
  const [familyType, setFamilyType] = useState<FamilyProfileType>("solo");
  const [childrenCount, setChildrenCount] = useState(1);
  const [departureZone, setDepartureZone] =
    useState<DepartureZoneType>(initialDepartureZone);
  const [hasLanguageTest, setHasLanguageTest] = useState(false);
  const [hasDiplomaEval, setHasDiplomaEval] = useState(false);
  const [hasJobOffer, setHasJobOffer] = useState(false);
  const [includeFlightAndHousing, setIncludeFlightAndHousing] = useState(true);

  const selectedProgram = useMemo(
    () => allTargets.find((p) => p.slug === selectedProgramSlug) || allTargets[0],
    [allTargets, selectedProgramSlug]
  );

  const prepConfig = useMemo(
    () => getProgramPreparationConfig(selectedProgram.slug),
    [selectedProgram.slug]
  );

  const countryBySlug = useMemo(
    () => new Map(countries.map((c) => [c.slug, c])),
    [countries]
  );

  const result = useMemo(
    () =>
      simulateImmigrationCost(
        selectedProgram,
        {
          familyType,
          childrenCount,
          departureZone,
          hasLanguageTest,
          hasDiplomaEval,
          hasJobOffer,
          includeFlightAndHousing,
        },
        locale
      ),
    [
      selectedProgram,
      familyType,
      childrenCount,
      departureZone,
      hasLanguageTest,
      hasDiplomaEval,
      hasJobOffer,
      includeFlightAndHousing,
      locale,
    ]
  );

  const destCountry = countryBySlug.get(selectedProgram.countrySlug);
  const isTargetUnlocked =
    hasAllAccessPass || unlockedSlugs.includes(selectedProgram.slug);
  const visibleLineItems = isTargetUnlocked
    ? result.lineItems
    : result.lineItems.slice(0, 2);
  const lockedLineItemsCount = Math.max(0, result.lineItems.length - 2);

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Colonne Paramètres */}
      <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 lg:col-span-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#0F766E]">
          <Calculator className="h-4 w-4" aria-hidden="true" />
          <span>
            {isEn ? "Live calculation in your currency" : "Calcul en direct dans ta devise"}
          </span>
        </div>

        <div>
          <label
            htmlFor="sim-program"
            className="mb-1.5 block text-sm font-bold text-[#0F2A4A]"
          >
            {isEn
              ? "1. Choose destination country and visa program"
              : "1. Choisis le pays et le programme"}
          </label>
          <select
            id="sim-program"
            value={selectedProgram.slug}
            onChange={(e) => {
              setSelectedProgramSlug(e.target.value);
              setHasLanguageTest(false);
              setHasDiplomaEval(false);
            }}
            className="min-h-[52px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold"
          >
            {opportunities.length > 0 ? (
              <>
                <optgroup label={isEn ? "Work & Residency Visas" : "Visas de Travail & Résidence"}>
                  {programs.map((p) => {
                    const c = countryBySlug.get(p.countrySlug);
                    return (
                      <option key={p.slug} value={p.slug}>
                        {c?.flagEmoji ? `${c.flagEmoji} ` : ""}
                        {c?.name || p.countrySlug} - {p.name}
                      </option>
                    );
                  })}
                </optgroup>
                <optgroup
                  label={
                    isEn
                      ? "Study, Scholarships, Visitor & Business"
                      : "Études, Bourses, Visa Visiteur & Affaires"
                  }
                >
                  {opportunities.map((o) => {
                    const c = countryBySlug.get(o.countrySlug);
                    return (
                      <option key={o.slug} value={o.slug}>
                        {c?.flagEmoji ? `${c.flagEmoji} ` : ""}
                        {c?.name || o.countrySlug} - {o.title}
                      </option>
                    );
                  })}
                </optgroup>
              </>
            ) : (
              programs.map((p) => {
                const c = countryBySlug.get(p.countrySlug);
                return (
                  <option key={p.slug} value={p.slug}>
                    {c?.flagEmoji ? `${c.flagEmoji} ` : ""}
                    {c?.name || p.countrySlug} - {p.name}
                  </option>
                );
              })
            )}
          </select>
        </div>

        <div>
          <p className="mb-2 text-sm font-bold text-[#0F2A4A]">
            {isEn ? "2. Household size" : "2. Qui voyage ?"}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: "solo", label: isEn ? "Single" : "Seul(e)" },
                { value: "couple", label: isEn ? "Couple" : "En couple" },
                { value: "famille", label: isEn ? "Family" : "En famille" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFamilyType(opt.value)}
                className={`min-h-[50px] rounded-xl border px-2 py-2 text-xs font-bold transition ${
                  familyType === opt.value
                    ? "border-[#0F2A4A] bg-[#0F2A4A] text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {familyType === "famille" && (
            <div className="mt-3">
              <label
                htmlFor="sim-children"
                className="mb-1 block text-xs font-bold text-slate-700"
              >
                {isEn ? "Number of children" : "Nombre d'enfants"}
              </label>
              <input
                id="sim-children"
                type="number"
                min={1}
                max={6}
                value={childrenCount}
                onChange={(e) => setChildrenCount(Math.max(1, Number(e.target.value) || 1))}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-sm font-bold"
              />
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="sim-departure"
            className="mb-1.5 block text-sm font-bold text-[#0F2A4A]"
          >
            {isEn ? "3. Departure region" : "3. D'où pars-tu ?"}
          </label>
          <select
            id="sim-departure"
            value={departureZone}
            onChange={(e) => setDepartureZone(e.target.value as DepartureZoneType)}
            className="min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold"
          >
            <option value="afrique_centrale">
              {isEn
                ? "Central Africa (Cameroon, Gabon, Congo...)"
                : "Afrique Centrale (Gabon, Cameroun, Congo...)"}
            </option>
            <option value="afrique_ouest">
              {isEn
                ? "West Africa (Ivory Coast, Senegal, Benin...)"
                : "Afrique de l'Ouest (Côte d'Ivoire, Sénégal, Bénin...)"}
            </option>
            <option value="europe">🇪🇺 Europe</option>
            <option value="international">
              {isEn ? "Other international region" : "Autre zone internationale"}
            </option>
          </select>
        </div>

        <div className="space-y-2.5 rounded-2xl bg-[#FAF9F6] p-4 text-sm">
          <p className="text-xs font-bold uppercase text-slate-500">
            {isEn
              ? "4. Items already completed or to include:"
              : "4. Ce que tu as déjà ou veux inclure :"}
          </p>
          {prepConfig.languageRequirement !== "none" && (
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={hasLanguageTest}
                onChange={(e) => setHasLanguageTest(e.target.checked)}
                className="h-5 w-5 accent-[#0D9488]"
              />
              <span>
                {isEn
                  ? prepConfig.languageCheckboxLabel.en
                  : prepConfig.languageCheckboxLabel.fr}
              </span>
            </label>
          )}
          {prepConfig.credentialRequirement !== "none" && (
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={hasDiplomaEval}
                onChange={(e) => setHasDiplomaEval(e.target.checked)}
                className="h-5 w-5 accent-[#0D9488]"
              />
              <span>
                {isEn
                  ? prepConfig.credentialCheckboxLabel.en
                  : prepConfig.credentialCheckboxLabel.fr}
              </span>
            </label>
          )}
          {selectedProgram.kind === "program" && (
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={hasJobOffer}
                onChange={(e) => setHasJobOffer(e.target.checked)}
                className="h-5 w-5 accent-[#0D9488]"
              />
              <span>
                {isEn
                  ? "I hold a valid written job offer"
                  : "J'ai une offre d'emploi ou promesse d'embauche"}
              </span>
            </label>
          )}
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={includeFlightAndHousing}
              onChange={(e) => setIncludeFlightAndHousing(e.target.checked)}
              className="h-5 w-5 accent-[#0D9488]"
            />
            <span>
              {isEn
                ? "Include one-way airfare and 1st-month housing buffer"
                : "Inclure le billet d'avion et le 1er mois sur place"}
            </span>
          </label>
        </div>
      </section>

      {/* Colonne Résultats */}
      <section className="space-y-6 lg:col-span-7">
        <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-[#0F2A4A] to-[#133660] p-6 text-white shadow-md sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-emerald-200">
              {destCountry?.flagEmoji} {destCountry?.name} · {selectedProgram.category}
            </span>
            <span className="text-xs font-semibold text-slate-300">
              {isEn ? "Estimated speed: " : "Délai estimé : "}
              {selectedProgram.processingTimeLabel}
            </span>
          </div>

          <h2 className="mt-3 font-display text-2xl font-extrabold text-white">
            {isEn
              ? "Estimated out-of-pocket budget (excluding proof of funds)"
              : "Budget réel estimé (hors preuve de fonds bloquée)"}
          </h2>

          <p className="mt-2 font-display text-4xl font-extrabold text-emerald-300">
            {formatEur(result.totalCashRequiredEur)}
          </p>

          {result.proofOfFundsEur > 0 ? (
            <p className="mt-2 text-sm text-amber-200">
              {isEn
                ? "+ Proof of settlement funds required in bank account: "
                : "+ Preuve de fonds à montrer sur ton compte bancaire : "}
              <strong>{formatEur(result.proofOfFundsEur)}</strong>{" "}
              {isEn
                ? "(stays yours, not spent on fees). Total including proof of funds: "
                : "(argent qui reste le tien, non dépensé). Total avec preuve de fonds : "}
              <strong>{formatEur(result.totalWithProofOfFundsEur)}</strong>.
            </p>
          ) : (
            <p className="mt-2 text-sm text-emerald-200">
              {isEn
                ? "✓ No major blocked proof of settlement funds required for this configuration."
                : "✓ Aucune grosse preuve de fonds bloquée exigée pour ce cas de figure."}
            </p>
          )}

          <div className="mt-5 rounded-2xl border border-emerald-400/30 bg-white/10 p-4 text-sm">
            <p className="font-bold text-white">
              {isEn
                ? "Estimated savings by applying directly with Nichot:"
                : "Économie estimée en faisant la démarche seul avec Nichot :"}
            </p>
            <p className="mt-1 text-emerald-200">
              {isEn ? "Up to " : "Jusqu'à "}
              <strong>{formatEur(result.savingsWithNichotEur)}</strong>{" "}
              {isEn
                ? "saved compared with average traditional agency retainers ("
                : "économisés par rapport aux honoraires moyens d'une agence classique ("}
              {formatEur(result.estimatedAgencyFeeEur)}).
            </p>
          </div>
        </div>

        {/* Détail ligne par ligne */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="font-display text-xl font-extrabold text-[#0F2A4A]">
            {isEn ? "Line-by-line breakdown" : "Détail poste par poste"}
          </h3>
          <div className="mt-4 divide-y divide-slate-100">
            {visibleLineItems.map((item) => (
              <div
                key={item.label}
                className="flex flex-wrap items-start justify-between gap-2 py-3.5"
              >
                <div className="max-w-md">
                  <p className="text-sm font-bold text-[#0F2A4A]">{item.label}</p>
                  <p className="text-xs text-slate-600">{item.note}</p>
                </div>
                <p className="font-display text-base font-extrabold text-[#0F766E]">
                  {formatEur(item.amountEur)}
                </p>
              </div>
            ))}
          </div>

          {!isTargetUnlocked && lockedLineItemsCount > 0 && (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
                  <p className="text-xs font-bold text-amber-950">
                    {isEn
                      ? `${lockedLineItemsCount} detailed cost items (language tests, apostille, airfare & budget checklist) are reserved for unlocked procedures.`
                      : `${lockedLineItemsCount} postes détaillés (tests, légalisations, billet & plan budgétaire) réservés au pack débloqué.`}
                  </p>
                </div>
                <Link
                  href={
                    selectedProgram.kind === "opportunity"
                      ? localizedHref("opportunityDetail", locale, {
                          slug: selectedProgram.slug,
                        })
                      : localizedHref("programDetail", locale, {
                          slug: selectedProgram.countrySlug,
                          programSlug: selectedProgram.slug,
                        })
                  }
                  className="inline-flex min-h-[40px] items-center rounded-xl bg-[#0F2A4A] px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-[#1E3A5F]"
                >
                  {isEn ? "Unlock full breakdown" : "Débloquer le détail"}
                </Link>
              </div>
            </div>
          )}

          <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2">
            <Link
              href={
                selectedProgram.kind === "opportunity"
                  ? localizedHref("opportunityDetail", locale, {
                      slug: selectedProgram.slug,
                    })
                  : localizedHref("programDetail", locale, {
                      slug: selectedProgram.countrySlug,
                      programSlug: selectedProgram.slug,
                    })
              }
              className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#0F766E]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? "Open step-by-step checklist →" : "Je suis ma procédure →"}</span>
            </Link>
            <Link
              href={`${localizedHref("cvStudio", locale)}?standard=${
                destCountry?.cvStandardCode || "canada"
              }`}
              className="flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#0F2A4A] hover:bg-slate-50"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>
                {isEn
                  ? `Prepare ${destCountry?.name || ""} Resume`
                  : `Préparer mon CV ${destCountry?.name}`}
              </span>
            </Link>
          </div>

          <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
            <span>
              {isEn
                ? "Estimates grounded in 2026 official ministry fee schedules. Switch display currency in the top bar anytime."
                : "Estimations basées sur les tarifs officiels publics 2026. Change la devise en haut de page pour voir en FCFA, Euro, Dollar CA ou Dollar US."}
            </span>
          </p>
        </div>
      </section>
    </div>
  );
}
