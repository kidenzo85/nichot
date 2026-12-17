"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useCurrency } from "./currency-provider";
import { useLocale } from "./locale-provider";
import { verifyCheckoutWithRetry } from "@/lib/checkout-client";
import { localizedHref } from "@/lib/i18n/routes";
import { DEFAULT_PLATFORM_PRICING } from "@/lib/pricing-defaults";
import type { PlatformPricingConfig } from "@/types/domain";

type CheckoutPlanId = "cv_pro" | "horizon_pass" | "expert_review";

interface DisplayPlan {
  id: CheckoutPlanId;
  name: string;
  badge: string;
  priceEur: number;
  priceXaf: number;
  highlighted?: boolean;
  summary: string;
  features: string[];
}

function buildPlansForLocale(
  pricing: PlatformPricingConfig,
  isEn: boolean
): DisplayPlan[] {
  const cv = pricing.products.cv_pro;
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
      id: "cv_pro",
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
            `${cv.creditsGranted} multi-country resume credits (Canada, UK, USA, EU, Australia, Dubai)`,
            "Automatic ATS keyword matching to any live posting",
            "Custom recruiter outreach and cover letters",
            "Clean, watermark-free PDF export",
          ]
        : [
            `${cv.creditsGranted} crédits CV multi-pays (Canada, Lituanie, France, Chine, Russie, Cameroun)`,
            "Alignement automatique sur les mots-clés ATS des offres",
            "Lettres d'accompagnement personnalisées",
            "Export PDF haute qualité sans filigrane",
          ],
    },
    {
      id: "horizon_pass",
      enabled: horizon.enabled,
      name: `${isEn ? horizon.labelEn : horizon.labelFr}${isEn ? durationEn : durationFr}`,
      badge: isEn ? horizon.badgeEn : horizon.badgeFr,
      priceEur: horizon.eur,
      priceXaf: horizon.xaf,
      highlighted: true,
      summary: isEn
        ? `Unlocks ALL countries and ALL guided visa checklists plus ${horizon.creditsGranted} tailored resume credits.`
        : `Débloque TOUS les pays et TOUTES les procédures guidées + ${horizon.creditsGranted} crédits CV ciblés.`,
      features: isEn
        ? [
            "Unlimited access to every program (Express Entry, MIGRIS, Skilled Worker, Chancenkarte, 482)",
            "Interactive step checklists saved inside My Account",
            "Official reference letter templates & cost calculators",
            `${horizon.creditsGranted} Resume Pro credits included`,
          ]
        : [
            "Accès illimité à tous les programmes (Entrée Express, MIGRIS, Passeport Talent, Visa Z, HQS...)",
            "Checklists interactives sauvegardées dans Mon Espace",
            "Modèles de lettres officielles et calculateurs de budget",
            `${horizon.creditsGranted} crédits CV Pro inclus`,
          ],
    },
    {
      id: "expert_review",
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

  const enabledPlans = all.filter((p) => p.enabled);
  return enabledPlans.length > 0 ? enabledPlans : all;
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
  const [email, setEmail] = useState(defaultEmail);
  const [paymentMethod, setPaymentMethod] = useState<"mobile_money" | "card">("mobile_money");
  const [loading, setLoading] = useState(false);
  const [verifyingRef, setVerifyingRef] = useState<string | null>(null);
  const [pendingRef, setPendingRef] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceCode: string;
    message: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

      if (result.status === "paid" || result.unlocked) {
        setConfirmation({
          referenceCode: result.referenceCode,
          message:
            result.message ||
            (isEn
              ? "Payment confirmed! Your access is active."
              : "Paiement confirmé ! Ton accès est activé."),
        });
      } else if (result.status === "pending") {
        setPendingRef(result.referenceCode);
        setErrorMsg(
          isEn
            ? `Payment (${result.referenceCode}) is still being confirmed by the operator. Click below to check again.`
            : `Le paiement (${result.referenceCode}) est en cours de confirmation par l'opérateur. Clique ci-dessous pour vérifier à nouveau.`
        );
      } else {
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
    if (!paymentRef) return;

    const timer = window.setTimeout(() => {
      void runVerification(paymentRef);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setConfirmation(null);

    try {
      const res = await fetch("/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: selectedPlan,
          productRef: selectedPlan,
          email,
          currency,
          paymentMethod,
          returnPath: localizedHref("pricing", locale),
        }),
      });
      const json = await res.json();
      if (json.success && json.data?.checkoutUrl) {
        window.location.assign(json.data.checkoutUrl);
        return;
      }
      if (json.success) {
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
    } finally {
      setLoading(false);
    }
  };

  const activePlan = plans.find((p) => p.id === selectedPlan) || plans[0];

  return (
    <div className="space-y-10">
      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => {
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
                onClick={() => setSelectedPlan(plan.id)}
                className={`mt-6 min-h-[54px] w-full rounded-xl px-4 py-3 text-sm font-extrabold transition ${
                  isSelected
                    ? "bg-[#0D9488] text-white"
                    : "bg-[#0F2A4A] text-white hover:bg-[#1E3A5F]"
                }`}
              >
                {isSelected
                  ? isEn
                    ? "Selected plan ✓"
                    : "Formule sélectionnée ✓"
                  : isEn
                    ? "Choose this plan"
                    : "Choisir cette formule"}
              </button>
            </div>
          );
        })}
      </div>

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

          {errorMsg && (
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
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isEn ? "e.g. name@example.com" : "ex : nom@exemple.com"}
                className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base"
              />
            </div>

            <div>
              <p className="mb-2 text-sm font-bold text-[#0F2A4A]">
                {isEn ? "Payment method" : "Moyen de paiement"}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("mobile_money")}
                  className={`min-h-[54px] rounded-xl border px-4 text-sm font-bold ${
                    paymentMethod === "mobile_money"
                      ? "border-[#0D9488] bg-teal-50 text-[#0F766E]"
                      : "border-slate-300 bg-white text-slate-700"
                  }`}
                >
                  Orange Money / MTN MoMo
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("card")}
                  className={`min-h-[54px] rounded-xl border px-4 text-sm font-bold ${
                    paymentMethod === "card"
                      ? "border-[#0D9488] bg-teal-50 text-[#0F766E]"
                      : "border-slate-300 bg-white text-slate-700"
                  }`}
                >
                  {isEn ? "Credit / Debit Card (Visa / Mastercard)" : "Carte Bancaire (Visa / Mastercard)"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[58px] w-full rounded-xl bg-[#D97706] px-6 py-3.5 text-base font-extrabold text-white shadow-sm hover:bg-amber-700 disabled:opacity-60"
            >
              {loading
                ? isEn
                  ? "Processing securely..."
                  : "Traitement sécurisé..."
                : isEn
                  ? `Confirm and activate (${formatTariff(activePlan.priceEur, activePlan.priceXaf)})`
                  : `Confirmer et activer (${formatTariff(activePlan.priceEur, activePlan.priceXaf)})`}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
