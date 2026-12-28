"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Lock, Mail, ShieldCheck, User, X } from "lucide-react";
import { useLocale } from "./locale-provider";

export interface AuthenticatedUserSummary {
  id: string;
  email: string;
  fullName: string;
  role: string;
  cvCredits?: number;
  hasAllAccessPass?: boolean;
}

interface QuickAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultEmail?: string;
  defaultFullName?: string;
  initialMode?: "login" | "register";
  reasonBanner?: string | null;
  onAuthenticated?: (user: AuthenticatedUserSummary) => void;
}

export function QuickAuthModal(props: QuickAuthModalProps) {
  if (!props.isOpen) return null;
  return <QuickAuthModalContent {...props} />;
}

function QuickAuthModalContent({
  onClose,
  defaultEmail = "",
  defaultFullName = "",
  initialMode = "login",
  reasonBanner,
  onAuthenticated,
}: QuickAuthModalProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const router = useRouter();
  const titleId = useId();
  const formStartedAtRef = useRef<number>(0);

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [fullName, setFullName] = useState(defaultFullName);
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pendingOtpEmail, setPendingOtpEmail] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [devPreviewOtp, setDevPreviewOtp] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  useEffect(() => {
    formStartedAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [loading, onClose]);

  const finishSuccess = (userData: AuthenticatedUserSummary) => {
    setPendingOtpEmail(null);
    setPassword("");
    onAuthenticated?.(userData);
    router.refresh();
    onClose();
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResendMessage(null);
    setLoading(true);

    try {
      const cleanEmail = email.trim();
      const endpoint =
        mode === "login" ? "/api/v1/auth/login" : "/api/v1/auth/register";
      const payload =
        mode === "login"
          ? { email: cleanEmail, password }
          : {
              fullName: fullName.trim() || cleanEmail.split("@")[0] || "Candidat",
              email: cleanEmail,
              password,
              formStartedAt: formStartedAtRef.current,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!json.success) {
        setError(
          json.error?.message ||
            (isEn ? "Authentication failed." : "Échec de l'authentification.")
        );
        if (json.error?.code === "EMAIL_NOT_VERIFIED") {
          setPendingOtpEmail(json.error?.details?.email || cleanEmail.toLowerCase());
        }
        return;
      }

      if (json.data?.requiresEmailVerification) {
        setPendingOtpEmail(json.data.email || cleanEmail.toLowerCase());
        setOtpCode("");
        setDevPreviewOtp(json.data.devPreviewOtp || null);
        return;
      }

      finishSuccess({
        id: json.data.id,
        email: json.data.email,
        fullName: json.data.fullName,
        role: json.data.role,
        cvCredits: json.data.cvCredits,
        hasAllAccessPass: json.data.hasAllAccessPass,
      });
    } catch {
      setError(
        isEn
          ? "Network error. Please try again."
          : "Erreur réseau. Réessaie dans un instant."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingOtpEmail) return;
    setError(null);
    setResendMessage(null);
    setLoading(true);

    try {
      const res = await fetch("/api/v1/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: pendingOtpEmail,
          code: otpCode.trim(),
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(
          json.error?.message ||
            (isEn ? "Invalid confirmation code." : "Code de confirmation invalide.")
        );
        return;
      }

      const u = json.data?.user ?? json.data;
      finishSuccess({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        cvCredits: u.cvCredits,
        hasAllAccessPass: u.hasAllAccessPass,
      });
    } catch {
      setError(
        isEn
          ? "Network error while verifying code."
          : "Erreur réseau lors de la vérification du code."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!pendingOtpEmail) return;
    setLoading(true);
    setError(null);
    setResendMessage(null);
    try {
      const res = await fetch("/api/v1/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pendingOtpEmail }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(
          json.error?.message ||
            (isEn ? "Unable to resend code." : "Impossible de renvoyer le code.")
        );
        return;
      }
      if (json.data?.devPreviewOtp) {
        setDevPreviewOtp(json.data.devPreviewOtp);
      }
      setResendMessage(
        isEn
          ? "A new 6-digit code was sent."
          : "Un nouveau code à 6 chiffres vient d'être envoyé."
      );
    } catch {
      setError(isEn ? "Network error." : "Erreur réseau.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="no-print fixed inset-0 z-[75] flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-extrabold text-[#0F766E]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isEn ? "Optional sync" : "Synchronisation optionnelle"}
            </span>
            <h2
              id={titleId}
              className="mt-2 font-display text-xl font-extrabold text-[#0F2A4A] sm:text-2xl"
            >
              {pendingOtpEmail
                ? isEn
                  ? "Confirm your email"
                  : "Confirme ton e-mail"
                : mode === "login"
                  ? isEn
                    ? "Sign in to your space"
                    : "Connexion à ton espace"
                  : isEn
                    ? "Create a free account"
                    : "Créer un compte rapide"}
            </h2>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label={isEn ? "Close" : "Fermer"}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          {reasonBanner ||
            (isEn
              ? "Guest purchases remain saved in this browser, or sign in here to keep your resumes, credits, and PDF receipts across any device without losing your current draft."
              : "Tu peux acheter sans compte sur ce navigateur. Connecte-toi ou crée un compte ici pour retrouver tes CV débloqués, reçus PDF et crédits sur tous tes appareils, sans perdre ta saisie en cours.")}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-900"
          >
            {error}
          </div>
        )}

        {resendMessage && (
          <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900">
            {resendMessage}
          </p>
        )}

        {pendingOtpEmail ? (
          <form onSubmit={handleOtpSubmit} className="mt-4 space-y-3">
            <p className="text-xs text-slate-700">
              {isEn
                ? `Enter the 6-digit code sent to ${pendingOtpEmail}:`
                : `Entre le code à 6 chiffres envoyé à ${pendingOtpEmail} :`}
            </p>
            {devPreviewOtp && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                {isEn ? "Test OTP code: " : "Code OTP de test : "}
                <strong className="font-mono text-sm tracking-widest">{devPreviewOtp}</strong>
              </div>
            )}
            <input
              type="text"
              inputMode="numeric"
              required
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="123456"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-4 text-center font-mono text-lg font-bold tracking-widest"
            />
            <button
              type="submit"
              disabled={loading}
              className="min-h-[50px] w-full rounded-xl bg-[#0D9488] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#0F766E] disabled:opacity-60"
            >
              {loading
                ? isEn
                  ? "Verifying..."
                  : "Vérification..."
                : isEn
                  ? "Confirm and link my resumes"
                  : "Valider et relier mes CV"}
            </button>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={loading}
                className="font-bold text-[#1D4ED8] hover:underline"
              >
                {isEn ? "Resend code" : "Renvoyer le code"}
              </button>
              <button
                type="button"
                onClick={() => setPendingOtpEmail(null)}
                className="font-semibold text-slate-600 hover:underline"
              >
                {isEn ? "Back" : "Retour"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-extrabold transition ${
                  mode === "login"
                    ? "bg-white text-[#0F2A4A] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {isEn ? "Sign in" : "Me connecter"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-extrabold transition ${
                  mode === "register"
                    ? "bg-white text-[#0F2A4A] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {isEn ? "Create account" : "Créer un compte"}
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
              {mode === "register" && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                    <User className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                    {isEn ? "Full name" : "Nom complet"}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isEn ? "e.g. Samuel Ndongo" : "Ex : Samuel Ndongo"}
                    className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                  <Mail className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                  {isEn ? "Email address" : "Adresse e-mail"}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isEn ? "name@example.com" : "nom@exemple.com"}
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                  <Lock className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                  {isEn ? "Password" : "Mot de passe"}
                </label>
                <input
                  type="password"
                  required
                  minLength={mode === "register" ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    isEn ? "Minimum 8 characters on sign up" : "Minimum 8 caractères à l'inscription"
                  }
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {loading
                    ? isEn
                      ? "Please wait..."
                      : "Connexion en cours..."
                    : mode === "login"
                      ? isEn
                        ? "Sign in & keep my CV"
                        : "Me connecter et conserver mon CV"
                      : isEn
                        ? "Create account & sync CV"
                        : "Créer mon compte et synchroniser"}
                </span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
