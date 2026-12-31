"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useCurrency } from "./currency-provider";
import { useLocale } from "./locale-provider";
import { verifyCheckoutWithRetry } from "@/lib/checkout-client";
import { PaymentMethodModal, type UnifiedPaymentMethod } from "./payment-method-modal";
import { localizedHref } from "@/lib/i18n/routes";
import { DEFAULT_PLATFORM_PRICING, normalizePricingConfig } from "@/lib/pricing-defaults";
import { isProductRedundantForFreeActions } from "@/lib/premium-actions";
import type { PlatformPricingConfig } from "@/types/domain";

type CheckoutPlanId =
  | "cv_single"
  | "job_apply_single"
  | "simulator_single"
  | "cv_pro"
  | "monthly_pass"
  | "horizon_pass"
  | "expert_review";

interface DisplayPlan {
  id: CheckoutPlanId;
  group: "single" | "pack";
  name: string;
  badge: string;
  priceEur: number;
  priceXaf: number;
  highlighted?: boolean;
  summary: string;
  features: string[];
}

function buildPlansForLocale(
  rawPricing: PlatformPricingConfig,
  isEn: boolean
): DisplayPlan[] {
  const pricing = normalizePricingConfig(rawPricing);
  const cvSingle = pricing.products.cv_single;
  const jobSingle = pricing.products.job_apply_single;
  const simSingle = pricing.products.simulator_single;
  const cv = pricing.products.cv_pro;
  const monthly = pricing.products.monthly_pass;
  const horizon = pricing.products.horizon_pass;
  const expert = pricing.products.expert_review;

  const durationFr =
    horizon.durationMonths && horizon.durationMonths > 0
      ? ` (${horizon.durationMonths} mois)`
      : "";
  const durationEn =
    horizon.durationMonths && horizon.durationMonths > 0
      ? ` (${horizon.durationMonths} months)`
      : "";

  const all: Array<DisplayPlan & { enabled: boolean }> = [
    {
      id: "cv_single",
      group: "single",
      enabled: cvSingle.enabled,
      name: isEn ? cvSingle.labelEn : cvSingle.labelFr,
      badge: isEn ? cvSingle.badgeEn : cvSingle.badgeFr,
      priceEur: cvSingle.eur,
      priceXaf: cvSingle.xaf,
      summary: isEn ? cvSingle.summaryEn : cvSingle.summaryFr,
      features: isEn
        ? [
            "1 watermark-free ATS PDF resume",
            "Matching tailored cover letter",
            "No pack or recurring subscription required",
          ]
        : [
            "1 CV PDF haute qualité sans filigrane",
            "Lettre de motivation correspondante incluse",
            "Paiement unique sans pack ni abonnement",
          ],
    },
    {
      id: "job_apply_single",
      group: "single",
      enabled: jobSingle.enabled,
      name: isEn ? jobSingle.labelEn : jobSingle.labelFr,
      badge: isEn ? jobSingle.badgeEn : jobSingle.badgeFr,
      priceEur: jobSingle.eur,
      priceXaf: jobSingle.xaf,
      summary: isEn ? jobSingle.summaryEn : jobSingle.summaryFr,
      features: isEn
        ? [
            "Direct automated application email with CV",
            "Status tracked in your account dashboard",
            "One-time fee for a single targeted opening",
          ]
        : [
            "Envoi direct automatisé au recruteur avec CV joint",
            "Suivi du statut dans Mon Espace",
            "Paiement à l'acte sans abonnement",
          ],
    },
    {
      id: "simulator_single",
      group: "single",
      enabled: simSingle.enabled,
      name: isEn ? simSingle.labelEn : simSingle.labelFr,
      badge: isEn ? simSingle.badgeEn : simSingle.badgeFr,
      priceEur: simSingle.eur,
      priceXaf: simSingle.xaf,
      summary: isEn ? simSingle.summaryEn : simSingle.summaryFr,
      features: isEn
        ? [
            "Line-by-line official fee breakdown",
            "Airfare & proof-of-funds calculation",
            "One-time unlock for 1 immigration pathway",
          ]
        : [
            "Ventilation poste par poste des frais officiels",
            "Calcul billets d'avion et preuve de fonds",
            "Déblocage ponctuel pour 1 simulation",
          ],
    },
    {
      id: "cv_pro",
      group: "pack",
      enabled: cv.enabled,
      name: isEn ? cv.labelEn : cv.labelFr,
      badge: isEn ? cv.badgeEn : cv.badgeFr,
      priceEur: cv.eur,
      priceXaf: cv.xaf,
      summary: isEn
        ? `${cv.creditsGranted} country-standard ATS resume generations and tailored cover letters.`
        : `${cv.creditsGranted} générations de CV adaptés à chaque pays et à chaque offre d'emploi + lettres.`,
      features: isEn
        ? [
            `${cv.creditsGranted} multi-country resume credits (Canada, UK, USA, Switzerland, EU, Australia, Dubai)`,
            "Automatic ATS keyword matching to any live posting",
            "Custom recruiter outreach and cover letters",
            "Clean, watermark-free PDF export",
          ]
        : [
            `${cv.creditsGranted} crédits CV sur 22 pays (Canada, France, Allemagne, Suisse, Belgique, UK, USA, Australie)`,
            "Alignement automatique sur les mots-clés ATS des offres",
            "Lettres d'accompagnement personnalisées",
            "Export PDF haute qualité sans filigrane",
          ],
    },
    {
      id: "monthly_pass",
      group: "pack",
      enabled: monthly.enabled,
      name: isEn ? monthly.labelEn : monthly.labelFr,
      badge: isEn ? monthly.badgeEn : monthly.badgeFr,
      priceEur: monthly.eur,
      priceXaf: monthly.xaf,
      highlighted: true,
      summary: isEn ? monthly.summaryEn : monthly.summaryFr,
      features: isEn
        ? [
            `${monthly.creditsGranted} ATS resume generations + direct job applications`,
            "Unlimited guided visa checklists & auto-tracking (1 month)",
            "Full simulator cost breakdowns & official letter templates",
            "Clear 1-month pass, zero surprise auto-charge",
          ]
        : [
            `${monthly.creditsGranted} CV ATS + candidatures directes illimitées`,
            "Accès complet à toutes les procédures et auto-suivi (1 mois)",
            "Simulateur de coûts détaillé et modèles de lettres officielles",
            "Accès mensuel clair sans frais cachés",
          ],
    },
    {
      id: "horizon_pass",
      group: "pack",
      enabled: horizon.enabled,
      name: `${isEn ? horizon.labelEn : horizon.labelFr}${isEn ? durationEn : durationFr}`,
      badge: isEn ? horizon.badgeEn : horizon.badgeFr,
      priceEur: horizon.eur,
      priceXaf: horizon.xaf,
      summary: isEn
        ? `Unlocks ALL countries and ALL guided visa checklists plus ${horizon.creditsGranted} tailored resume credits.`
        : `Débloque TOUS les pays et TOUTES les procédures guidées + ${horizon.creditsGranted} crédits CV ciblés.`,
      features: isEn
        ? [
            "Unlimited access to all 20 programs (Express Entry, Skilled Worker, EU Blue Card, Swiss B, 482, AEWV)",
            "Interactive step checklists saved inside My Account",
            "Official reference letter templates & cost calculators",
            `${horizon.creditsGranted} Resume Pro credits included`,
          ]
        : [
            "Accès illimité aux 20 programmes (Entrée Express, MIGRIS, Passeport Talent, Suisse, Irlande, Pays-Bas, Espagne...)",
            "Checklists interactives sauvegardées dans Mon Espace",
            "Modèles de lettres officielles et calculateurs de budget",
            `${horizon.creditsGranted} crédits CV Pro inclus`,
          ],
    },
    {
      id: "expert_review",
      group: "pack",
      enabled: expert.enabled,
      name: isEn ? expert.labelEn : expert.labelFr,
      badge: isEn ? expert.badgeEn : expert.badgeFr,
      priceEur: expert.eur,
      priceXaf: expert.xaf,
      summary: isEn ? expert.summaryEn : expert.summaryFr,
      features: isEn
        ? [
            "Detailed human review within 48 business hours",
            "Verification of work reference letters and NOC / ANZSCO code",
            `${expert.creditsGranted} Resume Pro credits included`,
            "Personal action plan delivered via WhatsApp / Email",
          ]
        : [
            "Relecture humaine sous 48h ouvrées",
            "Correction de vos attestations et choix de code métier",
            `${expert.creditsGranted} crédits CV Pro offerts`,
            "Plan d'action personnalisé sur WhatsApp / E-mail",
          ],
    },
  ];

  const nonRedundant = all.filter(
    (p) => isProductRedundantForFreeActions(pricing, p.id) === null
  );
  const enabledPlans = nonRedundant.filter((p) => p.enabled);
  if (enabledPlans.length > 0) return enabledPlans;
  return nonRedundant.length > 0 ? nonRedundant : all;
}

