"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Coins,
  Globe2,
  RefreshCw,
  RotateCcw,
  Save,
  Tag,
} from "lucide-react";
import { convertFromEur, formatAmountInCurrency } from "@/lib/currency";
import {
  cloneDefaultPlatformPricing,
  computeSuggestedXaf,
  normalizePricingConfig,
} from "@/lib/pricing-defaults";
import {
  PREMIUM_ACTION_KEYS,
  getFreePremiumActions,
  isPremiumActionFree,
} from "@/lib/premium-actions";
import { AdminPremiumActionsManager } from "./admin-premium-actions-manager";
import { useLocale } from "./locale-provider";
import type {
  ExchangeRatesConfig,
  PlatformPricingConfig,
  ProductTariffConfig,
  TariffProductKey,
} from "@/types/domain";

export interface AdminProgramPricingItem {
  id: string;
  slug: string;
  countrySlug: string;
  name: string;
  category: string;
  isPaidGuide: boolean;
  guidePriceEur: number;
  guidePriceXaf: number;
  updatedAt: string;
}

export interface AdminOpportunityPricingItem {
  id: string;
  slug: string;
  countrySlug: string;
  title: string;
  category: string;
  isPaidGuide: boolean;
  guidePriceEur: number;
  guidePriceXaf: number;
  updatedAt: string;
}

interface AdminPricingManagerProps {
  initialPricing: PlatformPricingConfig;
  initialPrograms: AdminProgramPricingItem[];
  initialOpportunities: AdminOpportunityPricingItem[];
}

const PRODUCT_ORDER: TariffProductKey[] = [
  "cv_single",
  "job_apply_single",
  "simulator_single",
  "cv_pro",
  "monthly_pass",
  "horizon_pass",
  "expert_review",
  "program_pack",
  "opportunity_pack",
];

type SubSection = "access" | "packs" | "rates" | "programs" | "opportunities";

