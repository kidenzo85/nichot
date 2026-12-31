"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Copy, ExternalLink, FileText, Lock, Mail, Send } from "lucide-react";
import { buildJobMailtoUrl } from "@/lib/job-email";
import { verifyCheckoutWithRetry } from "@/lib/checkout-client";
import { PaymentMethodModal, type UnifiedPaymentMethod } from "./payment-method-modal";
import { trackClientEvent } from "@/lib/analytics-client";
import { formatJobExpirationBadge, isJobExpired } from "@/lib/job-program-matcher";
import { localizedHref } from "@/lib/i18n/routes";
import { DEFAULT_PLATFORM_PRICING, normalizePricingConfig } from "@/lib/pricing-defaults";
import { isPremiumActionFree } from "@/lib/premium-actions";
import { useCurrency } from "./currency-provider";
import { useLocale } from "./locale-provider";
import type {
  CvProfileRecord,
  JobRecord,
  PlatformPricingConfig,
} from "@/types/domain";

interface JobApplyClientProps {
  job: JobRecord;
  contactEmail: string;
  initialUser: { fullName: string; email: string } | null;
  savedCvs: CvProfileRecord[];
  canApplyDirect?: boolean;
  pricing?: PlatformPricingConfig;
}

export function JobApplyClient({
  job,
  contactEmail,
  initialUser,
  savedCvs,
  canApplyDirect = false,
  pricing = DEFAULT_PLATFORM_PRICING,
}: JobApplyClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const { currency, formatTariff } = useCurrency();
  const safePricing = useMemo(() => normalizePricingConfig(pricing), [pricing]);
  const jobApplyFree = isPremiumActionFree(safePricing, "job_apply");
  const singleApplyTariff = safePricing.products.job_apply_single;
  const cvProTariff = safePricing.products.cv_pro;
  const monthlyTariff = safePricing.products.monthly_pass;
  const singleApplyLabel = formatTariff(singleApplyTariff.eur, singleApplyTariff.xaf);
  const cvProLabel = formatTariff(cvProTariff.eur, cvProTariff.xaf);
  const monthlyLabel = formatTariff(monthlyTariff.eur, monthlyTariff.xaf);
  const jobExpired = !job.isActive || isJobExpired(job.expiresAt);
  const expiryBadge = formatJobExpirationBadge(job.expiresAt, locale);

  const [directUnlocked, setDirectUnlocked] = useState(
    canApplyDirect || jobApplyFree
  );
  const [unlockEmail, setUnlockEmail] = useState(initialUser?.email || "");
  const [unlockPlan, setUnlockPlan] = useState<
    "job_apply_single" | "cv_pro" | "monthly_pass"
  >("job_apply_single");
  const [unlockMethod, setUnlockMethod] = useState<UnifiedPaymentMethod>("mobile_money");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null);

  const [candidateName, setCandidateName] = useState(initialUser?.fullName || "");
  const [candidateEmail, setCandidateEmail] = useState(initialUser?.email || "");
  const [candidatePhone, setCandidatePhone] = useState("");
  const [selectedCvId, setSelectedCvId] = useState<string>(savedCvs[0]?.id || "");
  const [customCvSummary, setCustomCvSummary] = useState("");
  const [message, setMessage] = useState(
    isEn
      ? `Hello ${job.company} Hiring Team,\n\nI am very interested in the ${job.title} position in ${job.city}. You will find my contact details and profile below. I look forward to hearing from you.\n\nBest regards,`
      : `Bonjour l'équipe recrutement de ${job.company},\n\nJe souhaite soumettre ma candidature pour le poste de ${job.title} (${job.city}). Vous trouverez mes coordonnées et mon parcours ci-dessous. Je reste disponible pour un entretien.\n\nCordialement,`
  );
  const [honeypot, setHoneypot] = useState("");
  const formStartedAtRef = useRef<number | null>(null);

  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fallbackMailto, setFallbackMailto] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    recipientEmail: string;
    candidateEmail: string;
    mailtoUrl: string;
  } | null>(null);

  useEffect(() => {
    if (formStartedAtRef.current === null) {
      formStartedAtRef.current = Date.now();
    }
  }, []);

  const JOB_PENDING_REF_KEY = `nichot-job-pending-ref-v1-${job.slug}`;

  const verifyJobPayment = (refCode: string, isStillActive: () => boolean) => {
    setShowPaymentModal(false);
    setUnlockNotice(
      isEn
        ? `Checking payment (${refCode})...`
        : `Vérification de ton paiement (${refCode})...`
    );
    void verifyCheckoutWithRetry(refCode).then((result) => {
      if (!isStillActive()) return;
      if (!result) {
        setUnlockNotice(
          isEn
            ? `Unable to verify payment (${refCode}) right now.`
            : `Impossible de vérifier le paiement (${refCode}) pour le moment.`
        );
        return;
      }
      if (result.status === "paid" && result.unlocked && result.browserUnlocked !== false) {
        try {
          window.sessionStorage.removeItem(JOB_PENDING_REF_KEY);
        } catch {
          // Ignore storage error
        }
        setDirectUnlocked(true);
        setUnlockNotice(
          isEn
            ? `Payment confirmed (${result.referenceCode})! Direct application is now unlocked.`
            : `Paiement confirmé (${result.referenceCode}) ! L'envoi direct de candidature est débloqué.`
        );
      } else if (result.status === "pending") {
        setUnlockNotice(
          isEn
            ? `Payment (${result.referenceCode}) is still pending operator confirmation.`
            : `Le paiement (${result.referenceCode}) est encore en attente de confirmation opérateur.`
        );
      } else {
        try {
          window.sessionStorage.removeItem(JOB_PENDING_REF_KEY);
        } catch {
          // Ignore storage error
        }
        setUnlockNotice(
          isEn
            ? `Payment (${result.referenceCode}) was not completed.`
            : `Le paiement (${result.referenceCode}) n'a pas été validé.`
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
        window.sessionStorage.removeItem(JOB_PENDING_REF_KEY);
      } catch {
        // Ignore storage error
      }
      const timer = window.setTimeout(() => {
        if (!active) return;
        verifyJobPayment(paymentRef, () => active);
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }

    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setUnlockLoading(false);
      setShowPaymentModal(false);
      try {
        const storedRef = window.sessionStorage.getItem(JOB_PENDING_REF_KEY);
        if (storedRef) {
          verifyJobPayment(storedRef, () => active);
        }
      } catch {
        // Ignore storage error
      }
    };
    window.addEventListener("pageshow", handlePageShow);

    try {
      const storedRef = window.sessionStorage.getItem(JOB_PENDING_REF_KEY);
      if (storedRef) {
        const timer = window.setTimeout(() => {
          if (!active) return;
          verifyJobPayment(storedRef, () => active);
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

  const handleUnlockDirectApply = (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockNotice(null);
    if (!unlockEmail && candidateEmail) {
      setUnlockEmail(candidateEmail);
    }
    setShowPaymentModal(true);
  };

  const executeUnlockDirectApply = async (
    chosenMethod: UnifiedPaymentMethod,
    confirmedEmail: string
  ) => {
    setUnlockLoading(true);
    setUnlockNotice(null);
    try {
      const returnPath = localizedHref("jobDetail", locale, { slug: job.slug });
      const res = await fetch("/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: unlockPlan,
          productRef: unlockPlan === "job_apply_single" ? job.slug : unlockPlan,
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
            window.sessionStorage.setItem(JOB_PENDING_REF_KEY, refCode);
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
        setDirectUnlocked(true);
        setUnlockNotice(
          isEn
            ? `Payment confirmed (${json.data.order.referenceCode})! Direct application is unlocked.`
            : `Paiement confirmé (${json.data.order.referenceCode}) ! Tu peux envoyer ta candidature.`
        );
      } else {
        setUnlockNotice(
          json.error?.message ||
            (isEn ? "Unable to start payment." : "Impossible de lancer le paiement.")
        );
      }
    } catch {
      setUnlockNotice(
        isEn ? "Connection error. Please try again." : "Erreur de connexion. Réessaie."
      );
    } finally {
      setUnlockLoading(false);
    }
  };

  const mailtoDirectHref = buildJobMailtoUrl({
    to: contactEmail,
    jobTitle: job.title,
    company: job.company,
    candidateName: candidateName || undefined,
    message,
    locale,
  });

  const cvHref = `${localizedHref("cvStudio", locale)}?jobId=${encodeURIComponent(
    job.id
  )}&standard=${encodeURIComponent(job.countrySlug)}`;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contactEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFallbackMailto(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/v1/jobs/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          candidateName,
          candidateEmail,
          candidatePhone,
          message,
          cvProfileId: selectedCvId || null,
          customCvSummary: selectedCvId ? "" : customCvSummary,
          locale,
          website: honeypot,
          formStartedAt: formStartedAtRef.current ?? Date.now(),
        }),
      });
      const json = await res.json();

      if (!json.success) {
        setErrorMsg(
          json.error?.message ||
            (isEn
              ? "Unable to send your application right now."
              : "Impossible d'envoyer ta candidature pour le moment.")
        );
        if (json.error?.details?.mailtoUrl) {
          setFallbackMailto(String(json.error.details.mailtoUrl));
        }
        return;
      }

      setSubmittedResult({
        recipientEmail: json.data.application.recipientEmail,
        candidateEmail: json.data.application.candidateEmail,
        mailtoUrl: json.data.mailtoUrl || mailtoDirectHref,
      });
    } catch {
      setErrorMsg(
        isEn
          ? "Network error while sending your application."
          : "Erreur réseau pendant l'envoi de ta candidature."
      );
      setFallbackMailto(mailtoDirectHref);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="postuler"
      className="mt-10 rounded-3xl border-2 border-[#0D9488]/30 bg-[#F0FDFA]/50 p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-teal-200/70 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            {isEn ? "Direct Email Application" : "Candidature Directe par E-mail"}
          </span>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
            {isEn
              ? "Apply directly from Nichot"
              : "Postuler directement depuis Nichot"}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-700">
            {isEn
              ? "Send your application below in 1 minute. Any reply from the employer will arrive directly in your own email inbox."
              : "Envoie ta candidature ci-dessous en 1 minute. Les réponses du recruteur arriveront directement sur ton adresse e-mail."}
          </p>
        </div>

        <div className="rounded-2xl border border-teal-200 bg-white p-3.5 shadow-2xs">
          <p className="text-xs font-bold uppercase text-slate-500">
            {isEn ? "Recruiter contact email" : "Adresse e-mail de candidature"}
          </p>
          <p className="mt-0.5 break-all text-sm font-extrabold text-[#0F2A4A]">
            {contactEmail}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0F2A4A] hover:bg-slate-100"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {copied
                  ? isEn
                    ? "Copied"
                    : "Copié"
                  : isEn
                    ? "Copy email"
                    : "Copier l'e-mail"}
              </span>
            </button>
            <a
              href={mailtoDirectHref}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-bold text-[#0F766E] hover:bg-teal-100"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? "Open my email app" : "Ouvrir ma messagerie"}</span>
            </a>
          </div>
        </div>
      </div>

      {jobExpired ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-white p-6 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <h3 className="font-display text-lg font-extrabold text-rose-900">
                {isEn
                  ? "This job opening has closed"
                  : "Cette offre d'emploi est expirée"}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {expiryBadge.label}.{" "}
                {isEn
                  ? "Applications for this listing are closed. Browse active offers to apply directly."
                  : "Les candidatures sont closes pour cette annonce. Consulte les offres actives pour postuler directement."}
              </p>
              <Link
                href={localizedHref("jobs", locale)}
                className="mt-4 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1E3A5F]"
              >
                {isEn ? "Browse active jobs ->" : "Voir les offres actives ->"}
              </Link>
            </div>
          </div>
        </div>
      ) : submittedResult ? (
        <div className="mt-6 rounded-2xl border border-emerald-300 bg-white p-6 shadow-xs">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <h3 className="font-display text-xl font-extrabold text-emerald-900">
                {isEn
                  ? "Your application has been sent!"
                  : "Ta candidature a bien été envoyée !"}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {isEn ? (
                  <>
                    We delivered your application to{" "}
                    <strong className="text-[#0F2A4A]">{submittedResult.recipientEmail}</strong>.
                    A confirmation copy was sent to{" "}
                    <strong className="text-[#0F2A4A]">{submittedResult.candidateEmail}</strong>.
                  </>
                ) : (
                  <>
                    Nous avons transmis ta candidature à{" "}
                    <strong className="text-[#0F2A4A]">{submittedResult.recipientEmail}</strong>.
                    Une copie de confirmation a été envoyée sur{" "}
                    <strong className="text-[#0F2A4A]">{submittedResult.candidateEmail}</strong>.
                  </>
                )}
              </p>
              <p className="mt-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-900">
                {isEn
                  ? `Check your inbox (${submittedResult.candidateEmail}): recruiter replies will arrive directly there.`
                  : `Surveille ta boîte e-mail (${submittedResult.candidateEmail}) : les réponses du recruteur arriveront directement à cette adresse.`}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={localizedHref("account", locale)}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1E3A5F]"
                >
                  {isEn ? "View my sent applications" : "Voir mes candidatures envoyées"}
                </Link>
                <button
                  type="button"
                  onClick={() => setSubmittedResult(null)}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-[#0F2A4A] hover:bg-slate-50"
                >
                  {isEn ? "Send an update" : "Envoyer un autre message"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : !directUnlocked ? (
        <div className="mt-6 rounded-2xl border-2 border-[#0F2A4A] bg-gradient-to-br from-[#0F2A4A] to-[#1E3A5F] p-6 text-white sm:p-7">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-900">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                {isEn ? "Premium Direct Apply + Tailored CV" : "Envoi Direct Premium + CV Joint"}
              </span>
              <h3 className="font-display text-2xl font-extrabold text-white">
                {isEn
                  ? `Unlock automated application to ${job.company}`
                  : `Débloque la candidature directe vers ${job.company}`}
              </h3>
              <p className="text-sm text-slate-200">
                {isEn
                  ? "Pay only for this single job application, choose a 10-CV Pack, or unlock everything with our Monthly Subscription."
                  : "Paie uniquement pour cette candidature unique, choisis un Pack 10 CV ou passe à l'Abonnement Mensuel Tout-Accès."}
              </p>
              {unlockNotice && !showPaymentModal && (
                <p className="rounded-xl bg-white/15 p-3 text-xs font-bold text-amber-200">
                  {unlockNotice}
                </p>
              )}
            </div>

            <form onSubmit={handleUnlockDirectApply} className="space-y-3 lg:col-span-5">
              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={() => setUnlockPlan("job_apply_single")}
                  className={`min-h-[50px] rounded-xl p-2.5 text-left text-xs font-bold ${
                    unlockPlan === "job_apply_single"
                      ? "bg-amber-400 text-slate-900"
                      : "bg-white/15 text-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span>{isEn ? "This job only (one-time)" : "Cette offre uniquement (à l'acte)"}</span>
                    <span className="font-extrabold">{singleApplyLabel}</span>
                  </div>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUnlockPlan("cv_pro")}
                    className={`min-h-[52px] rounded-xl p-2.5 text-left text-xs font-bold ${
                      unlockPlan === "cv_pro"
                        ? "bg-amber-400 text-slate-900"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    <span className="block">{isEn ? "Pack 10 CVs" : "Pack 10 CV"}</span>
                    <span className="block font-extrabold">{cvProLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnlockPlan("monthly_pass")}
                    className={`min-h-[52px] rounded-xl p-2.5 text-left text-xs font-bold ${
                      unlockPlan === "monthly_pass"
                        ? "bg-amber-400 text-slate-900"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    <span className="block">{isEn ? "Monthly Sub." : "Abo. Mensuel"}</span>
                    <span className="block font-extrabold">{monthlyLabel}</span>
                  </button>
                </div>
              </div>
              <input
                type="email"
                value={unlockEmail}
                onChange={(e) => setUnlockEmail(e.target.value)}
                placeholder={isEn ? "Your email address" : "Ton adresse e-mail"}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900"
              />
              {(() => {
                const activePrice =
                  unlockPlan === "job_apply_single"
                    ? singleApplyLabel
                    : unlockPlan === "cv_pro"
                      ? cvProLabel
                      : monthlyLabel;
                return (
                  <button
                    type="submit"
                    disabled={unlockLoading}
                    className="min-h-[54px] w-full rounded-xl bg-[#D97706] px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-amber-700 disabled:opacity-60"
                  >
                    {unlockLoading
                      ? isEn
                        ? "Redirecting..."
                        : "Ouverture du paiement..."
                      : isEn
                        ? `Unlock direct apply (${activePrice})`
                        : `Débloquer la candidature (${activePrice})`}
                  </button>
                );
              })()}
            </form>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {unlockNotice && !showPaymentModal && (
            <p
              role="status"
              className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-bold text-emerald-950"
            >
              {unlockNotice}
            </p>
          )}
          {/* Honeypot anti-bot */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="apply-website">Website</label>
            <input
              id="apply-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {errorMsg && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-900">
              <p>{errorMsg}</p>
              {fallbackMailto && (
                <a
                  href={fallbackMailto}
                  className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-bold text-white hover:bg-[#1E3A5F]"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isEn
                      ? "Send directly from my email app"
                      : "Envoyer directement depuis ma messagerie"}
                  </span>
                </a>
              )}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="apply-candidate-name"
                className="mb-1.5 block text-sm font-bold text-[#0F2A4A]"
              >
                {isEn ? "Your full name" : "Ton nom complet"}
              </label>
              <input
                id="apply-candidate-name"
                type="text"
                required
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder={isEn ? "e.g. Samuel Ndongo" : "Ex : Samuel Ndongo"}
                className="min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="apply-candidate-email"
                className="mb-1.5 block text-sm font-bold text-[#0F2A4A]"
              >
                {isEn
                  ? "Your email address (to receive replies)"
                  : "Ton adresse e-mail (pour recevoir les réponses)"}
              </label>
              <input
                id="apply-candidate-email"
                type="email"
                required
                value={candidateEmail}
                onChange={(e) => setCandidateEmail(e.target.value)}
                placeholder={isEn ? "name@example.com" : "nom@exemple.com"}
                className="min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900"
              />
              <p className="mt-1 text-xs font-medium text-slate-600">
                {isEn
                  ? "The employer will reply directly to this address."
                  : "Le recruteur te répondra directement à cette adresse."}
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="apply-candidate-phone"
                className="mb-1.5 block text-sm font-bold text-[#0F2A4A]"
              >
                {isEn
                  ? "Your phone or WhatsApp (optional)"
                  : "Ton téléphone ou WhatsApp (optionnel)"}
              </label>
              <input
                id="apply-candidate-phone"
                type="tel"
                value={candidatePhone}
                onChange={(e) => setCandidatePhone(e.target.value)}
                placeholder={isEn ? "e.g. +237 690 00 00 00" : "Ex : +237 690 00 00 00"}
                className="min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="apply-cv-select"
                className="mb-1.5 block text-sm font-bold text-[#0F2A4A]"
              >
                {isEn ? "Attach a Nichot resume" : "Joindre un CV Nichot"}
              </label>
              {savedCvs.length > 0 ? (
                <select
                  id="apply-cv-select"
                  value={selectedCvId}
                  onChange={(e) => setSelectedCvId(e.target.value)}
                  className="min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900"
                >
                  {savedCvs.map((cv) => (
                    <option key={cv.id} value={cv.id}>
                      {cv.title} ({cv.atsScore}%)
                    </option>
                  ))}
                  <option value="">
                    {isEn
                      ? "Write my profile summary below instead"
                      : "Écrire mon résumé ci-dessous à la place"}
                  </option>
                </select>
              ) : (
                <Link
                  href={cvHref}
                  className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-dashed border-[#0D9488] bg-white px-4 text-sm font-bold text-[#0F766E] hover:bg-teal-50"
                >
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isEn
                      ? "Need a tailored resume? Build one in 2 minutes"
                      : "Pas encore de CV ? Créer un CV adapté en 2 min"}
                  </span>
                </Link>
              )}
            </div>
          </div>

          {!selectedCvId && (
            <div>
              <label
                htmlFor="apply-cv-summary"
                className="mb-1.5 block text-sm font-bold text-[#0F2A4A]"
              >
                {isEn
                  ? "Your experience, diplomas, and key skills (optional)"
                  : "Tes diplômes, expériences et compétences (optionnel)"}
              </label>
              <textarea
                id="apply-cv-summary"
                rows={3}
                value={customCvSummary}
                onChange={(e) => setCustomCvSummary(e.target.value)}
                placeholder={
                  isEn
                    ? "E.g. 4 years experience in logistics, French & English fluent, Master degree..."
                    : "Ex : 4 ans d'expérience en logistique, BTS Transport, français et anglais courants..."
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="apply-message"
              className="mb-1.5 block text-sm font-bold text-[#0F2A4A]"
            >
              {isEn ? "Your message to the recruiter" : "Ton message au recruteur"}
            </label>
            <textarea
              id="apply-message"
              rows={5}
              required
              minLength={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-6 py-3 text-base font-extrabold text-white shadow-sm transition hover:bg-[#0F766E] disabled:opacity-60 sm:w-auto"
            >
              <Send className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {submitting
                  ? isEn
                    ? "Sending your application..."
                    : "Envoi de ta candidature..."
                  : isEn
                    ? "Send my application by email"
                    : "Envoyer ma candidature par e-mail"}
              </span>
            </button>

            <a
              href={job.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackClientEvent("job_external_click", {
                  category: "jobs",
                  metadata: {
                    jobSlug: job.slug,
                    countrySlug: job.countrySlug,
                  },
                });
              }}
              className="inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#0F2A4A] hover:bg-slate-50 sm:w-auto"
            >
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isEn ? "Or apply on source portal" : "Ou postuler sur le portail source"}
              </span>
            </a>
          </div>
        </form>
      )}
      {(() => {
        const activeTariff =
          unlockPlan === "job_apply_single"
            ? singleApplyTariff
            : unlockPlan === "cv_pro"
              ? cvProTariff
              : monthlyTariff;
        const planTitle =
          unlockPlan === "job_apply_single"
            ? isEn
              ? `Direct application (${job.company})`
              : `Candidature directe (${job.company})`
            : unlockPlan === "cv_pro"
              ? isEn
                ? "Pack 10 CVs"
                : "Pack 10 CV"
              : isEn
                ? "Monthly All-Access Subscription"
                : "Abonnement Mensuel Tout-Accès";
        return (
          <PaymentMethodModal
            isOpen={showPaymentModal}
            onClose={() => setShowPaymentModal(false)}
            planTitle={planTitle}
            planBadge={
              unlockPlan === "job_apply_single"
                ? isEn
                  ? "This job only"
                  : "À l'acte"
                : unlockPlan === "cv_pro"
                  ? "10 CV"
                  : isEn
                    ? "All-Access"
                    : "Tout-Accès"
            }
            priceEur={activeTariff.eur}
            priceXaf={activeTariff.xaf}
            email={unlockEmail}
            onEmailChange={setUnlockEmail}
            selectedMethod={unlockMethod}
            onSelectMethod={setUnlockMethod}
            onConfirmPayment={executeUnlockDirectApply}
            loading={unlockLoading}
            error={unlockNotice}
          />
        );
      })()}
    </section>
  );
}