export function PricingCheckoutClient({
  defaultEmail = "",
  pricing = DEFAULT_PLATFORM_PRICING,
}: {
  defaultEmail?: string;
  pricing?: PlatformPricingConfig;
}) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const plans = useMemo(() => buildPlansForLocale(pricing, isEn), [pricing, isEn]);
  const { currency, formatTariff } = useCurrency();
  const [selectedPlan, setSelectedPlan] = useState<CheckoutPlanId>(() =>
    plans.some((p) => p.id === "horizon_pass") ? "horizon_pass" : plans[0]?.id ?? "cv_pro"
  );
  const effectiveSelectedPlan: CheckoutPlanId = plans.some(
    (p) => p.id === selectedPlan
  )
    ? selectedPlan
    : plans[0]?.id ?? "horizon_pass";
  const [email, setEmail] = useState(defaultEmail);
  const [paymentMethod, setPaymentMethod] = useState<UnifiedPaymentMethod>("mobile_money");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifyingRef, setVerifyingRef] = useState<string | null>(null);
  const [pendingRef, setPendingRef] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceCode: string;
    message: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const PENDING_PRICING_REF_KEY = "nichot-pricing-pending-ref-v1";

  const clearPendingPricingRef = () => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem(PENDING_PRICING_REF_KEY);
    } catch {
      // Ignore storage error
    }
  };

  const runVerification = async (refCode: string) => {
    setVerifyingRef(refCode);
    setPendingRef(null);
    setErrorMsg(null);
    try {
      const result = await verifyCheckoutWithRetry(refCode);
      if (!result) {
        setPendingRef(refCode);
        setErrorMsg(
          isEn
            ? "Unable to verify your payment right now. Please try again in a moment."
            : "Impossible de vérifier ton paiement pour le moment. Réessaie dans quelques secondes."
        );
        return;
      }

      if (result.status === "paid" && result.unlocked && result.browserUnlocked !== false) {
        clearPendingPricingRef();
        setConfirmation({
          referenceCode: result.referenceCode,
          message:
            result.message ||
            (isEn
              ? "Payment confirmed! Your access is active."
              : "Paiement confirmé ! Ton accès est activé."),
        });
      } else if (result.status === "paid") {
        clearPendingPricingRef();
        setErrorMsg(
          isEn
            ? `Payment (${result.referenceCode}) belongs to another session. Sign in with the purchasing email.`
            : `Ce paiement (${result.referenceCode}) est lié à une autre session. Connecte-toi avec l'e-mail utilisé lors du paiement.`
        );
      } else if (result.status === "pending") {
        setPendingRef(result.referenceCode);
        setErrorMsg(
          isEn
            ? `Payment (${result.referenceCode}) is still being confirmed by the operator. Click below to check again.`
            : `Le paiement (${result.referenceCode}) est en cours de confirmation par l'opérateur. Clique ci-dessous pour vérifier à nouveau.`
        );
      } else {
        clearPendingPricingRef();
        setErrorMsg(
          isEn
            ? `Payment (${result.referenceCode}) was not completed. You can try again safely.`
            : `Le paiement (${result.referenceCode}) n'a pas été validé. Tu peux réessayer sans souci.`
        );
      }
    } finally {
      setVerifyingRef(null);
    }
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
    if (paymentRef) {
      clearPendingPricingRef();
      const timer = window.setTimeout(() => {
        void runVerification(paymentRef);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setLoading(false);
      setShowPaymentModal(false);
      try {
        const savedRef = window.sessionStorage.getItem(PENDING_PRICING_REF_KEY);
        if (savedRef) {
          void runVerification(savedRef);
        }
      } catch {
        // Ignore storage error
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    try {
      const savedRef = window.sessionStorage.getItem(PENDING_PRICING_REF_KEY);
      if (savedRef) {
        const timer = window.setTimeout(() => {
          void runVerification(savedRef);
        }, 0);
        return () => {
          window.clearTimeout(timer);
          window.removeEventListener("pageshow", handlePageShow);
        };
      }
    } catch {
      // Ignore storage error
    }
    return () => window.removeEventListener("pageshow", handlePageShow);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openPaymentPopup = (planId?: CheckoutPlanId) => {
    if (planId) {
      setSelectedPlan(planId);
    }
    setErrorMsg(null);
    setConfirmation(null);
    setShowPaymentModal(true);
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    openPaymentPopup();
  };

  const executeCheckout = async (
    chosenMethod: UnifiedPaymentMethod,
    confirmedEmail: string
  ) => {
    setLoading(true);
    setErrorMsg(null);
    setConfirmation(null);

    try {
      const res = await fetch("/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: effectiveSelectedPlan,
          productRef: effectiveSelectedPlan,
          email: confirmedEmail,
          currency,
          paymentMethod: chosenMethod,
          returnPath: localizedHref("pricing", locale),
          locale,
        }),
      });
      const json = await res.json();
      if (json.success && json.data?.checkoutUrl) {
        const refCode = json.data?.order?.referenceCode as string | undefined;
        if (typeof window !== "undefined" && refCode) {
          try {
            window.sessionStorage.setItem("nichot-pricing-pending-ref-v1", refCode);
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
        setConfirmation({
          referenceCode: json.data.order.referenceCode,
          message: json.message,
        });
      } else {
        setErrorMsg(
          json.error?.message ||
            (isEn ? "Unable to complete checkout." : "Impossible de valider la commande.")
        );
      }
    } catch {
      setErrorMsg(
        isEn ? "Connection error. Please try again." : "Erreur de connexion. Réessaie."
      );
    } finally {
      setLoading(false);
    }
  };

  const activePlan = plans.find((p) => p.id === selectedPlan) || plans[0];
  const singlePlans = plans.filter((p) => p.group === "single");
  const packPlans = plans.filter((p) => p.group === "pack");

  return (
    <div className="space-y-10">
      {singlePlans.length > 0 && (
        <section className="space-y-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-teal-50 px-3 py-1 text-xs font-extrabold text-[#0F766E]">
              {isEn ? "Pay-per-action (no subscription)" : "Paiement à l'acte (sans abonnement)"}
            </span>
            <h2 className="mt-1.5 font-display text-xl font-extrabold text-[#0F2A4A]">
              {isEn
                ? "Need just one resume, one direct application, or one cost breakdown?"
                : "Besoin uniquement d'un CV, d'une candidature ou d'une simulation ?"}
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {singlePlans.map((plan) => {
              const isSelected = activePlan.id === plan.id;
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-3xl border bg-white p-5 transition ${
                    isSelected ? "border-[#0D9488] ring-3 ring-[#0D9488] shadow-md" : "border-slate-200 shadow-xs"
                  }`}
                >
                  <div>
                    <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
                      {plan.badge}
                    </span>
                    <h3 className="mt-2.5 font-display text-lg font-extrabold text-[#0F2A4A]">
                      {plan.name}
                    </h3>
                    <p className="mt-2 flex flex-wrap items-baseline gap-2">
                      <span className="font-display text-2xl font-extrabold text-[#0F2A4A]">
                        {formatTariff(plan.priceEur, plan.priceXaf)}
                      </span>
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{plan.summary}</p>
                    <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D9488]" aria-hidden="true" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      isSelected ? openPaymentPopup(plan.id) : setSelectedPlan(plan.id)
                    }
                    className={`mt-5 min-h-[48px] w-full rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                      isSelected
                        ? "bg-[#0F2A4A] text-white"
                        : "border border-slate-300 bg-white text-[#0F2A4A] hover:bg-slate-50"
                    }`}
                  >
                    {isSelected
                      ? isEn
                        ? "✓ Selected · Pay now →"
                        : "✓ Sélectionné · Payer →"
                      : isEn
                        ? "Choose one-time option"
                        : "Choisir à l'acte"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-extrabold text-[#0F2A4A]">
            {isEn ? "Packs & All-Access Subscriptions" : "Packs & Abonnements Tout-Accès"}
          </span>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {packPlans.map((plan) => {
            const isSelected = activePlan.id === plan.id;
            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-3xl border p-6 transition ${
                  plan.highlighted
                    ? "border-[#0F2A4A] bg-white shadow-lg"
                    : "border-slate-200 bg-white shadow-xs"
                } ${isSelected ? "ring-3 ring-[#0D9488]" : ""}`}
              >
                <div>
                  <span
                  className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                    plan.highlighted
                      ? "bg-amber-100 text-amber-900"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {plan.badge}
                </span>
                <h2 className="mt-3 font-display text-2xl font-extrabold text-[#0F2A4A]">
                  {plan.name}
                </h2>
                <p className="mt-2 font-display text-3xl font-extrabold text-[#0F766E]">
                  {formatTariff(plan.priceEur, plan.priceXaf)}
                </p>
                <p className="mt-2 text-sm text-slate-600">{plan.summary}</p>

                <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() =>
                  isSelected ? openPaymentPopup(plan.id) : setSelectedPlan(plan.id)
                }
                className={`mt-6 min-h-[54px] w-full rounded-xl px-4 py-3 text-sm font-extrabold transition ${
                  isSelected
                    ? "bg-[#0D9488] text-white"
                    : "bg-[#0F2A4A] text-white hover:bg-[#1E3A5F]"
                }`}
              >
                {isSelected
                  ? isEn
                    ? "Selected · Pay now →"
                    : "Sélectionné · Payer →"
                  : isEn
                    ? "Choose this plan"
                    : "Choisir cette formule"}
              </button>
            </div>
          );
        })}
      </div>
      </section>

      {/* Formulaire de règlement rapide */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mx-auto max-w-2xl">
          <div className="mb-5 flex items-center gap-2 text-sm font-bold text-[#0F766E]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <span>
              {isEn
                ? "Instant activation upon confirmation"
                : "Activation immédiate après validation"}
            </span>
          </div>

          <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
            {isEn ? "Complete order: " : "Finaliser : "}
            {activePlan.name} ({formatTariff(activePlan.priceEur, activePlan.priceXaf)})
          </h2>

          {confirmation && (
            <div className="mt-4 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-sm text-emerald-950">
              <p className="font-extrabold">
                ✓ {confirmation.message} ({isEn ? "Ref" : "Réf"} : {confirmation.referenceCode})
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Link
                  href={localizedHref("countries", locale)}
                  className="rounded-xl bg-[#0F2A4A] px-4 py-2 text-xs font-bold text-white"
                >
                  {isEn ? "Open my visa checklists →" : "Ouvrir mes procédures →"}
                </Link>
                <Link
                  href={localizedHref("cvStudio", locale)}
                  className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white"
                >
                  {isEn ? "Go to Resume Studio →" : "Aller au Studio CV →"}
                </Link>
              </div>
            </div>
          )}

          {verifyingRef && (
            <p className="mt-4 rounded-xl bg-teal-50 p-3 text-sm font-bold text-[#0F766E]">
              {isEn
                ? `Checking payment status (${verifyingRef})...`
                : `Vérification du paiement (${verifyingRef}) en cours...`}
            </p>
          )}

          {errorMsg && !showPaymentModal && (
            <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">
              <p>{errorMsg}</p>
              {pendingRef && (
                <button
                  type="button"
                  onClick={() => void runVerification(pendingRef)}
                  className="mt-2 min-h-[44px] rounded-xl bg-[#0F2A4A] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#1E3A5F]"
                >
                  {isEn ? "Check payment again" : "Vérifier à nouveau"}
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleCheckout} className="mt-5 space-y-4">
            <div>
              <label htmlFor="checkout-email" className="mb-1.5 block text-sm font-bold text-[#0F2A4A]">
                {isEn ? "Your account email address" : "Adresse e-mail de votre compte"}
              </label>
              <input
                id="checkout-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isEn ? "e.g. name@example.com" : "ex : nom@exemple.com"}
                className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[58px] w-full rounded-xl bg-[#D97706] px-6 py-3.5 text-base font-extrabold text-white shadow-sm hover:bg-amber-700 disabled:opacity-60"
            >
              {isEn
                ? `Proceed to payment (${formatTariff(activePlan.priceEur, activePlan.priceXaf)})`
                : `Payer et activer (${formatTariff(activePlan.priceEur, activePlan.priceXaf)})`}
            </button>
          </form>
        </div>
      </section>

      <PaymentMethodModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        planTitle={activePlan.name}
        planBadge={activePlan.badge}
        priceEur={activePlan.priceEur}
        priceXaf={activePlan.priceXaf}
        email={email}
        onEmailChange={setEmail}
        selectedMethod={paymentMethod}
        onSelectMethod={setPaymentMethod}
        onConfirmPayment={executeCheckout}
        loading={loading}
        error={errorMsg}
      />
    </div>
  );
}