export function AdminPricingManager({
  initialPricing,
  initialPrograms,
  initialOpportunities,
}: AdminPricingManagerProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const normalizedInitialPricing = useMemo(
    () => normalizePricingConfig(initialPricing),
    [initialPricing]
  );
  const [subSection, setSubSection] = useState<SubSection>("packs");
  const [pricing, setPricing] = useState<PlatformPricingConfig>(normalizedInitialPricing);
  const [programs, setPrograms] = useState<AdminProgramPricingItem[]>(initialPrograms);
  const [opportunities, setOpportunities] =
    useState<AdminOpportunityPricingItem[]>(initialOpportunities);

  const [expandedLabels, setExpandedLabels] = useState<Record<string, boolean>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Program filters & bulk
  const [programSearch, setProgramSearch] = useState("");
  const [programFilterMode, setProgramFilterMode] = useState<"all" | "paid" | "free">("all");
  const [bulkProgPaid, setBulkProgPaid] = useState(true);
  const [bulkProgEur, setBulkProgEur] = useState(normalizedInitialPricing.products.program_pack.eur);
  const [bulkProgXaf, setBulkProgXaf] = useState(normalizedInitialPricing.products.program_pack.xaf);

  // Opportunity filters & bulk
  const [oppSearch, setOppSearch] = useState("");
  const [oppCatFilter, setOppCatFilter] = useState<string>("all");
  const [bulkOppPaid, setBulkOppPaid] = useState(true);
  const [bulkOppEur, setBulkOppEur] = useState(normalizedInitialPricing.products.opportunity_pack.eur);
  const [bulkOppXaf, setBulkOppXaf] = useState(normalizedInitialPricing.products.opportunity_pack.xaf);

  const updateProductField = <K extends keyof ProductTariffConfig>(
    key: TariffProductKey,
    field: K,
    value: ProductTariffConfig[K]
  ) => {
    setPricing((prev) => ({
      ...prev,
      products: {
        ...prev.products,
        [key]: {
          ...prev.products[key],
          [field]: value,
        },
      },
    }));
  };

  const updateRateField = (code: keyof ExchangeRatesConfig, value: number) => {
    setPricing((prev) => ({
      ...prev,
      exchangeRates: {
        ...prev.exchangeRates,
        [code]: value,
      },
    }));
  };

  const handleSavePlatformPricing = async () => {
    setBusyKey("platform");
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_platform",
          products: pricing.products,
          exchangeRates: {
            XAF: Number(pricing.exchangeRates.XAF) || 655.957,
            CAD: Number(pricing.exchangeRates.CAD) || 1.48,
            USD: Number(pricing.exchangeRates.USD) || 1.09,
          },
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setNotice({
          type: "error",
          text:
            json.error?.message ||
            (isEn ? "Unable to save tariffs." : "Impossible d'enregistrer les tarifs."),
        });
        return;
      }
      setPricing(json.data.pricing);
      setNotice({
        type: "success",
        text: isEn
          ? "Global packs and exchange rates saved and active across the platform."
          : json.message,
      });
    } catch {
      setNotice({
        type: "error",
        text: isEn ? "Network error while saving." : "Erreur réseau lors de l'enregistrement.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleResetDefaults = async () => {
    setBusyKey("reset");
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_defaults" }),
      });
      const json = await res.json();
      if (!json.success) {
        setNotice({
          type: "error",
          text:
            json.error?.message ||
            (isEn ? "Unable to reset defaults." : "Impossible de réinitialiser."),
        });
        return;
      }
      setPricing(json.data.pricing ?? cloneDefaultPlatformPricing());
      setConfirmReset(false);
      setNotice({
        type: "success",
        text: isEn
          ? "Global packs and exchange rates restored to default values."
          : json.message,
      });
    } catch {
      setNotice({
        type: "error",
        text: isEn ? "Network error." : "Erreur réseau.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveProgram = async (item: AdminProgramPricingItem) => {
    setBusyKey(`prog:${item.slug}`);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_program",
          slug: item.slug,
          isPaidGuide: item.isPaidGuide,
          guidePriceEur: Number(item.guidePriceEur) || 0,
          guidePriceXaf: Number(item.guidePriceXaf) || 0,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setNotice({
          type: "error",
          text: json.error?.message || (isEn ? "Save failed." : "Échec de la mise à jour."),
        });
        return;
      }
      const updated = json.data.program as AdminProgramPricingItem;
      setPrograms((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)));
      setNotice({
        type: "success",
        text: isEn ? `Updated pricing for "${updated.name}".` : json.message,
      });
    } catch {
      setNotice({
        type: "error",
        text: isEn ? "Network error." : "Erreur réseau.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleBulkApplyPrograms = async () => {
    setBusyKey("bulk_programs");
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply_bulk_programs",
          isPaidGuide: bulkProgPaid,
          guidePriceEur: Number(bulkProgEur) || 0,
          guidePriceXaf: Number(bulkProgXaf) || 0,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setNotice({
          type: "error",
          text: json.error?.message || (isEn ? "Bulk update failed." : "Échec de la mise à jour."),
        });
        return;
      }
      setPrograms(json.data.programs);
      setNotice({
        type: "success",
        text: isEn
          ? `Applied pricing to ${json.data.programs.length} programs.`
          : json.message,
      });
    } catch {
      setNotice({
        type: "error",
        text: isEn ? "Network error." : "Erreur réseau.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveOpportunity = async (item: AdminOpportunityPricingItem) => {
    setBusyKey(`opp:${item.slug}`);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_opportunity",
          slug: item.slug,
          isPaidGuide: item.isPaidGuide,
          guidePriceEur: Number(item.guidePriceEur) || 0,
          guidePriceXaf: Number(item.guidePriceXaf) || 0,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setNotice({
          type: "error",
          text: json.error?.message || (isEn ? "Save failed." : "Échec de la mise à jour."),
        });
        return;
      }
      const updated = json.data.opportunity as AdminOpportunityPricingItem;
      setOpportunities((prev) =>
        prev.map((o) => (o.slug === updated.slug ? updated : o))
      );
      setNotice({
        type: "success",
        text: isEn ? `Updated pricing for "${updated.title}".` : json.message,
      });
    } catch {
      setNotice({
        type: "error",
        text: isEn ? "Network error." : "Erreur réseau.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleBulkApplyOpportunities = async () => {
    setBusyKey("bulk_opportunities");
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply_bulk_opportunities",
          isPaidGuide: bulkOppPaid,
          guidePriceEur: Number(bulkOppEur) || 0,
          guidePriceXaf: Number(bulkOppXaf) || 0,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setNotice({
          type: "error",
          text: json.error?.message || (isEn ? "Bulk update failed." : "Échec de la mise à jour."),
        });
        return;
      }
      setOpportunities(json.data.opportunities);
      setNotice({
        type: "success",
        text: isEn
          ? `Applied pricing to ${json.data.opportunities.length} opportunities.`
          : json.message,
      });
    } catch {
      setNotice({
        type: "error",
        text: isEn ? "Network error." : "Erreur réseau.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const filteredPrograms = useMemo(() => {
    const q = programSearch.trim().toLowerCase();
    return programs.filter((p) => {
      if (programFilterMode === "paid" && !p.isPaidGuide) return false;
      if (programFilterMode === "free" && p.isPaidGuide) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.countrySlug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [programs, programSearch, programFilterMode]);

  const filteredOpportunities = useMemo(() => {
    const q = oppSearch.trim().toLowerCase();
    return opportunities.filter((o) => {
      if (oppCatFilter !== "all" && o.category !== oppCatFilter) return false;
      if (!q) return true;
      return (
        o.title.toLowerCase().includes(q) ||
        o.countrySlug.toLowerCase().includes(q) ||
        o.category.toLowerCase().includes(q)
      );
    });
  }, [opportunities, oppSearch, oppCatFilter]);

  const paidProgramsCount = programs.filter((p) => p.isPaidGuide).length;
  const paidOppsCount = opportunities.filter((o) => o.isPaidGuide).length;
  const freeActionsCount = getFreePremiumActions(pricing).length;
  const paidActionsCount = PREMIUM_ACTION_KEYS.length - freeActionsCount;

  return (
    <div className="space-y-6">
      {/* Header clarity banner */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#0F766E]">
              <Coins className="h-4 w-4" aria-hidden="true" />
              <span>
                {isEn
                  ? "Centralized Platform Pricing Control"
                  : "Pilotage Centralisé de Tous les Tarifs"}
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0F2A4A]">
              {isEn
                ? "Configure every pack, program fee, opportunity price, and currency rate"
                : "Configurez chaque pack, chaque programme, chaque opportunité et les taux de change"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {isEn
                ? "Every adjustment saved here takes effect immediately on the public Pricing page, Resume Studio, Job Direct Apply, Guided Checklists, SasPay Mobile Money, and PayPal / Card checkout."
                : "Chaque tarif enregistré ici s'applique immédiatement sur la page Tarifs, le Studio CV, la Candidature Directe, les Procédures Pays, les Opportunités, SasPay (Mobile Money) et PayPal (Compte & Carte)."}
            </p>
            <p className="mt-2 text-xs font-semibold text-slate-500">
              {isEn ? "Last updated:" : "Dernière mise à jour :"}{" "}
              {new Date(pricing.updatedAt).toLocaleString(isEn ? "en-US" : "fr-FR")}
              {pricing.updatedBy ? ` (${pricing.updatedBy})` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isEn ? "Restore defaults" : "Réinitialiser par défaut"}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2">
                <span className="text-xs font-bold text-amber-950">
                  {isEn ? "Reset packs & rates?" : "Confirmer la réinitialisation ?"}
                </span>
                <button
                  type="button"
                  disabled={busyKey === "reset"}
                  onClick={handleResetDefaults}
                  className="min-h-[38px] rounded-lg bg-amber-700 px-3 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-60"
                >
                  {isEn ? "Yes, reset" : "Oui, réinitialiser"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700"
                >
                  {isEn ? "Cancel" : "Annuler"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sub-navigation pills */}
        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <button
            type="button"
            data-testid="pricing-tab-access"
            onClick={() => setSubSection("access")}
            className={`flex min-h-[54px] flex-col items-start justify-center rounded-2xl border px-4 py-2.5 text-left transition ${
              subSection === "access"
                ? "border-[#0F2A4A] bg-[#0F2A4A] text-white"
                : "border-slate-200 bg-[#FAF9F6] text-[#0F2A4A] hover:border-slate-300"
            }`}
          >
            <span className="text-xs font-extrabold uppercase opacity-80">
              {isEn ? "Premium Access" : "Accès Premium"}
            </span>
            <span className="text-sm font-bold">
              {freeActionsCount > 0
                ? isEn
                  ? `${paidActionsCount}/${PREMIUM_ACTION_KEYS.length} paid (${freeActionsCount} free)`
                  : `${paidActionsCount}/${PREMIUM_ACTION_KEYS.length} payantes (${freeActionsCount} grat.)`
                : isEn
                  ? `${paidActionsCount}/${PREMIUM_ACTION_KEYS.length} paid actions`
                  : `${paidActionsCount}/${PREMIUM_ACTION_KEYS.length} actions payantes`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubSection("packs")}
            className={`flex min-h-[54px] flex-col items-start justify-center rounded-2xl border px-4 py-2.5 text-left transition ${
              subSection === "packs"
                ? "border-[#0F2A4A] bg-[#0F2A4A] text-white"
                : "border-slate-200 bg-[#FAF9F6] text-[#0F2A4A] hover:border-slate-300"
            }`}
          >
            <span className="text-xs font-extrabold uppercase opacity-80">
              {isEn ? "1. Core Packs" : "1. Packs & Pass"}
            </span>
            <span className="text-sm font-bold">
              {isEn ? "5 global tariffs" : "5 formules globales"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubSection("rates")}
            className={`flex min-h-[54px] flex-col items-start justify-center rounded-2xl border px-4 py-2.5 text-left transition ${
              subSection === "rates"
                ? "border-[#0F2A4A] bg-[#0F2A4A] text-white"
                : "border-slate-200 bg-[#FAF9F6] text-[#0F2A4A] hover:border-slate-300"
            }`}
          >
            <span className="text-xs font-extrabold uppercase opacity-80">
              {isEn ? "2. Currencies" : "2. Taux de change"}
            </span>
            <span className="text-sm font-bold">EUR / XAF / CAD / USD</span>
          </button>

          <button
            type="button"
            onClick={() => setSubSection("programs")}
            className={`flex min-h-[54px] flex-col items-start justify-center rounded-2xl border px-4 py-2.5 text-left transition ${
              subSection === "programs"
                ? "border-[#0F2A4A] bg-[#0F2A4A] text-white"
                : "border-slate-200 bg-[#FAF9F6] text-[#0F2A4A] hover:border-slate-300"
            }`}
          >
            <span className="text-xs font-extrabold uppercase opacity-80">
              {isEn ? "3. Visa Programs" : "3. Programmes Pays"}
            </span>
            <span className="text-sm font-bold">
              {paidProgramsCount}/{programs.length}{" "}
              {isEn ? "paid guides" : "payants"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubSection("opportunities")}
            className={`flex min-h-[54px] flex-col items-start justify-center rounded-2xl border px-4 py-2.5 text-left transition ${
              subSection === "opportunities"
                ? "border-[#0F2A4A] bg-[#0F2A4A] text-white"
                : "border-slate-200 bg-[#FAF9F6] text-[#0F2A4A] hover:border-slate-300"
            }`}
          >
            <span className="text-xs font-extrabold uppercase opacity-80">
              {isEn ? "4. Opportunities" : "4. Opportunités"}
            </span>
            <span className="text-sm font-bold">
              {paidOppsCount}/{opportunities.length}{" "}
              {isEn ? "paid packs" : "payantes"}
            </span>
          </button>
        </div>

        {notice && (
          <div
            role="status"
            className={`mt-4 flex items-center gap-2 rounded-2xl border p-3.5 text-sm font-bold ${
              notice.type === "success"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-300 bg-red-50 text-red-900"
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{notice.text}</span>
          </div>
        )}
      </section>

      {/* Sub-section 0: Premium Action Access Toggle */}
      {subSection === "access" && (
        <AdminPremiumActionsManager
          pricing={pricing}
          onPricingUpdated={(next) => setPricing(normalizePricingConfig(next))}
        />
      )}

      {/* Sub-section 1: Global Packs */}
      {subSection === "packs" && (
        <section className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            {PRODUCT_ORDER.map((key) => {
              const item = pricing.products[key];
              const isReferenceDefault =
                key === "program_pack" || key === "opportunity_pack";
              const showLabels = Boolean(expandedLabels[key]);
              const usdPreview = convertFromEur(
                item.eur,
                "USD",
                pricing.exchangeRates
              );
              const cadPreview = convertFromEur(
                item.eur,
                "CAD",
                pricing.exchangeRates
              );

              return (
                <article
                  key={key}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                        <Tag className="h-3 w-3" aria-hidden="true" />
                        <span>{key}</span>
                      </span>
                      <h3 className="mt-1.5 font-display text-xl font-extrabold text-[#0F2A4A]">
                        {isEn ? item.labelEn : item.labelFr}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {isReferenceDefault
                          ? isEn
                            ? "Default catalog template & credit rule for individual tracks"
                            : "Tarif de référence & règle de crédits CV pour les parcours individuels"
                          : isEn
                            ? "Displayed on Pricing, Resume Studio, and Direct Job Apply"
                            : "Affiché sur la page Tarifs, le Studio CV et la Candidature Directe"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateProductField(key, "enabled", !item.enabled)
                      }
                      className={`min-h-[42px] rounded-xl px-3.5 text-xs font-extrabold transition ${
                        item.enabled
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {item.enabled
                        ? isEn
                          ? "Active (visible)"
                          : "Actif (visible)"
                        : isEn
                          ? "Hidden"
                          : "Désactivé"}
                    </button>
                  </div>

                  {/* Numeric pricing grid */}
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`price-eur-${key}`}
                        className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                      >
                        {isEn ? "Price in Euro (EUR)" : "Prix en Euro (EUR)"}
                      </label>
                      <input
                        id={`price-eur-${key}`}
                        type="number"
                        min={0}
                        step={1}
                        value={item.eur}
                        onChange={(e) =>
                          updateProductField(
                            key,
                            "eur",
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                        className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base font-extrabold text-[#0F2A4A]"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <label
                          htmlFor={`price-xaf-${key}`}
                          className="block text-xs font-bold text-[#0F2A4A]"
                        >
                          {isEn
                            ? "Exact price in XAF (Mobile Money)"
                            : "Prix exact en FCFA (Mobile Money)"}
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            updateProductField(
                              key,
                              "xaf",
                              computeSuggestedXaf(
                                item.eur,
                                pricing.exchangeRates.XAF
                              )
                            )
                          }
                          className="text-[11px] font-bold text-[#0D9488] hover:underline"
                        >
                          {isEn ? "Auto calc" : "Calcul auto"}
                        </button>
                      </div>
                      <input
                        id={`price-xaf-${key}`}
                        type="number"
                        min={0}
                        step={100}
                        value={item.xaf}
                        onChange={(e) =>
                          updateProductField(
                            key,
                            "xaf",
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                        className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base font-extrabold text-[#0F766E]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`credits-${key}`}
                        className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                      >
                        {isEn ? "Included CV credits" : "Crédits CV offerts"}
                      </label>
                      <input
                        id={`credits-${key}`}
                        type="number"
                        min={0}
                        step={1}
                        value={item.creditsGranted}
                        onChange={(e) =>
                          updateProductField(
                            key,
                            "creditsGranted",
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                        className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-bold"
                      />
                    </div>

                    {key === "horizon_pass" && (
                      <div>
                        <label
                          htmlFor={`duration-${key}`}
                          className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                        >
                          {isEn ? "Access duration (months)" : "Durée d'accès (mois)"}
                        </label>
                        <input
                          id={`duration-${key}`}
                          type="number"
                          min={1}
                          max={60}
                          value={item.durationMonths ?? 3}
                          onChange={(e) =>
                            updateProductField(
                              key,
                              "durationMonths",
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          }
                          className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-bold"
                        />
                      </div>
                    )}
                  </div>

                  {/* Live multi-currency clarity preview */}
                  <div className="mt-4 rounded-2xl bg-[#FAF9F6] px-4 py-3 text-xs">
                    <p className="font-bold text-slate-500">
                      {isEn
                        ? "Live customer display across currencies:"
                        : "Aperçu exact affiché aux utilisateurs :"}
                    </p>
                    <p className="mt-1 font-extrabold text-[#0F2A4A]">
                      {formatAmountInCurrency(item.eur, "EUR", locale)} ·{" "}
                      <span className="text-[#0F766E]">
                        {formatAmountInCurrency(item.xaf, "XAF", locale)}
                      </span>{" "}
                      · {formatAmountInCurrency(cadPreview, "CAD", locale)} ·{" "}
                      {formatAmountInCurrency(usdPreview, "USD", locale)}
                    </p>
                  </div>

                  {/* Expandable FR/EN labels */}
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedLabels((prev) => ({
                          ...prev,
                          [key]: !prev[key],
                        }))
                      }
                      className="text-xs font-bold text-[#1D4ED8] hover:underline"
                    >
                      {showLabels
                        ? isEn
                          ? "Hide FR/EN titles & descriptions"
                          : "Masquer les titres et descriptions FR/EN"
                        : isEn
                          ? "Edit FR/EN titles, badges & descriptions"
                          : "Modifier les titres, badges et descriptions FR/EN"}
                    </button>

                    {showLabels && (
                      <div className="mt-3 grid gap-3 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            Nom (FR)
                          </label>
                          <input
                            type="text"
                            value={item.labelFr}
                            onChange={(e) =>
                              updateProductField(key, "labelFr", e.target.value)
                            }
                            className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            Name (EN)
                          </label>
                          <input
                            type="text"
                            value={item.labelEn}
                            onChange={(e) =>
                              updateProductField(key, "labelEn", e.target.value)
                            }
                            className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            Badge (FR)
                          </label>
                          <input
                            type="text"
                            value={item.badgeFr}
                            onChange={(e) =>
                              updateProductField(key, "badgeFr", e.target.value)
                            }
                            className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            Badge (EN)
                          </label>
                          <input
                            type="text"
                            value={item.badgeEn}
                            onChange={(e) =>
                              updateProductField(key, "badgeEn", e.target.value)
                            }
                            className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            Résumé (FR)
                          </label>
                          <input
                            type="text"
                            value={item.summaryFr}
                            onChange={(e) =>
                              updateProductField(key, "summaryFr", e.target.value)
                            }
                            className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            Summary (EN)
                          </label>
                          <input
                            type="text"
                            value={item.summaryEn}
                            onChange={(e) =>
                              updateProductField(key, "summaryEn", e.target.value)
                            }
                            className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={busyKey === "platform"}
              onClick={handleSavePlatformPricing}
              className="inline-flex min-h-[54px] items-center gap-2 rounded-xl bg-[#0D9488] px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#0F766E] disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {busyKey === "platform"
                  ? isEn
                    ? "Saving tariffs..."
                    : "Enregistrement..."
                  : isEn
                    ? "Save all global packs & tariffs"
                    : "Enregistrer tous les packs globaux"}
              </span>
            </button>
          </div>
        </section>
      )}

      {/* Sub-section 2: Exchange rates */}
      {subSection === "rates" && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-5 flex items-center gap-2">
            <Globe2 className="h-5 w-5 text-[#0D9488]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-xl font-extrabold text-[#0F2A4A]">
                {isEn
                  ? "Exchange rates relative to 1 EUR"
                  : "Taux de conversion de référence (base 1 EUR)"}
              </h3>
              <p className="text-xs text-slate-600">
                {isEn
                  ? "Used across the Relocation Cost Calculator and automatic currency switcher (CAD, USD, and XAF fallback)."
                  : "Utilisés dans le Simulateur de coûts, le sélecteur de devise en en-tête et le calcul automatique FCFA / CAD / USD."}
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {(
              [
                {
                  code: "XAF",
                  label: "Franc CFA (XAF / FCFA)",
                  step: "0.001",
                  hint: isEn
                    ? "Official fixed parity: 655.957"
                    : "Parité fixe officielle : 655.957",
                },
                {
                  code: "CAD",
                  label: "Dollar Canadien (CAD)",
                  step: "0.01",
                  hint: isEn ? "Example: 1.48" : "Exemple : 1.48",
                },
                {
                  code: "USD",
                  label: "Dollar Américain (USD)",
                  step: "0.01",
                  hint: isEn ? "Example: 1.09" : "Exemple : 1.09",
                },
              ] as const
            ).map((rateItem) => {
              const rateVal = pricing.exchangeRates[rateItem.code];
              return (
                <div
                  key={rateItem.code}
                  className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4"
                >
                  <label
                    htmlFor={`rate-${rateItem.code}`}
                    className="block text-sm font-extrabold text-[#0F2A4A]"
                  >
                    1 EUR = ? {rateItem.label}
                  </label>
                  <input
                    id={`rate-${rateItem.code}`}
                    type="number"
                    min={0.01}
                    step={rateItem.step}
                    value={rateVal}
                    onChange={(e) =>
                      updateRateField(
                        rateItem.code,
                        Math.max(0.01, Number(e.target.value) || 0.01)
                      )
                    }
                    className="mt-2 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-extrabold text-[#0F766E]"
                  />
                  <p className="mt-2 text-xs text-slate-600">{rateItem.hint}</p>
                  <p className="mt-1 text-xs font-bold text-[#0F2A4A]">
                    25 EUR ={" "}
                    {formatAmountInCurrency(
                      convertFromEur(25, rateItem.code, pricing.exchangeRates),
                      rateItem.code,
                      locale
                    )}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              disabled={busyKey === "platform"}
              onClick={handleSavePlatformPricing}
              className="inline-flex min-h-[54px] items-center gap-2 rounded-xl bg-[#0D9488] px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#0F766E] disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {busyKey === "platform"
                  ? isEn
                    ? "Saving rates..."
                    : "Enregistrement..."
                  : isEn
                    ? "Save exchange rates"
                    : "Enregistrer les taux de change"}
              </span>
            </button>
          </div>
        </section>
      )}

      {/* Sub-section 3: Programs */}
      {subSection === "programs" && (
        <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-extrabold text-[#0F2A4A]">
                {isEn
                  ? `Guided Visa Programs (${programs.length})`
                  : `Tarifs des Procédures Pays (${programs.length} programmes)`}
              </h3>
              <p className="text-xs text-slate-600">
                {isEn
                  ? "Set whether each guided checklist is paid or free, and configure its exact EUR and XAF price."
                  : "Définissez pour chaque procédure si le guide complet est payant ou gratuit, avec son prix exact en EUR et FCFA."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={programSearch}
                onChange={(e) => setProgramSearch(e.target.value)}
                placeholder={
                  isEn
                    ? "Search program or country..."
                    : "Filtrer par nom ou pays..."
                }
                className="min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm"
              />
              <select
                aria-label={isEn ? "Filter by access type" : "Filtrer par accès"}
                value={programFilterMode}
                onChange={(e) =>
                  setProgramFilterMode(e.target.value as "all" | "paid" | "free")
                }
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
              >
                <option value="all">{isEn ? "All" : "Tous"}</option>
                <option value="paid">{isEn ? "Paid only" : "Payants uniquement"}</option>
                <option value="free">{isEn ? "Free only" : "Gratuits uniquement"}</option>
              </select>
            </div>
          </div>

          {/* Bulk action bar */}
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
            <div>
              <p className="text-xs font-extrabold uppercase text-[#0F766E]">
                {isEn ? "Bulk update all programs" : "Action groupée (tous les programmes)"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkProgPaid((v) => !v)}
                  className={`min-h-[42px] rounded-xl px-3 text-xs font-extrabold ${
                    bulkProgPaid
                      ? "bg-[#0F2A4A] text-white"
                      : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  {bulkProgPaid
                    ? isEn
                      ? "Mode: Paid"
                      : "Mode : Payant"
                    : isEn
                      ? "Mode: Free"
                      : "Mode : Gratuit"}
                </button>
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F2A4A]">
                  <span>EUR</span>
                  <input
                    type="number"
                    min={0}
                    value={bulkProgEur}
                    onChange={(e) =>
                      setBulkProgEur(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="min-h-[42px] w-24 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-bold"
                  />
                </label>
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F2A4A]">
                  <span>FCFA</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={bulkProgXaf}
                    onChange={(e) =>
                      setBulkProgXaf(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="min-h-[42px] w-28 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-bold"
                  />
                </label>
              </div>
            </div>
            <button
              type="button"
              disabled={busyKey === "bulk_programs"}
              onClick={handleBulkApplyPrograms}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0F766E] disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isEn
                  ? `Apply to all ${programs.length} programs`
                  : `Appliquer aux ${programs.length} programmes`}
              </span>
            </button>
          </div>

          <div className="space-y-3">
            {filteredPrograms.map((prog) => {
              const busy = busyKey === `prog:${prog.slug}`;
              return (
                <div
                  key={prog.slug}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-800">
                        {prog.countrySlug}
                      </span>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                        {prog.category}
                      </span>
                    </div>
                    <p className="mt-1 font-display text-base font-extrabold text-[#0F2A4A]">
                      {prog.name}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPrograms((prev) =>
                          prev.map((item) =>
                            item.slug === prog.slug
                              ? { ...item, isPaidGuide: !item.isPaidGuide }
                              : item
                          )
                        )
                      }
                      className={`min-h-[44px] rounded-xl px-3.5 text-xs font-extrabold ${
                        prog.isPaidGuide
                          ? "bg-amber-100 text-amber-950"
                          : "bg-emerald-100 text-emerald-900"
                      }`}
                    >
                      {prog.isPaidGuide
                        ? isEn
                          ? "Paid guide"
                          : "Guide payant"
                        : isEn
                          ? "Free access"
                          : "Accès gratuit"}
                    </button>

                    <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F2A4A]">
                      <span>€</span>
                      <input
                        type="number"
                        min={0}
                        aria-label={`${prog.name} EUR`}
                        value={prog.guidePriceEur}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setPrograms((prev) =>
                            prev.map((item) =>
                              item.slug === prog.slug
                                ? { ...item, guidePriceEur: val }
                                : item
                            )
                          );
                        }}
                        className="min-h-[44px] w-20 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-extrabold"
                      />
                    </label>

                    <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F766E]">
                      <span>FCFA</span>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        aria-label={`${prog.name} XAF`}
                        value={prog.guidePriceXaf}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setPrograms((prev) =>
                            prev.map((item) =>
                              item.slug === prog.slug
                                ? { ...item, guidePriceXaf: val }
                                : item
                            )
                          );
                        }}
                        className="min-h-[44px] w-28 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-extrabold"
                      />
                    </label>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSaveProgram(prog)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{busy ? "..." : isEn ? "Save" : "Enregistrer"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sub-section 4: Opportunities */}
      {subSection === "opportunities" && (
        <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          {isPremiumActionFree(pricing, "opportunity_guides") && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <p className="font-semibold">
                {isEn
                  ? "All opportunity packs are currently free globally (this overrides the individual opportunity settings below until switched back to premium in the Premium Access tab)."
                  : "Tous les packs opportunités sont actuellement gratuits globalement (ce réglage prioritaire remplace les paramètres individuels ci-dessous jusqu'au retour en mode premium dans l'onglet Accès Premium)."}
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-extrabold text-[#0F2A4A]">
                {isEn
                  ? `Opportunities (${opportunities.length})`
                  : `Tarifs des Opportunités : Études, Bourses, Visiteur & Affaires (${opportunities.length})`}
              </h3>
              <p className="text-xs text-slate-600">
                {isEn
                  ? "Control the individual auto-tracking & template unlock price for each study, scholarship, visitor, or business track."
                  : "Réglez le tarif de déblocage complet pour chaque parcours Études, Bourses, Visa Visiteur ou Visa d'Affaires."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={oppSearch}
                onChange={(e) => setOppSearch(e.target.value)}
                placeholder={
                  isEn
                    ? "Search opportunity or country..."
                    : "Filtrer par titre ou pays..."
                }
                className="min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-sm"
              />
              <select
                aria-label={isEn ? "Filter by category" : "Filtrer par catégorie"}
                value={oppCatFilter}
                onChange={(e) => setOppCatFilter(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
              >
                <option value="all">{isEn ? "All categories" : "Toutes catégories"}</option>
                <option value="etudes">{isEn ? "Study" : "Études"}</option>
                <option value="bourse">{isEn ? "Scholarships" : "Bourses"}</option>
                <option value="visiteur">{isEn ? "Visitor Visa" : "Visa Visiteur"}</option>
                <option value="affaires">{isEn ? "Business Visa" : "Visa d'Affaires"}</option>
              </select>
            </div>
          </div>

          {/* Bulk action bar */}
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
            <div>
              <p className="text-xs font-extrabold uppercase text-[#0F766E]">
                {isEn
                  ? "Bulk update all opportunities"
                  : "Action groupée (toutes les opportunités)"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkOppPaid((v) => !v)}
                  className={`min-h-[42px] rounded-xl px-3 text-xs font-extrabold ${
                    bulkOppPaid
                      ? "bg-[#0F2A4A] text-white"
                      : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  {bulkOppPaid
                    ? isEn
                      ? "Mode: Paid"
                      : "Mode : Payant"
                    : isEn
                      ? "Mode: Free"
                      : "Mode : Gratuit"}
                </button>
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F2A4A]">
                  <span>EUR</span>
                  <input
                    type="number"
                    min={0}
                    value={bulkOppEur}
                    onChange={(e) =>
                      setBulkOppEur(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="min-h-[42px] w-24 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-bold"
                  />
                </label>
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F2A4A]">
                  <span>FCFA</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={bulkOppXaf}
                    onChange={(e) =>
                      setBulkOppXaf(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="min-h-[42px] w-28 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-bold"
                  />
                </label>
              </div>
            </div>
            <button
              type="button"
              disabled={busyKey === "bulk_opportunities"}
              onClick={handleBulkApplyOpportunities}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0F766E] disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isEn
                  ? `Apply to all ${opportunities.length} opportunities`
                  : `Appliquer aux ${opportunities.length} opportunités`}
              </span>
            </button>
          </div>

          <div className="space-y-3">
            {filteredOpportunities.map((opp) => {
              const busy = busyKey === `opp:${opp.slug}`;
              return (
                <div
                  key={opp.slug}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-800">
                        {opp.countrySlug}
                      </span>
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#0F766E]">
                        {opp.category}
                      </span>
                    </div>
                    <p className="mt-1 font-display text-base font-extrabold text-[#0F2A4A]">
                      {opp.title}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setOpportunities((prev) =>
                          prev.map((item) =>
                            item.slug === opp.slug
                              ? { ...item, isPaidGuide: !item.isPaidGuide }
                              : item
                          )
                        )
                      }
                      className={`min-h-[44px] rounded-xl px-3.5 text-xs font-extrabold ${
                        opp.isPaidGuide
                          ? "bg-amber-100 text-amber-950"
                          : "bg-emerald-100 text-emerald-900"
                      }`}
                    >
                      {opp.isPaidGuide
                        ? isEn
                          ? "Paid pack"
                          : "Pack payant"
                        : isEn
                          ? "Free access"
                          : "Accès gratuit"}
                    </button>

                    <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F2A4A]">
                      <span>€</span>
                      <input
                        type="number"
                        min={0}
                        aria-label={`${opp.title} EUR`}
                        value={opp.guidePriceEur}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setOpportunities((prev) =>
                            prev.map((item) =>
                              item.slug === opp.slug
                                ? { ...item, guidePriceEur: val }
                                : item
                            )
                          );
                        }}
                        className="min-h-[44px] w-20 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-extrabold"
                      />
                    </label>

                    <label className="flex items-center gap-1.5 text-xs font-bold text-[#0F766E]">
                      <span>FCFA</span>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        aria-label={`${opp.title} XAF`}
                        value={opp.guidePriceXaf}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setOpportunities((prev) =>
                            prev.map((item) =>
                              item.slug === opp.slug
                                ? { ...item, guidePriceXaf: val }
                                : item
                            )
                          );
                        }}
                        className="min-h-[44px] w-28 rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-extrabold"
                      />
                    </label>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSaveOpportunity(opp)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{busy ? "..." : isEn ? "Save" : "Enregistrer"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
