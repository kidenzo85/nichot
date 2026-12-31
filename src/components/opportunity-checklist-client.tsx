"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Copy, Lock, Unlock } from "lucide-react";
import { verifyCheckoutWithRetry } from "@/lib/checkout-client";
import { PaymentMethodModal, type UnifiedPaymentMethod } from "./payment-method-modal";
import { DEFAULT_PLATFORM_PRICING, DEFAULT_PRODUCT_TARIFFS, normalizePricingConfig } from "@/lib/pricing-defaults";
import { isPremiumActionFree } from "@/lib/premium-actions";
import { useCurrency } from "./currency-provider";
import { useLocale } from "./locale-provider";
import type { PlatformPricingConfig, ProgramStep } from "@/types/domain";

interface OpportunityChecklistClientProps {
  opportunitySlug: string;
  opportunityTitle?: string;
  steps: ProgramStep[];
  priceEur?: number;
  priceXaf?: number;
  creditsGranted?: number;
  initialUnlocked?: boolean;
  initialCompletedSteps?: number[];
  isLoggedIn?: boolean;
  defaultEmail?: string;
  pricing?: PlatformPricingConfig;
}

export function OpportunityChecklistClient({
  opportunitySlug,
  opportunityTitle = "",
  steps,
  priceEur = DEFAULT_PRODUCT_TARIFFS.opportunity_pack.eur,
  priceXaf = DEFAULT_PRODUCT_TARIFFS.opportunity_pack.xaf,
  creditsGranted = DEFAULT_PRODUCT_TARIFFS.opportunity_pack.creditsGranted,
  initialUnlocked = false,
  initialCompletedSteps = [],
  isLoggedIn = false,
  defaultEmail = "",
  pricing = DEFAULT_PLATFORM_PRICING,
}: OpportunityChecklistClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const { currency, formatTariff } = useCurrency();
  const safePricing = useMemo(() => normalizePricingConfig(pricing), [pricing]);
  const opportunityGuidesFree = isPremiumActionFree(safePricing, "opportunity_guides");
  const priceLabel = formatTariff(priceEur, priceXaf);
  const monthlyLabel = formatTariff(
    safePricing.products.monthly_pass.eur,
    safePricing.products.monthly_pass.xaf
  );
  const horizonLabel = formatTariff(
    safePricing.products.horizon_pass.eur,
    safePricing.products.horizon_pass.xaf
  );

  const effectiveInitialUnlocked = initialUnlocked || opportunityGuidesFree;
  const [unlocked, setUnlocked] = useState(effectiveInitialUnlocked);
  const [completedSteps, setCompletedSteps] = useState<number[]>(
    effectiveInitialUnlocked ? initialCompletedSteps : []
  );
  const [savingStep, setSavingStep] = useState(false);
  const [copiedStep, setCopiedStep] = useState<number | null>(null);

  const [checkoutPlan, setCheckoutPlan] = useState<
    "opportunity_pack" | "monthly_pass" | "horizon_pass"
  >("opportunity_pack");
  const [checkoutEmail, setCheckoutEmail] = useState(defaultEmail);
  const [paymentMethod, setPaymentMethod] = useState<UnifiedPaymentMethod>("mobile_money");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState<string | null>(null);

  const OPP_PENDING_REF_KEY = `nichot-opp-pending-ref-v1-${opportunitySlug}`;

  const verifyOpportunityPayment = (refCode: string, isStillActive: () => boolean) => {
    setShowPaymentModal(false);
    setCheckoutMessage(
      isEn
        ? `Verifying your payment (${refCode})...`
        : `Vérification de ton paiement (${refCode})...`
    );
    void verifyCheckoutWithRetry(refCode).then((result) => {
      if (!isStillActive()) return;
      if (!result) {
        setCheckoutMessage(
          isEn
            ? `Unable to verify payment (${refCode}) right now.`
            : `Impossible de vérifier le paiement (${refCode}) pour le moment.`
        );
        return;
      }
      if (result.status === "paid" && result.unlocked && result.browserUnlocked !== false) {
        try {
          window.sessionStorage.removeItem(OPP_PENDING_REF_KEY);
        } catch {
          // Ignore storage error
        }
        setUnlocked(true);
        setCheckoutMessage(
          isEn
            ? `Payment confirmed (${result.referenceCode})! Auto-tracking, steps, and templates are now unlocked.`
            : `Paiement confirmé (${result.referenceCode}) ! L'auto-suivi complet et les modèles sont débloqués.`
        );
      } else if (result.status === "pending") {
        setCheckoutMessage(
          isEn
            ? `Payment (${result.referenceCode}) is still pending operator confirmation.`
            : `Le paiement (${result.referenceCode}) attend encore la confirmation de l'opérateur.`
        );
      } else {
        try {
          window.sessionStorage.removeItem(OPP_PENDING_REF_KEY);
        } catch {
          // Ignore storage error
        }
        setCheckoutMessage(
          isEn
            ? `Payment (${result.referenceCode}) was not completed. Please try again.`
            : `Le paiement (${result.referenceCode}) n'a pas abouti. Tu peux réessayer.`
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
        window.sessionStorage.removeItem(OPP_PENDING_REF_KEY);
      } catch {
        // Ignore storage error
      }
      const timer = window.setTimeout(() => {
        if (!active) return;
        verifyOpportunityPayment(paymentRef, () => active);
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }

    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setCheckoutLoading(false);
      setShowPaymentModal(false);
      try {
        const storedRef = window.sessionStorage.getItem(OPP_PENDING_REF_KEY);
        if (storedRef) {
          verifyOpportunityPayment(storedRef, () => active);
        }
      } catch {
        // Ignore storage error
      }
    };
    window.addEventListener("pageshow", handlePageShow);

    try {
      const storedRef = window.sessionStorage.getItem(OPP_PENDING_REF_KEY);
      if (storedRef) {
        const timer = window.setTimeout(() => {
          if (!active) return;
          verifyOpportunityPayment(storedRef, () => active);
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

  const toggleStep = async (stepNumber: number) => {
    if (!unlocked) return;
    const next = completedSteps.includes(stepNumber)
      ? completedSteps.filter((n) => n !== stepNumber)
      : [...completedSteps, stepNumber].sort((a, b) => a - b);
    setCompletedSteps(next);

    setSavingStep(true);
    try {
      const res = await fetch("/api/v1/opportunities/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunitySlug,
          completedSteps: next,
        }),
      });
      if (!res.ok && (res.status === 402 || res.status === 403)) {
        setUnlocked(false);
        return;
      }
      if (!isLoggedIn && typeof window !== "undefined") {
        window.localStorage.setItem(
          `nichot-opp-steps-${opportunitySlug}`,
          JSON.stringify(next)
        );
      }
    } catch {
      // Ignore network errors during background progress sync
    } finally {
      setSavingStep(false);
    }
  };

  const handleCopy = async (stepNumber: number, content: string) => {
    if (!unlocked) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedStep(stepNumber);
      setTimeout(() => setCopiedStep(null), 2500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const executeUnlockCheckout = async (
    chosenMethod: UnifiedPaymentMethod,
    confirmedEmail: string
  ) => {
    setCheckoutLoading(true);
    setCheckoutMessage(null);
    try {
      const returnPath = isEn
        ? `/en/opportunities/${opportunitySlug}`
        : `/opportunites/${opportunitySlug}`;
      const res = await fetch("/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: checkoutPlan,
          productRef: checkoutPlan === "opportunity_pack" ? opportunitySlug : checkoutPlan,
          email: confirmedEmail,
          currency,
          paymentMethod: chosenMethod,
          returnPath,
          locale,
        }),
      });
      const data = await res.json();
      if (data.success && data.data?.checkoutUrl) {
        const refCode = data.data?.order?.referenceCode as string | undefined;
        if (typeof window !== "undefined" && refCode) {
          try {
            window.sessionStorage.setItem(OPP_PENDING_REF_KEY, refCode);
          } catch {
            // Ignore storage error
          }
        }
        setShowPaymentModal(false);
        window.location.assign(data.data.checkoutUrl);
        return;
      }
      if (data.success) {
        setShowPaymentModal(false);
        setUnlocked(true);
        setCheckoutMessage(
          isEn
            ? `Payment confirmed (${data.data.order.referenceCode})! Auto-tracking and templates are now unlocked.`
            : `Paiement confirmé (${data.data.order.referenceCode}) ! L'auto-suivi complet et les modèles sont débloqués.`
        );
      } else {
        setCheckoutMessage(
          data.error?.message ||
            (isEn ? "Checkout failed." : "Erreur lors du paiement.")
        );
      }
    } catch {
      setCheckoutMessage(
        isEn ? "Connection error. Please try again." : "Erreur de connexion. Réessaie."
      );
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleUnlockCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutMessage(null);
    if (
      checkoutPlan === "opportunity_pack" &&
      priceEur === 0 &&
      priceXaf === 0 &&
      checkoutEmail.trim()
    ) {
      await executeUnlockCheckout("mobile_money", checkoutEmail.trim());
      return;
    }
    setShowPaymentModal(true);
  };

  const progressPercent = Math.round(
    (completedSteps.length / Math.max(1, steps.length)) * 100
  );

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {unlocked ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                {isEn ? "Full auto-tracking unlocked" : "Auto-suivi complet débloqué"}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                {isEn
                  ? `Step 1 free · Full auto-tracking pack: ${priceLabel}`
                  : `Étape 1 gratuite · Pack auto-suivi complet : ${priceLabel}`}
              </span>
            )}
            {savingStep && (
              <span className="text-xs font-semibold text-slate-500">
                {isEn ? "Saving..." : "Enregistrement..."}
              </span>
            )}
          </div>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
            {isEn
              ? `Prepare & track your file step by step (${steps.length} steps)`
              : `Suivre ton dossier étape par étape (${steps.length} étapes)`}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {unlocked
              ? isEn
                ? "Check off each step as you complete it and copy official letter templates."
                : "Coche chaque étape terminée et copie tes modèles de lettres officielles."
              : isEn
                ? "Step 1 is open to preview. Unlock the pack to enable progress tracking, full instructions, and letter templates."
                : "L'étape 1 est en aperçu gratuit. Débloque le pack pour activer l'auto-suivi interactif, toutes les étapes et les modèles de lettres."}
          </p>
        </div>

        {unlocked && (
          <div className="w-full sm:w-56">
            <div className="mb-1 flex justify-between text-xs font-bold text-[#0F2A4A]">
              <span>{isEn ? "Progress" : "Avancement"}</span>
              <span>{progressPercent} %</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#0D9488] transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {checkoutMessage && (
        <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
          {checkoutMessage}
        </div>
      )}

      <div className="space-y-4">
        {steps.map((step, index) => {
          const isFreePreview = index === 0;
          const visible = unlocked || isFreePreview;
          const isDone = completedSteps.includes(step.stepNumber);

          return (
            <div
              key={step.stepNumber}
              className={`rounded-2xl border p-5 transition ${
                isDone
                  ? "border-emerald-300 bg-emerald-50/40"
                  : "border-slate-200 bg-[#FAF9F6]"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F2A4A] text-sm font-extrabold text-white">
                    {step.stepNumber}
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                      {step.title}
                    </h3>
                    <p className="text-xs font-semibold text-slate-500">
                      {isEn
                        ? `Estimated duration: ~${step.estimatedDays} day(s)`
                        : `Délai conseillé : ~${step.estimatedDays} jour(s)`}
                      {isFreePreview && !unlocked
                        ? isEn
                          ? " · Free preview"
                          : " · Aperçu gratuit"
                        : ""}
                    </p>
                  </div>
                </div>

                {unlocked && (
                  <button
                    type="button"
                    onClick={() => toggleStep(step.stepNumber)}
                    className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                      isDone
                        ? "bg-emerald-600 text-white"
                        : "border border-slate-300 bg-white text-[#0F2A4A] hover:bg-slate-50"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isDone
                        ? isEn
                          ? "Completed"
                          : "Étape faite"
                        : isEn
                          ? "Mark as done"
                          : "C'est fait"}
                    </span>
                  </button>
                )}
              </div>

              {visible ? (
                <div className="mt-4 space-y-3 pl-0 sm:pl-12">
                  <p className="text-sm leading-relaxed text-slate-700">{step.description}</p>
                  <p className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-900">
                    {isEn ? "Practical tip: " : "Conseil pratique : "}
                    {step.tip}
                  </p>

                  {step.templateContent && (
                    unlocked ? (
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase text-[#0F2A4A]">
                            {step.templateTitle ||
                              (isEn ? "Official template" : "Modèle prêt à copier")}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopy(step.stepNumber, step.templateContent!)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-[#0F2A4A] hover:bg-slate-200"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {copiedStep === step.stepNumber
                                ? isEn
                                  ? "Copied!"
                                  : "Copié !"
                                : isEn
                                  ? "Copy template"
                                  : "Copier le modèle"}
                            </span>
                          </button>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
                          {step.templateContent}
                        </pre>
                      </div>
                    ) : (
                      <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950">
                        <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {isEn
                            ? "Official letter template included in the full auto-tracking pack below."
                            : "Modèle de lettre prêt à copier inclus dans le pack auto-suivi ci-dessous."}
                        </span>
                      </p>
                    )
                  )}
                </div>
              ) : (
                <p className="mt-3 pl-0 text-sm font-medium text-slate-500 sm:pl-12">
                  {isEn
                    ? "Locked step: unlock the full guide to activate auto-tracking, detailed instructions, and official templates."
                    : "Étape verrouillée : débloque le parcours complet pour activer l'auto-suivi, les instructions exactes et les modèles de lettres."}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {!unlocked && (
        <div className="mt-8 rounded-2xl border-2 border-[#0F2A4A] bg-gradient-to-br from-[#0F2A4A] to-[#1E3A5F] p-6 text-white sm:p-8">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-7">
              <span className="inline-block rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-900">
                {isEn ? "Complete Auto-Tracking & Templates" : "Auto-Suivi & Modèles Complets"}
              </span>
              <h3 className="font-display text-2xl font-extrabold text-white">
                {isEn
                  ? `Unlock full tracking${opportunityTitle ? `: ${opportunityTitle}` : ""} - ${priceLabel}`
                  : `Débloque le suivi complet${opportunityTitle ? ` : ${opportunityTitle}` : ""} - ${priceLabel}`}
              </h3>
              <p className="text-sm text-slate-200">
                {isEn
                  ? `Instant access: interactive progress checkboxes, every step unlocked, official letter templates, plus ${creditsGranted} tailored ATS resume credits included.`
                  : `Inclus immédiatement : cases d'auto-suivi sauvegardées, toutes les étapes détaillées, modèles de lettres prêts à copier + ${creditsGranted} crédits CV offerts.`}
              </p>
            </div>

            <form onSubmit={handleUnlockCheckout} className="space-y-3 lg:col-span-5">
              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutPlan("opportunity_pack")}
                  className={`min-h-[48px] rounded-xl p-2.5 text-left text-xs font-bold ${
                    checkoutPlan === "opportunity_pack"
                      ? "bg-amber-400 text-slate-900"
                      : "bg-white/15 text-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span>{isEn ? "This track only (one-time)" : "Ce parcours seul (à l'acte)"}</span>
                    <span className="font-extrabold">{priceLabel}</span>
                  </div>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutPlan("monthly_pass")}
                    className={`min-h-[48px] rounded-xl p-2.5 text-left text-xs font-bold ${
                      checkoutPlan === "monthly_pass"
                        ? "bg-amber-400 text-slate-900"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    <span className="block">{isEn ? "Monthly All-Access" : "Abo. Mensuel"}</span>
                    <span className="block font-extrabold">{monthlyLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutPlan("horizon_pass")}
                    className={`min-h-[48px] rounded-xl p-2.5 text-left text-xs font-bold ${
                      checkoutPlan === "horizon_pass"
                        ? "bg-amber-400 text-slate-900"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    <span className="block">{isEn ? "Horizon 3-Mo Pass" : "Pass Horizon 3 mois"}</span>
                    <span className="block font-extrabold">{horizonLabel}</span>
                  </button>
                </div>
              </div>
              <input
                type="email"
                value={checkoutEmail}
                onChange={(e) => setCheckoutEmail(e.target.value)}
                placeholder={
                  isEn ? "Your email to receive access" : "Ton adresse e-mail pour recevoir l'accès"
                }
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900"
              />
              {(() => {
                const activePrice =
                  checkoutPlan === "opportunity_pack"
                    ? priceLabel
                    : checkoutPlan === "monthly_pass"
                      ? monthlyLabel
                      : horizonLabel;
                return (
                  <button
                    type="submit"
                    disabled={checkoutLoading}
                    className="min-h-[54px] w-full rounded-xl bg-[#0D9488] px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-[#0F766E] disabled:opacity-60"
                  >
                    {checkoutLoading
                      ? isEn
                        ? "Processing..."
                        : "Validation en cours..."
                      : isEn
                        ? `Unlock auto-tracking (${activePrice}) →`
                        : `Débloquer l'auto-suivi (${activePrice}) →`}
                  </button>
                );
              })()}
            </form>
          </div>
        </div>
      )}

      {(() => {
        const activeEur =
          checkoutPlan === "opportunity_pack"
            ? priceEur
            : checkoutPlan === "monthly_pass"
              ? safePricing.products.monthly_pass.eur
              : safePricing.products.horizon_pass.eur;
        const activeXaf =
          checkoutPlan === "opportunity_pack"
            ? priceXaf
            : checkoutPlan === "monthly_pass"
              ? safePricing.products.monthly_pass.xaf
              : safePricing.products.horizon_pass.xaf;
        const planTitle =
          checkoutPlan === "opportunity_pack"
            ? opportunityTitle || (isEn ? "Opportunity Track" : "Suivi Opportunité")
            : checkoutPlan === "monthly_pass"
              ? isEn
                ? safePricing.products.monthly_pass.labelEn
                : safePricing.products.monthly_pass.labelFr
              : isEn
                ? safePricing.products.horizon_pass.labelEn
                : safePricing.products.horizon_pass.labelFr;
        return (
          <PaymentMethodModal
            isOpen={showPaymentModal}
            onClose={() => setShowPaymentModal(false)}
            planTitle={planTitle}
            priceEur={activeEur}
            priceXaf={activeXaf}
            email={checkoutEmail}
            onEmailChange={setCheckoutEmail}
            selectedMethod={paymentMethod}
            onSelectMethod={setPaymentMethod}
            onConfirmPayment={executeUnlockCheckout}
            loading={checkoutLoading}
            error={checkoutMessage}
          />
        );
      })()}
    </section>
  );
}
