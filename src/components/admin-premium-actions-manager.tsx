"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import {
  PREMIUM_ACTION_KEYS,
  PREMIUM_ACTION_META,
  getFreePremiumActions,
} from "@/lib/premium-actions";
import { useLocale } from "./locale-provider";
import type { PlatformPricingConfig, PremiumActionKey } from "@/types/domain";

interface AdminPremiumActionsManagerProps {
  pricing: PlatformPricingConfig;
  onPricingUpdated: (pricing: PlatformPricingConfig) => void;
}

export function AdminPremiumActionsManager({
  pricing,
  onPricingUpdated,
}: AdminPremiumActionsManagerProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<PremiumActionKey | null>(null);
  const [pendingBulkMode, setPendingBulkMode] = useState<"paid" | "free" | null>(null);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const freeActions = getFreePremiumActions(pricing);
  const paidCount = PREMIUM_ACTION_KEYS.length - freeActions.length;
  const allFree = freeActions.length === PREMIUM_ACTION_KEYS.length;
  const allPaid = freeActions.length === 0;
  const hasEnabledPasses =
    pricing.products.monthly_pass.enabled || pricing.products.horizon_pass.enabled;

  const submitUpdate = async (
    busyId: string,
    actionsPatch: Partial<Record<PremiumActionKey, boolean>>,
    successFallback: string
  ) => {
    setBusyKey(busyId);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_premium_actions",
          actions: actionsPatch,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.data?.pricing) {
        setNotice({
          type: "error",
          text:
            json?.error?.message ||
            (isEn
              ? "Unable to update premium action access."
              : "Impossible de mettre à jour l'accès aux actions premium."),
        });
        return;
      }
      onPricingUpdated(json.data.pricing as PlatformPricingConfig);
      setConfirmKey(null);
      setPendingBulkMode(null);
      setNotice({
        type: "success",
        text: json.message || successFallback,
      });
    } catch {
      setNotice({
        type: "error",
        text: isEn
          ? "Network error while saving premium action access."
          : "Erreur réseau lors de la sauvegarde des accès premium.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleConfirmSingle = async (key: PremiumActionKey) => {
    const currentIsPremium = pricing.premiumActions[key].isPremium;
    const nextIsPremium = !currentIsPremium;
    const meta = PREMIUM_ACTION_META[key];
    const label = isEn ? meta.labelEn : meta.labelFr;
    await submitUpdate(
      key,
      { [key]: nextIsPremium },
      isEn
        ? `${label} is now ${nextIsPremium ? "premium (paid)" : "free"}.`
        : `${label} est désormais ${nextIsPremium ? "premium (payant)" : "gratuit"}.`
    );
  };

  const handleConfirmBulk = async (target: "paid" | "free") => {
    const nextIsPremium = target === "paid";
    const patch: Record<PremiumActionKey, boolean> = {
      cv_export: nextIsPremium,
      job_apply: nextIsPremium,
      simulator_breakdown: nextIsPremium,
      program_guides: nextIsPremium,
      opportunity_guides: nextIsPremium,
    };
    await submitUpdate(
      `bulk-${target}`,
      patch,
      isEn
        ? nextIsPremium
          ? "All 5 actions are now set to premium (paid)."
          : "All 5 actions are now free across the platform."
        : nextIsPremium
          ? "Les 5 actions sont désormais en mode premium (payant)."
          : "Les 5 actions sont désormais gratuites sur toute la plateforme."
    );
  };

  return (
    <section className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#0F766E]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>
              {isEn
                ? "Instant Free / Premium Switch"
                : "Activation / Désactivation Premium"}
            </span>
          </div>
          <h3 className="mt-1 font-display text-xl font-extrabold text-[#0F2A4A]">
            {isEn
              ? "Toggle each platform action between paid and free"
              : "Rendre chaque action premium gratuite ou payante instantanément"}
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            {isEn
              ? "Switching an action to free removes its paywall immediately across API routes and UI, stops credit consumption, and blocks redundant single-action checkout with HTTP 409. Existing paid or free-exported CVs remain downloadable when switching back to premium."
              : "Passer une action en gratuit retire immédiatement le mur de paiement côté API et interface, ne consomme aucun crédit et bloque la vente unitaire redondante (HTTP 409). Les CV déjà exportés restent téléchargeables après réactivation du mode premium."}
          </p>
          <p className="mt-2 text-xs font-bold text-[#0F2A4A]">
            {isEn
              ? `${paidCount}/${PREMIUM_ACTION_KEYS.length} paid, ${freeActions.length} free`
              : `${paidCount}/${PREMIUM_ACTION_KEYS.length} payantes, ${freeActions.length} gratuite(s)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="premium-actions-bulk-paid"
            disabled={allPaid || busyKey !== null}
            onClick={() => {
              setConfirmKey(null);
              setPendingBulkMode("paid");
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F2A4A] bg-white px-4 py-2 text-xs font-extrabold text-[#0F2A4A] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isEn ? "Set all to premium" : "Tout passer en premium"}
            </span>
          </button>

          <button
            type="button"
            data-testid="premium-actions-bulk-free"
            disabled={allFree || busyKey !== null}
            onClick={() => {
              setConfirmKey(null);
              setPendingBulkMode("free");
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isEn ? "Make all free" : "Tout rendre gratuit"}</span>
          </button>
        </div>
      </div>

      {pendingBulkMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-950">
            {pendingBulkMode === "free"
              ? isEn
                ? "Confirm making all 5 premium actions free for every visitor?"
                : "Confirmer le passage des 5 actions premium en accès gratuit pour tous les visiteurs ?"
              : isEn
                ? "Confirm restoring premium (paid) gating on all 5 actions?"
                : "Confirmer la réactivation du mode premium (payant) sur les 5 actions ?"}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="premium-actions-bulk-confirm"
              disabled={busyKey !== null}
              onClick={() => handleConfirmBulk(pendingBulkMode)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-700 px-4 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-60"
            >
              {busyKey === `bulk-${pendingBulkMode}` && (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{isEn ? "Confirm" : "Confirmer"}</span>
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => setPendingBulkMode(null)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {isEn ? "Cancel" : "Annuler"}
            </button>
          </div>
        </div>
      )}

      {allFree && hasEnabledPasses && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <p className="font-semibold">
            {isEn
              ? "All 5 individual actions are currently free, while Monthly or Horizon All-Access passes remain enabled in the Packs & Passes tab. Consider disabling those passes temporarily if you do not want visitors buying them during a free period."
              : "Les 5 actions individuelles sont actuellement gratuites, mais l'Abonnement Mensuel ou le Pass Horizon reste actif dans l'onglet Packs & Pass. Pensez à désactiver temporairement ces pass si vous ne souhaitez pas les vendre pendant la période gratuite."}
          </p>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-2xl border p-3.5 text-sm font-bold ${
            notice.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {PREMIUM_ACTION_KEYS.map((key) => {
          const meta = PREMIUM_ACTION_META[key];
          const setting = pricing.premiumActions[key];
          const isPremium = setting.isPremium;
          const isConfirming = confirmKey === key;
          const isBusy = busyKey === key;
          const affectedLabels = meta.productKeys.map((pk) => {
            const prod = pricing.products[pk];
            return isEn ? prod.labelEn : prod.labelFr;
          });

          return (
            <article
              key={key}
              data-testid={`premium-action-card-${key}`}
              className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 transition ${
                isPremium
                  ? "border-slate-200 bg-[#FAF9F6]"
                  : "border-emerald-300 bg-emerald-50/60"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="font-display text-lg font-extrabold text-[#0F2A4A]">
                    {isEn ? meta.labelEn : meta.labelFr}
                  </h4>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                      isPremium
                        ? "border border-[#0F2A4A]/20 bg-white text-[#0F2A4A]"
                        : "border border-emerald-300 bg-emerald-100 text-emerald-900"
                    }`}
                  >
                    {isPremium ? (
                      <>
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {isEn ? "Premium (paid)" : "Premium (payant)"}
                        </span>
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isEn ? "Free" : "Gratuit"}</span>
                      </>
                    )}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-700">
                  {isEn ? meta.descriptionEn : meta.descriptionFr}
                </p>

                <p className="text-xs text-slate-600">
                  <strong className="font-bold text-[#0F2A4A]">
                    {isEn ? "Linked products:" : "Produits concernés :"}
                  </strong>{" "}
                  {affectedLabels.join(", ")}
                  {key === "cv_export" || key === "job_apply"
                    ? isEn
                      ? " (Resume Pro Pass is blocked only when both Export and Direct Apply are free)"
                      : " (le Pass CV Pro est bloqué uniquement si l'export CV et la candidature directe sont tous deux gratuits)"
                    : ""}
                </p>

                <p className="text-[11px] font-semibold text-slate-500">
                  {setting.updatedAt || setting.updatedBy
                    ? `${isEn ? "Last change:" : "Dernière modification :"} ${
                        setting.updatedAt
                          ? new Date(setting.updatedAt).toLocaleString(
                              isEn ? "en-US" : "fr-FR"
                            )
                          : ""
                      }${setting.updatedBy ? ` (${setting.updatedBy})` : ""}`
                    : isEn
                      ? "Default configuration (premium)"
                      : "Configuration par défaut (premium)"}
                </p>
              </div>

              <div className="border-t border-slate-200/80 pt-3">
                {!isConfirming ? (
                  <button
                    type="button"
                    data-testid={`premium-action-toggle-${key}`}
                    disabled={busyKey !== null}
                    onClick={() => {
                      setPendingBulkMode(null);
                      setConfirmKey(key);
                    }}
                    className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold transition disabled:opacity-50 ${
                      isPremium
                        ? "bg-emerald-700 text-white hover:bg-emerald-800"
                        : "bg-[#0F2A4A] text-white hover:bg-[#1E3A5F]"
                    }`}
                  >
                    {isPremium ? (
                      <>
                        <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {isEn ? "Switch to free" : "Rendre gratuit"}
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {isEn ? "Restore premium" : "Repasser en premium"}
                        </span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5">
                    <span className="text-xs font-bold text-amber-950">
                      {isPremium
                        ? isEn
                          ? "Make this action free?"
                          : "Passer en gratuit ?"
                        : isEn
                          ? "Make this action paid?"
                          : "Repasser en payant ?"}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid={`premium-action-confirm-${key}`}
                        disabled={isBusy}
                        onClick={() => handleConfirmSingle(key)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-700 px-3 text-xs font-extrabold text-white hover:bg-amber-800 disabled:opacity-60"
                      >
                        {isBusy && (
                          <RefreshCw
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        )}
                        <span>{isEn ? "Confirm" : "Confirmer"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmKey(null)}
                        className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700"
                      >
                        {isEn ? "Cancel" : "Annuler"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
