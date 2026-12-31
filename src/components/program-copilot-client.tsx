"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, Lock, Unlock } from "lucide-react";
import type { ImmigrationProgramRecord, PlatformPricingConfig } from "@/types/domain";
import { evaluateProgramEligibility, type EligibilityInput } from "@/lib/eligibility";
import { verifyCheckoutWithRetry } from "@/lib/checkout-client";
import { PaymentMethodModal, type UnifiedPaymentMethod } from "./payment-method-modal";
import { DEFAULT_PLATFORM_PRICING, DEFAULT_PRODUCT_TARIFFS, normalizePricingConfig } from "@/lib/pricing-defaults";
import { isPremiumActionFree } from "@/lib/premium-actions";
import { useCurrency } from "./currency-provider";
import { useLocale } from "./locale-provider";
import { localizedHref } from "@/lib/i18n/routes";

interface ProgramCopilotClientProps {
  program: ImmigrationProgramRecord;
  initialUnlocked: boolean;
  initialCompletedSteps: number[];
  isLoggedIn: boolean;
  defaultEmail?: string;
  creditsGranted?: number;
  pricing?: PlatformPricingConfig;
}

export function ProgramCopilotClient({
  program,
  initialUnlocked,
  initialCompletedSteps,
  isLoggedIn,
  defaultEmail = "",
  creditsGranted = DEFAULT_PRODUCT_TARIFFS.program_pack.creditsGranted,
  pricing = DEFAULT_PLATFORM_PRICING,
}: ProgramCopilotClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const { currency, formatTariff } = useCurrency();
  const safePricing = useMemo(() => normalizePricingConfig(pricing), [pricing]);
  const programGuidesFree = isPremiumActionFree(safePricing, "program_guides");
  const guidePriceLabel = formatTariff(program.guidePriceEur, program.guidePriceXaf);
  const monthlyPriceLabel = formatTariff(
    safePricing.products.monthly_pass.eur,
    safePricing.products.monthly_pass.xaf
  );
  const horizonPriceLabel = formatTariff(
    safePricing.products.horizon_pass.eur,
    safePricing.products.horizon_pass.xaf
  );
  const [unlocked, setUnlocked] = useState(initialUnlocked || programGuidesFree);
  const [completedSteps, setCompletedSteps] = useState<number[]>(initialCompletedSteps);
  const [savingStep, setSavingStep] = useState(false);
  const [copiedStep, setCopiedStep] = useState<number | null>(null);

  // Test d'éligibilité
  const [eligInput, setEligInput] = useState<EligibilityInput>({
    age: 29,
    experienceYears: 3,
    educationLevel: "licence",
    languageLevel: "courant",
    hasJobOffer: false,
  });
  const [showEligResult, setShowEligResult] = useState(false);

  // Déblocage express
  const [checkoutPlan, setCheckoutPlan] = useState<
    "program_pack" | "monthly_pass" | "horizon_pass"
  >("program_pack");
  const [checkoutEmail, setCheckoutEmail] = useState(defaultEmail);
  const [paymentMethod, setPaymentMethod] = useState<UnifiedPaymentMethod>("mobile_money");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState<string | null>(null);

  const eligResult = evaluateProgramEligibility(program, eligInput, locale);

  const toggleStep = async (stepNumber: number) => {
    if (!unlocked) return;
    const next = completedSteps.includes(stepNumber)
      ? completedSteps.filter((n) => n !== stepNumber)
      : [...completedSteps, stepNumber].sort((a, b) => a - b);
    setCompletedSteps(next);

    setSavingStep(true);
    try {
      const res = await fetch("/api/v1/procedures/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programSlug: program.slug,
          completedSteps: next,
        }),
      });
      if (!res.ok && res.status === 402) {
        setUnlocked(false);
      }
      if (!isLoggedIn && typeof window !== "undefined") {
        window.localStorage.setItem(
          `nichot-proc-steps-${program.slug}`,
          JSON.stringify(next)
        );
      }
    } catch {
      // Ignore network errors during background progress sync
    } finally {
      setSavingStep(false);
    }
  };

  const handleCopyTemplate = async (stepNumber: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedStep(stepNumber);
      setTimeout(() => setCopiedStep(null), 2500);
    } catch {
      // Ignoré
    }
  };

  const PROG_PENDING_REF_KEY = `nichot-prog-pending-ref-v1-${program.slug}`;

  const verifyProgramPayment = (refCode: string, isStillActive: () => boolean) => {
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
          window.sessionStorage.removeItem(PROG_PENDING_REF_KEY);
        } catch {
          // Ignore storage error
        }
        setUnlocked(true);
        setCheckoutMessage(
          isEn
            ? `Payment confirmed (${result.referenceCode})! All steps and letter templates are now unlocked.`
            : `Paiement confirmé (${result.referenceCode}) ! Toutes les étapes et lettres types sont débloquées.`
        );
      } else if (result.status === "pending") {
        setCheckoutMessage(
          isEn
            ? `Payment (${result.referenceCode}) is still pending operator confirmation.`
            : `Le paiement (${result.referenceCode}) attend encore la confirmation de l'opérateur.`
        );
      } else {
        try {
          window.sessionStorage.removeItem(PROG_PENDING_REF_KEY);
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
        window.sessionStorage.removeItem(PROG_PENDING_REF_KEY);
      } catch {
        // Ignore storage error
      }
      const timer = window.setTimeout(() => {
        if (!active) return;
        verifyProgramPayment(paymentRef, () => active);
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
        const storedRef = window.sessionStorage.getItem(PROG_PENDING_REF_KEY);
        if (storedRef) {
          verifyProgramPayment(storedRef, () => active);
        }
      } catch {
        // Ignore storage error
      }
    };
    window.addEventListener("pageshow", handlePageShow);

    try {
      const storedRef = window.sessionStorage.getItem(PROG_PENDING_REF_KEY);
      if (storedRef) {
        const timer = window.setTimeout(() => {
          if (!active) return;
          verifyProgramPayment(storedRef, () => active);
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

  const executeUnlockCheckout = async (
    chosenMethod: UnifiedPaymentMethod,
    confirmedEmail: string
  ) => {
    setCheckoutLoading(true);
    setCheckoutMessage(null);
    try {
      const returnPath = isEn
        ? `/en/procedures/${program.slug}`
        : `/procedures/${program.slug}`;
      const res = await fetch("/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: checkoutPlan,
          productRef: checkoutPlan === "program_pack" ? program.slug : checkoutPlan,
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
            window.sessionStorage.setItem(PROG_PENDING_REF_KEY, refCode);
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
            ? `Payment confirmed (${data.data.order.referenceCode})! All steps and letter templates are now unlocked.`
            : `Paiement confirmé (${data.data.order.referenceCode}) ! Toutes les étapes et lettres types sont débloquées.`
        );
      } else {
        setCheckoutMessage(
          data.error?.message || (isEn ? "Checkout failed." : "Erreur lors du paiement.")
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
      checkoutPlan === "program_pack" &&
      program.guidePriceEur === 0 &&
      program.guidePriceXaf === 0 &&
      checkoutEmail.trim()
    ) {
      await executeUnlockCheckout("mobile_money", checkoutEmail.trim());
      return;
    }
    setShowPaymentModal(true);
  };

  const progressPercent = Math.round(
    (completedSteps.length / Math.max(1, program.steps.length)) * 100
  );

  return (
    <div className="space-y-10">
      {/* 1. Test d'éligibilité express gratuit */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isEn ? "Free 60-second check" : "Test gratuit en 60 secondes"}
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
              {isEn ? "Am I eligible for this pathway?" : "Suis-je éligible à ce programme ?"}
            </h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="elig-age" className="mb-1.5 block text-xs font-bold text-slate-700">
              {isEn ? "Your age" : "Ton âge"}
            </label>
            <input
              id="elig-age"
              type="number"
              min={18}
              max={65}
              value={eligInput.age}
              onChange={(e) =>
                setEligInput((prev) => ({ ...prev, age: Number(e.target.value) || 25 }))
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-sm font-semibold"
            />
          </div>

          <div>
            <label htmlFor="elig-exp" className="mb-1.5 block text-xs font-bold text-slate-700">
              {isEn ? "Years of experience" : "Années d'expérience"}
            </label>
            <input
              id="elig-exp"
              type="number"
              min={0}
              max={40}
              value={eligInput.experienceYears}
              onChange={(e) =>
                setEligInput((prev) => ({
                  ...prev,
                  experienceYears: Number(e.target.value) || 0,
                }))
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-sm font-semibold"
            />
          </div>

          <div>
            <label htmlFor="elig-edu" className="mb-1.5 block text-xs font-bold text-slate-700">
              {isEn ? "Education level" : "Niveau d'études"}
            </label>
            <select
              id="elig-edu"
              value={eligInput.educationLevel}
              onChange={(e) =>
                setEligInput((prev) => ({
                  ...prev,
                  educationLevel: e.target.value as EligibilityInput["educationLevel"],
                }))
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
            >
              <option value="secondaire">{isEn ? "High School / Trade" : "Bac / Technique"}</option>
              <option value="bac2">{isEn ? "Associate Degree (2 yrs)" : "BTS / DUT (Bac+2)"}</option>
              <option value="licence">{isEn ? "Bachelor's Degree" : "Licence (Bac+3)"}</option>
              <option value="master_plus">{isEn ? "Master's / PhD" : "Master / Doctorat"}</option>
            </select>
          </div>

          <div>
            <label htmlFor="elig-lang" className="mb-1.5 block text-xs font-bold text-slate-700">
              {isEn ? "Language proficiency" : "Niveau de langue"}
            </label>
            <select
              id="elig-lang"
              value={eligInput.languageLevel}
              onChange={(e) =>
                setEligInput((prev) => ({
                  ...prev,
                  languageLevel: e.target.value as EligibilityInput["languageLevel"],
                }))
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
            >
              <option value="debutant">{isEn ? "Beginner (A1-A2)" : "Débutant (A1-A2)"}</option>
              <option value="intermediaire">{isEn ? "Intermediate (B1)" : "Intermédiaire (B1)"}</option>
              <option value="courant">{isEn ? "Fluent (B2-C1)" : "Courant (B2-C1)"}</option>
              <option value="bilingue">{isEn ? "Bilingual EN/FR" : "Bilingue FR/EN"}</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={eligInput.hasJobOffer}
                onChange={(e) =>
                  setEligInput((prev) => ({ ...prev, hasJobOffer: e.target.checked }))
                }
                className="h-5 w-5 rounded border-slate-300 accent-[#0D9488]"
              />
              {isEn ? "I already hold a job offer" : "J'ai déjà une offre d'emploi"}
            </label>
            <button
              type="button"
              onClick={() => setShowEligResult(true)}
              className="min-h-[48px] rounded-xl bg-[#0D9488] px-4 py-2 text-sm font-bold text-white hover:bg-[#0F766E]"
            >
              {isEn ? "Calculate my score" : "Calculer mes chances"}
            </button>
          </div>
        </div>

        {showEligResult && (
          <div className="mt-6 rounded-2xl border border-teal-200 bg-teal-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-teal-800">
                  {isEn ? `Estimated readiness for ${program.name}` : `Résultat estimatif pour ${program.name}`}
                </p>
                <p className="font-display text-2xl font-extrabold text-[#0F2A4A]">
                  {eligResult.score} % · {eligResult.verdictLabel}
                </p>
              </div>
              <Link
                href={`${localizedHref("cvStudio", locale)}?standard=${
                  program.countrySlug
                }&program=${encodeURIComponent(program.slug)}`}
                className="inline-flex min-h-[48px] items-center rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-bold text-white"
              >
                {isEn ? "Tailor resume for this country →" : "Préparer mon CV pour ce pays →"}
              </Link>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase text-emerald-900">
                  {isEn ? "Your key strengths:" : "Tes points forts :"}
                </p>
                <ul className="mt-1.5 space-y-1 text-sm text-slate-800">
                  {eligResult.strengths.map((s) => (
                    <li key={s}>✓ {s}</li>
                  ))}
                </ul>
              </div>
              {eligResult.actionItems.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase text-amber-900">
                    {isEn ? "To boost your score:" : "Pour améliorer tes chances :"}
                  </p>
                  {unlocked ? (
                    <ul className="mt-1.5 space-y-1 text-sm text-slate-800">
                      {eligResult.actionItems.map((a) => (
                        <li key={a}>→ {a}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950">
                      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {isEn
                          ? `${eligResult.actionItems.length} personalized action items locked. Unlock the procedure pack below to view them.`
                          : `${eligResult.actionItems.length} actions personnalisées verrouillées. Débloque le pack ci-dessous pour les consulter.`}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 2. Copilote Pas-à-Pas (Monétisation Self-Service) */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              {unlocked ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  {isEn ? "Full checklist unlocked" : "Parcours complet débloqué"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  {isEn
                    ? `Step 1 free · Full procedure pack: ${guidePriceLabel}`
                    : `Étape 1 gratuite · Pack procédure complète : ${guidePriceLabel}`}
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
                ? `Step-by-step checklist (${program.steps.length} steps)`
                : `Suivre la procédure pas à pas (${program.steps.length} étapes)`}
            </h2>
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
          {program.steps.map((step, index) => {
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
                          ? `Estimated timeline: ~${step.estimatedDays} day(s)`
                          : `Durée moyenne estimée : ~${step.estimatedDays} jour(s)`}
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
                      className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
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
                            : "Étape terminée"
                          : isEn
                            ? "Mark complete"
                            : "Marquer comme fait"}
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
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase text-[#0F2A4A]">
                            {step.templateTitle ||
                              (isEn ? "Official letter template" : "Modèle de document officiel")}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyTemplate(step.stepNumber, step.templateContent!)
                            }
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-[#0F2A4A] hover:bg-slate-200"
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
                    )}
                  </div>
                ) : (
                  <p className="mt-3 text-sm font-medium text-slate-500 sm:pl-12">
                    {isEn
                      ? "Included in full guided pack: exact filing order, pitfalls to avoid, and copy-ready official letter templates."
                      : "Étape réservée au dossier guidé : instructions exactes, pièges à éviter et modèles de lettres prêts à copier."}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Formulaire de déblocage immédiat si verrouillé */}
        {!unlocked && (
          <div className="mt-8 rounded-2xl border-2 border-[#0F2A4A] bg-gradient-to-br from-[#0F2A4A] to-[#1E3A5F] p-6 text-white sm:p-8">
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-7">
                <span className="inline-block rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-900">
                  {isEn ? "Save hundreds vs private agencies" : "Économise des centaines d'euros d'agence"}
                </span>
                <h3 className="font-display text-2xl font-extrabold text-white">
                  {isEn
                    ? `Unlock full guide: ${program.name} - ${guidePriceLabel}`
                    : `Débloque le guide complet ${program.name} - ${guidePriceLabel}`}
                </h3>
                <p className="text-sm text-slate-200">
                  {isEn
                    ? `Instant access: every interactive checklist step, official letter templates ready to copy, plus ${creditsGranted} tailored ATS resume credits included.`
                    : `Inclus immédiatement : toutes les étapes avec cases à cocher, modèles de lettres officielles à copier + ${creditsGranted} crédits CV adaptés offerts.`}
                </p>
              </div>

              <form onSubmit={handleUnlockCheckout} className="space-y-3 lg:col-span-5">
                <div className="grid gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutPlan("program_pack")}
                    className={`min-h-[48px] rounded-xl p-2.5 text-left text-xs font-bold ${
                      checkoutPlan === "program_pack"
                        ? "bg-amber-400 text-slate-900"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>{isEn ? "This pathway only (one-time)" : "Cette procédure seule (à l'acte)"}</span>
                      <span className="font-extrabold">{guidePriceLabel}</span>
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
                      <span className="block font-extrabold">{monthlyPriceLabel}</span>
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
                      <span className="block font-extrabold">{horizonPriceLabel}</span>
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
                  const activeLabel =
                    checkoutPlan === "program_pack"
                      ? guidePriceLabel
                      : checkoutPlan === "monthly_pass"
                        ? monthlyPriceLabel
                        : horizonPriceLabel;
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
                          ? `Unlock now (${activeLabel}) →`
                          : `Débloquer maintenant (${activeLabel}) →`}
                    </button>
                  );
                })()}
              </form>
            </div>
          </div>
        )}
      </section>

      {(() => {
        const activeEur =
          checkoutPlan === "program_pack"
            ? program.guidePriceEur
            : checkoutPlan === "monthly_pass"
              ? safePricing.products.monthly_pass.eur
              : safePricing.products.horizon_pass.eur;
        const activeXaf =
          checkoutPlan === "program_pack"
            ? program.guidePriceXaf
            : checkoutPlan === "monthly_pass"
              ? safePricing.products.monthly_pass.xaf
              : safePricing.products.horizon_pass.xaf;
        const planTitle =
          checkoutPlan === "program_pack"
            ? `${isEn ? "Pathway Guide" : "Guide Procédure"} · ${program.name}`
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
    </div>
  );
}
