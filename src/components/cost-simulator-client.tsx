"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Calculator, CheckCircle2, FileText, Lock, ShieldCheck } from "lucide-react";
import type {
  CountryRecord,
  ImmigrationProgramRecord,
  PlatformPricingConfig,
} from "@/types/domain";
import {
  getOpportunityCategoryMeta,
  type LocalizedOpportunity,
} from "@/lib/opportunities-ui";
import { verifyCheckoutWithRetry } from "@/lib/checkout-client";
import { PaymentMethodModal, type UnifiedPaymentMethod } from "./payment-method-modal";
import { DEFAULT_PLATFORM_PRICING, normalizePricingConfig } from "@/lib/pricing-defaults";
import { isPremiumActionFree } from "@/lib/premium-actions";
import {
  getProgramPreparationConfig,
  simulateImmigrationCost,
  type DepartureZoneType,
  type FamilyProfileType,
} from "@/lib/cost-simulator";
import { trackClientEvent } from "@/lib/analytics-client";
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
  pricing?: PlatformPricingConfig;
  defaultEmail?: string;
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
  pricing = DEFAULT_PLATFORM_PRICING,
  defaultEmail = "",
}: CostSimulatorClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const { currency, formatEur, formatTariff } = useCurrency();
  const safePricing = useMemo(() => normalizePricingConfig(pricing), [pricing]);

  const [localUnlockedSlugs, setLocalUnlockedSlugs] = useState<string[]>(unlockedSlugs);
  const [localAllAccess, setLocalAllAccess] = useState<boolean>(hasAllAccessPass);
  const [simPlan, setSimPlan] = useState<
    "simulator_single" | "program_pack" | "monthly_pass"
  >("simulator_single");
  const [simEmail, setSimEmail] = useState<string>(defaultEmail);
  const [simMethod, setSimMethod] = useState<UnifiedPaymentMethod>("mobile_money");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [simLoading, setSimLoading] = useState(false);
  const [simNotice, setSimNotice] = useState<string | null>(null);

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
      guidePriceEur: safePricing.products.opportunity_pack.eur,
      processingTimeLabel: o.processingTimeLabel,
    }));
    return [...workTargets, ...oppTargets];
  }, [programs, opportunities, locale, safePricing.products.opportunity_pack.eur]);

  const [selectedProgramSlug, setSelectedProgramSlug] = useState(
    initialProgramSlug && allTargets.some((t) => t.slug === initialProgramSlug)
      ? initialProgramSlug
      : allTargets[0]?.slug || ""
  );
  const [familyType, setFamilyType] = useState<FamilyProfileType>("solo");
  const [childrenCount, setChildrenCount] = useState(1);
  const [departureZone, setDepartureZone] =
    useState<DepartureZoneType>(initialDepartureZone);
  const departureTouchedRef = useRef(false);
  useEffect(() => {
    if (!departureTouchedRef.current) {
      setDepartureZone(initialDepartureZone);
    }
  }, [initialDepartureZone]);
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
  const simMountedRef = useRef(false);
  useEffect(() => {
    if (!simMountedRef.current) {
      simMountedRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      trackClientEvent("simulator_used", {
        category: "tools",
        metadata: {
          targetSlug: selectedProgram.slug,
          familyType,
          departureZone,
        },
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [selectedProgram.slug, familyType, departureZone]);

  const simulatorFree = isPremiumActionFree(safePricing, "simulator_breakdown");
  const isTargetUnlocked =
    simulatorFree ||
    localAllAccess ||
    localUnlockedSlugs.includes(selectedProgram.slug) ||
    localUnlockedSlugs.includes("general");
  const visibleLineItems = isTargetUnlocked
    ? result.lineItems
    : result.lineItems.slice(0, 2);
  const lockedLineItemsCount = Math.max(0, result.lineItems.length - 2);

  const simSingleTariff = safePricing.products.simulator_single;
  const pathwayPackTariff =
    selectedProgram.kind === "opportunity"
      ? safePricing.products.opportunity_pack
      : safePricing.products.program_pack;
  const monthlyTariff = safePricing.products.monthly_pass;

  const simSingleLabel = formatTariff(simSingleTariff.eur, simSingleTariff.xaf);
  const pathwayPackLabel = formatTariff(pathwayPackTariff.eur, pathwayPackTariff.xaf);
  const monthlyLabel = formatTariff(monthlyTariff.eur, monthlyTariff.xaf);

  const SIM_PENDING_REF_KEY = "nichot-sim-pending-ref-v1";

  const verifySimulatorPayment = (refCode: string, isStillActive: () => boolean) => {
    setShowPaymentModal(false);
    setSimNotice(
      isEn
        ? `Verifying payment (${refCode})...`
        : `Vérification du paiement (${refCode})...`
    );
    void verifyCheckoutWithRetry(refCode).then((res) => {
      if (!isStillActive()) return;
      if (!res) {
        setSimNotice(
          isEn
            ? `Unable to verify payment (${refCode}) right now. Reload in a few seconds.`
            : `Impossible de vérifier le paiement (${refCode}) pour le moment. Recharge dans quelques secondes.`
        );
        return;
      }
      if (res.status === "paid" && res.unlocked && res.browserUnlocked !== false) {
        try {
          window.sessionStorage.removeItem(SIM_PENDING_REF_KEY);
        } catch {
          // Ignore storage error
        }
        const slugToUnlock =
          res.productRef &&
          res.productRef !== "general" &&
          res.productRef !== "monthly_pass" &&
          res.productRef !== "horizon_pass"
            ? res.productRef
            : selectedProgram.slug;
        setLocalUnlockedSlugs((prev) => Array.from(new Set([...prev, slugToUnlock])));
        if (
          res.hasAllAccessPass ||
          res.productType === "monthly_pass" ||
          res.productType === "horizon_pass"
        ) {
          setLocalAllAccess(true);
        }
        setSimNotice(
          isEn
            ? `Payment confirmed (${res.referenceCode})! Your full cost breakdown is unlocked.`
            : `Paiement confirmé (${res.referenceCode}) ! Ton budget détaillé est débloqué.`
        );
      } else if (res.status === "pending") {
        setSimNotice(
          isEn
            ? `Payment (${res.referenceCode}) is still pending operator confirmation.`
            : `Le paiement (${res.referenceCode}) est encore en attente de confirmation opérateur.`
        );
      } else {
        try {
          window.sessionStorage.removeItem(SIM_PENDING_REF_KEY);
        } catch {
          // Ignore storage error
        }
        setSimNotice(
          isEn
            ? `Payment (${res.referenceCode}) was not completed.`
            : `Le paiement (${res.referenceCode}) n'a pas abouti.`
        );
      }
    });
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paymentRef = params.get("payment_ref");
    const paymentCancelled = params.get("payment_cancelled");
    if (paymentRef || paymentCancelled) {
      params.delete("payment_ref");
      params.delete("payment_cancelled");
      const cleanedQuery = params.toString();
      try {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${cleanedQuery ? `?${cleanedQuery}` : ""}${window.location.hash}`
        );
      } catch {
        // Ignore history errors
      }
    }

    let active = true;
    if (paymentRef) {
      try {
        window.sessionStorage.removeItem(SIM_PENDING_REF_KEY);
      } catch {
        // Ignore storage error
      }
      const timer = window.setTimeout(() => {
        if (!active) return;
        verifySimulatorPayment(paymentRef, () => active);
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }

    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setSimLoading(false);
      setShowPaymentModal(false);
      try {
        const storedRef = window.sessionStorage.getItem(SIM_PENDING_REF_KEY);
        if (storedRef) {
          verifySimulatorPayment(storedRef, () => active);
        }
      } catch {
        // Ignore storage error
      }
    };
    window.addEventListener("pageshow", handlePageShow);

    try {
      const storedRef = window.sessionStorage.getItem(SIM_PENDING_REF_KEY);
      if (storedRef) {
        const timer = window.setTimeout(() => {
          if (!active) return;
          verifySimulatorPayment(storedRef, () => active);
        }, 0);
        return () => {
          active = false;
          window.clearTimeout(timer);
          window.removeEventListener("pageshow", handlePageShow);
        };
      }
    } catch {
      // Ignore storage error
    }

    return () => {
      active = false;
      window.removeEventListener("pageshow", handlePageShow);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSimulatorUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    setSimNotice(null);
    setShowPaymentModal(true);
  };

  const executeSimulatorCheckout = async (
    chosenMethod: UnifiedPaymentMethod,
    confirmedEmail: string
  ) => {
    setSimLoading(true);
    setSimNotice(null);
    try {
      const returnPath = `${localizedHref("simulator", locale)}?program=${encodeURIComponent(
        selectedProgram.slug
      )}`;
      const productType =
        simPlan === "program_pack" && selectedProgram.kind === "opportunity"
          ? "opportunity_pack"
          : simPlan;
      const productRef =
        simPlan === "monthly_pass" ? "monthly_pass" : selectedProgram.slug;

      const res = await fetch("/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType,
          productRef,
          email: confirmedEmail,
          currency,
          paymentMethod: chosenMethod,
          returnPath,
          locale,
        }),
      });
      const json = await res.json();
      if (json.success && json.data?.checkoutUrl) {
        const refCode = json.data?.order?.referenceCode as string | undefined;
        if (typeof window !== "undefined" && refCode) {
          try {
            window.sessionStorage.setItem(SIM_PENDING_REF_KEY, refCode);
          } catch {
            // Ignore storage error
          }
        }
        setShowPaymentModal(false);
        window.location.assign(json.data.checkoutUrl);
        return;
      }
      if (json.success) {
        setShowPaymentModal(false);
        setLocalUnlockedSlugs((prev) =>
          Array.from(new Set([...prev, selectedProgram.slug]))
        );
        if (simPlan === "monthly_pass") {
          setLocalAllAccess(true);
        }
        setSimNotice(
          isEn
            ? `Payment confirmed (${json.data.order.referenceCode})! Full cost breakdown unlocked.`
            : `Paiement confirmé (${json.data.order.referenceCode}) ! Ventilation détaillée débloquée.`
        );
      } else {
        setSimNotice(
          json.error?.message ||
            (isEn ? "Checkout failed." : "Impossible de lancer le paiement.")
        );
      }
    } catch {
      setSimNotice(
        isEn ? "Connection error. Please try again." : "Erreur de connexion. Réessaie."
      );
    } finally {
      setSimLoading(false);
    }
  };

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
            onChange={(e) => {
              departureTouchedRef.current = true;
              setDepartureZone(e.target.value as DepartureZoneType);
            }}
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
          <p className="mt-1.5 text-xs text-slate-500">
            {isEn
              ? "Automatically matched to your detected country (editable anytime)."
              : "Pré-sélectionné automatiquement selon ton pays d'origine (modifiable ici)."}
          </p>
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-extrabold text-[#0F2A4A]">
              {isEn ? "Line-by-line breakdown" : "Détail poste par poste"}
            </h3>
            {simulatorFree && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {isEn ? "Full breakdown free" : "Détail complet gratuit"}
              </span>
            )}
          </div>
          {simNotice && !showPaymentModal && isTargetUnlocked && (
            <p
              role="status"
              className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-bold text-emerald-950"
            >
              {simNotice}
            </p>
          )}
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
            <div className="mt-4 rounded-2xl border-2 border-[#0F2A4A] bg-gradient-to-br from-[#0F2A4A] to-[#1E3A5F] p-5 text-white">
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <div>
                  <p className="text-sm font-extrabold text-white">
                    {isEn
                      ? `${lockedLineItemsCount} detailed cost items (language tests, apostille, airfare & proof of funds) locked`
                      : `${lockedLineItemsCount} postes détaillés (tests, légalisations, billet & preuve de fonds) verrouillés`}
                  </p>
                  <p className="mt-1 text-xs text-slate-200">
                    {isEn
                      ? "Unlock only this simulation breakdown, the full pathway pack, or a 1-Month All-Access Subscription."
                      : "Débloque uniquement cette simulation, le pack procédure complet ou l'Abonnement Mensuel Tout-Accès."}
                  </p>
                </div>
              </div>

              {simNotice && !showPaymentModal && (
                <p className="mt-3 rounded-xl bg-white/15 p-2.5 text-xs font-bold text-amber-200">
                  {simNotice}
                </p>
              )}

              <form onSubmit={handleSimulatorUnlock} className="mt-4 space-y-3">
                <div className="grid gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setSimPlan("simulator_single")}
                    className={`min-h-[54px] rounded-xl p-2.5 text-left text-xs font-bold ${
                      simPlan === "simulator_single"
                        ? "bg-amber-400 text-slate-900"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    <span className="block">{isEn ? "1 Breakdown" : "Cette simulation"}</span>
                    <span className="block font-extrabold">{simSingleLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimPlan("program_pack")}
                    className={`min-h-[54px] rounded-xl p-2.5 text-left text-xs font-bold ${
                      simPlan === "program_pack"
                        ? "bg-amber-400 text-slate-900"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    <span className="block">{isEn ? "Pathway Pack" : "Pack Procédure"}</span>
                    <span className="block font-extrabold">{pathwayPackLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimPlan("monthly_pass")}
                    className={`min-h-[54px] rounded-xl p-2.5 text-left text-xs font-bold ${
                      simPlan === "monthly_pass"
                        ? "bg-amber-400 text-slate-900"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    <span className="block">{isEn ? "Monthly Sub." : "Abo. Mensuel"}</span>
                    <span className="block font-extrabold">{monthlyLabel}</span>
                  </button>
                </div>

                <input
                  type="email"
                  value={simEmail}
                  onChange={(e) => setSimEmail(e.target.value)}
                  placeholder={isEn ? "Your email address" : "Ton adresse e-mail"}
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
                />

                {(() => {
                  const activeLabel =
                    simPlan === "simulator_single"
                      ? simSingleLabel
                      : simPlan === "program_pack"
                        ? pathwayPackLabel
                        : monthlyLabel;
                  return (
                    <button
                      type="submit"
                      disabled={simLoading}
                      className="min-h-[52px] w-full rounded-xl bg-[#D97706] px-5 py-2.5 text-sm font-extrabold text-white shadow-md hover:bg-amber-700 disabled:opacity-60"
                    >
                      {isEn
                        ? `Unlock full breakdown (${activeLabel}) →`
                        : `Débloquer le détail (${activeLabel}) →`}
                    </button>
                  );
                })()}
              </form>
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

      {(() => {
        const activeTariff =
          simPlan === "simulator_single"
            ? simSingleTariff
            : simPlan === "program_pack"
              ? pathwayPackTariff
              : monthlyTariff;
        const planTitle =
          simPlan === "simulator_single"
            ? `${isEn ? "Cost breakdown" : "Budget détaillé"} · ${selectedProgram.name}`
            : simPlan === "program_pack"
              ? `${isEn ? "Pathway Pack" : "Pack Procédure"} · ${selectedProgram.name}`
              : isEn
                ? monthlyTariff.labelEn
                : monthlyTariff.labelFr;
        return (
          <PaymentMethodModal
            isOpen={showPaymentModal}
            onClose={() => setShowPaymentModal(false)}
            planTitle={planTitle}
            planBadge={isEn ? activeTariff.badgeEn : activeTariff.badgeFr}
            priceEur={activeTariff.eur}
            priceXaf={activeTariff.xaf}
            email={simEmail}
            onEmailChange={setSimEmail}
            selectedMethod={simMethod}
            onSelectMethod={setSimMethod}
            onConfirmPayment={executeSimulatorCheckout}
            loading={simLoading}
            error={simNotice}
          />
        );
      })()}
    </div>
  );
}
