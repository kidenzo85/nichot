"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Mail } from "lucide-react";
import { useLocale } from "./locale-provider";
import { localizedHref } from "@/lib/i18n/routes";

export function VerifyEmailClient({ initialEmail = "" }: { initialEmail?: string }) {
  const router = useRouter();
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [email, setEmail] = useState(initialEmail);
  const [otpCode, setOtpCode] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [devPreviewOtp, setDevPreviewOtp] = useState<string | null>(null);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError(null);
    setResendMessage(null);
    setResendError(null);
    setVerifyLoading(true);

    try {
      const res = await fetch("/api/v1/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          code: otpCode,
        }),
      });
      const json = await res.json();

      if (!json.success) {
        setVerifyError(
          json.error?.message ||
            (isEn ? "Invalid confirmation code." : "Code de confirmation invalide.")
        );
        return;
      }

      setVerified(true);
      setSuccessMessage(
        json.message ||
          (isEn
            ? "Email address verified successfully. Your applicant account is now active."
            : "Adresse e-mail confirmée avec succès. Ton espace candidat est actif.")
      );
      router.refresh();
    } catch {
      setVerifyError(
        isEn
          ? "Network error while verifying confirmation code."
          : "Erreur réseau lors de la validation du code."
      );
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setResendError(
        isEn
          ? "Enter your email address before requesting a new code."
          : "Saisis ton adresse e-mail avant de demander un nouveau code."
      );
      return;
    }

    setResendLoading(true);
    setResendMessage(null);
    setResendError(null);
    setVerifyError(null);

    try {
      const res = await fetch("/api/v1/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), website: honeypot }),
      });
      const json = await res.json();
      if (!json.success) {
        setResendError(
          json.error?.message ||
            (isEn ? "Unable to resend confirmation code." : "Impossible de renvoyer le code.")
        );
        return;
      }
      setResendMessage(
        json.message ||
          (isEn
            ? "If an unverified account matches this email, a fresh 6-digit code has just been sent."
            : "Si un compte en attente de confirmation correspond à cette adresse, un nouveau code à 6 chiffres vient d'être envoyé.")
      );
      if (json.data?.devPreviewOtp) {
        setDevPreviewOtp(json.data.devPreviewOtp);
      }
    } catch {
      setResendError(
        isEn
          ? "Network error while resending confirmation code."
          : "Erreur réseau lors du renvoi du code."
      );
    } finally {
      setResendLoading(false);
    }
  };

  if (verified) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-emerald-200 bg-white p-7 shadow-xs sm:p-9">
        <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
          {isEn ? "Email address confirmed" : "Adresse e-mail confirmée"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{successMessage}</p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={localizedHref("account", locale)}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-5 py-2.5 text-sm font-extrabold text-white hover:bg-[#0F766E]"
          >
            {isEn ? "Open my account" : "Accéder à mon espace"}
          </Link>
          <Link
            href={localizedHref("cvStudio", locale)}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-5 py-2.5 text-sm font-bold text-[#0F2A4A] hover:bg-slate-100"
          >
            {isEn ? "Build my resume" : "Créer mon CV"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-7 shadow-xs sm:p-9">
      <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-[#0F766E]">
        <Mail className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
        {isEn
          ? "Verify your email with a 6-digit OTP code"
          : "Confirmer mon adresse e-mail par code OTP"}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        {isEn
          ? "Enter your signup email and the 6-digit confirmation code sent to your inbox (valid for 10 minutes)."
          : "Saisis ton adresse e-mail d'inscription ainsi que le code à 6 chiffres reçu dans ta boîte de réception (valide 10 minutes)."}
      </p>

      {devPreviewOtp && (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <p className="font-bold">
            {isEn
              ? "Local preview mode (Gmail SMTP not configured)"
              : "Mode aperçu local (SMTP Gmail non configuré)"}
          </p>
          <p className="mt-1">
            {isEn ? "Generated OTP code: " : "Code OTP généré : "}
            <strong className="font-mono text-base tracking-widest text-[#0F2A4A]">
              {devPreviewOtp}
            </strong>
          </p>
        </div>
      )}

      {verifyError && (
        <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">
          {verifyError}
        </p>
      )}
      {resendMessage && (
        <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
          {resendMessage}
        </p>
      )}
      {resendError && (
        <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">
          {resendError}
        </p>
      )}

      <form onSubmit={handleVerifySubmit} className="mt-5 space-y-4">
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="verify-website-field">Site web</label>
          <input
            id="verify-website-field"
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
            {isEn ? "Email address" : "Adresse e-mail"}
          </label>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isEn ? "name@example.com" : "nom@exemple.com"}
            className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
            {isEn ? "Confirmation code (6 digits)" : "Code de confirmation (6 chiffres)"}
          </label>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={6}
            pattern="\d{6}"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            className="min-h-[54px] w-full rounded-xl border border-slate-300 px-4 text-center font-mono text-2xl font-bold tracking-[0.4em] text-[#0F2A4A]"
          />
        </div>

        <button
          type="submit"
          disabled={verifyLoading || otpCode.length !== 6}
          className="min-h-[52px] w-full rounded-xl bg-[#0D9488] px-5 py-3 text-base font-extrabold text-white hover:bg-[#0F766E] disabled:opacity-60"
        >
          {verifyLoading
            ? isEn
              ? "Verifying..."
              : "Vérification..."
            : isEn
              ? "Verify my email address"
              : "Confirmer mon adresse e-mail"}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={resendLoading}
          onClick={handleResend}
          className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-slate-50 disabled:opacity-60"
        >
          {resendLoading
            ? isEn
              ? "Sending..."
              : "Envoi en cours..."
            : isEn
              ? "Resend a new code"
              : "Renvoyer un nouveau code"}
        </button>
        <Link
          href={localizedHref("account", locale)}
          className="inline-flex min-h-[44px] items-center text-sm font-bold text-[#1D4ED8] hover:underline"
        >
          {isEn ? "Back to sign in →" : "Retourner à la connexion →"}
        </Link>
      </div>
    </div>
  );
}
