"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, FileText, LogOut, Mail, ShieldCheck, Unlock } from "lucide-react";
import { dispatchNavigationStart } from "./navigation-feedback";
import { VISITOR_COUNTRY_OPTIONS } from "@/lib/geo-shared";
import type {
  CountryRecord,
  CvProfileRecord,
  ImmigrationProgramRecord,
  JobApplicationRecord,
  JobRecord,
  OrderRecord,
  PublicUser,
} from "@/types/domain";
import { JobCard } from "./job-card";
import { useLocale } from "./locale-provider";
import { useVisitorCountry } from "./visitor-country-provider";
import { COUNTRY_NAME_EN_BY_SLUG, getLocalizedCountryLabel } from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import { isAdminRole } from "@/lib/roles";

interface AccountPortalClientProps {
  initialUser: PublicUser | null;
  initialCvs: CvProfileRecord[];
  initialOrders: OrderRecord[];
  initialApplications?: JobApplicationRecord[];
  countries: CountryRecord[];
  programs: ImmigrationProgramRecord[];
  jobs: JobRecord[];
}

export function AccountPortalClient({
  initialUser,
  initialCvs,
  initialOrders,
  initialApplications = [],
  countries,
  programs,
  jobs,
}: AccountPortalClientProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const isEn = locale === "en";
  const { visitorCountry } = useVisitorCountry();
  const [user, setUser] = useState(initialUser);
  const [mode, setMode] = useState<"login" | "register">("login");

  // Auth form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [professionInput, setProfessionInput] = useState("");
  const [originInput, setOriginInput] = useState(visitorCountry || "cameroun");
  const originTouchedRef = useRef(false);
  const [targetInput, setTargetInput] = useState(
    visitorCountry === "canada" ? "france" : "canada"
  );
  const targetTouchedRef = useRef(false);
  const [honeypot, setHoneypot] = useState("");
  const formStartedAtRef = useRef<number | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Email OTP verification state
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [unverifiedEmailForResend, setUnverifiedEmailForResend] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [devPreviewOtp, setDevPreviewOtp] = useState<string | null>(null);

  // Profile edit state
  const [editProfession, setEditProfession] = useState(initialUser?.profession || "");
  const [editTarget, setEditTarget] = useState(
    initialUser?.targetCountry || (visitorCountry === "canada" ? "france" : "canada")
  );
  const [editOrigin, setEditOrigin] = useState(
    initialUser?.originCountry || visitorCountry || "cameroun"
  );
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  useEffect(() => {
    if (formStartedAtRef.current === null) {
      formStartedAtRef.current = Date.now();
    }
  }, []);

  useEffect(() => {
    if (!originTouchedRef.current && visitorCountry) {
      setOriginInput(visitorCountry);
    }
    if (!targetTouchedRef.current && visitorCountry === "canada") {
      setTargetInput("france");
    }
  }, [visitorCountry]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setOtpError(null);
    setUnverifiedEmailForResend(null);
    setResendMessage(null);
    setResendError(null);
    setAuthLoading(true);

    try {
      const cleanEmail = email.trim();
      const endpoint = mode === "login" ? "/api/v1/auth/login" : "/api/v1/auth/register";
      const payload =
        mode === "login"
          ? { email: cleanEmail, password }
          : {
              fullName: fullName.trim(),
              email: cleanEmail,
              password,
              profession: professionInput.trim(),
              originCountry: originInput,
              targetCountry: targetInput,
              website: honeypot,
              formStartedAt: formStartedAtRef.current ?? Date.now(),
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!json.success) {
        setAuthError(
          json.error?.message || (isEn ? "Authentication error." : "Erreur d'authentification.")
        );
        if (json.error?.code === "EMAIL_NOT_VERIFIED") {
          setUnverifiedEmailForResend(json.error?.details?.email || cleanEmail.toLowerCase());
        }
        return;
      }

      if (json.data?.requiresEmailVerification) {
        setPendingVerificationEmail(json.data.email || cleanEmail.toLowerCase());
        setOtpCode("");
        setDevPreviewOtp(json.data.devPreviewOtp || null);
        return;
      }

      router.refresh();
      window.location.reload();
    } catch {
      setAuthError(
        isEn
          ? "Connection problem with the server. Please try again."
          : "Problème de connexion avec le serveur. Réessaie dans un instant."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingVerificationEmail) return;

    setOtpError(null);
    setResendMessage(null);
    setResendError(null);
    setOtpLoading(true);

    try {
      const res = await fetch("/api/v1/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: pendingVerificationEmail,
          code: otpCode,
        }),
      });
      const json = await res.json();

      if (!json.success) {
        setOtpError(
          json.error?.message ||
            (isEn ? "Invalid confirmation code." : "Code de confirmation invalide.")
        );
        return;
      }

      router.refresh();
      window.location.reload();
    } catch {
      setOtpError(
        isEn
          ? "Network error while verifying the code."
          : "Erreur réseau lors de la vérification du code."
      );
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResendVerification = async (targetEmail: string, openOtpScreen = false) => {
    setResendLoading(true);
    setResendMessage(null);
    setResendError(null);
    setOtpError(null);

    try {
      const res = await fetch("/api/v1/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, website: honeypot }),
      });
      const json = await res.json();
      if (!json.success) {
        setResendError(
          json.error?.message ||
            (isEn ? "Unable to resend the code." : "Impossible de renvoyer le code.")
        );
        return;
      }
      if (openOtpScreen) {
        setPendingVerificationEmail(targetEmail);
        setOtpCode("");
      }
      setResendMessage(
        isEn
          ? "A new 6-digit code has been sent. Please check your inbox."
          : json.message ||
              "Un nouveau code à 6 chiffres vient d'être envoyé. Vérifiez votre boîte de réception."
      );
      if (json.data?.devPreviewOtp) {
        setDevPreviewOtp(json.data.devPreviewOtp);
      }
    } catch {
      setResendError(
        isEn ? "Network error while resending the code." : "Erreur réseau lors du renvoi du code."
      );
    } finally {
      setResendLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    setUser(null);
    router.refresh();
    window.location.reload();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);
    const res = await fetch("/api/v1/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profession: editProfession,
        targetCountry: editTarget,
        originCountry: editOrigin,
      }),
    });
    const json = await res.json();
    if (json.success && user) {
      setUser({
        ...user,
        profession: editProfession,
        targetCountry: editTarget,
        originCountry: editOrigin,
      });
      setProfileNotice(
        isEn
          ? "Profile saved! Your recommended jobs are now updated."
          : "Profil enregistré ! Les offres recommandées sont mises à jour."
      );
    }
  };

  if (!user && pendingVerificationEmail) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-[#0F766E]">
          <Mail className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
          {isEn
            ? "Enter your 6-digit confirmation code"
            : "Saisis ton code de confirmation à 6 chiffres"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {isEn ? (
            <>
              We sent a 6-digit code to{" "}
              <strong className="text-[#0F2A4A]">{pendingVerificationEmail}</strong>. It remains
              valid for 10 minutes.
            </>
          ) : (
            <>
              Nous avons envoyé un code à 6 chiffres à{" "}
              <strong className="text-[#0F2A4A]">{pendingVerificationEmail}</strong>. Il reste
              valide pendant 10 minutes.
            </>
          )}
        </p>

        {devPreviewOtp && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <p className="font-bold">
              {isEn
                ? "Local preview mode (Gmail SMTP not configured)"
                : "Mode aperçu local (SMTP Gmail non configuré)"}
            </p>
            <p className="mt-1">
              {isEn ? "Generated OTP code for testing: " : "Code OTP généré pour vos tests : "}
              <strong className="font-mono text-base tracking-widest text-[#0F2A4A]">
                {devPreviewOtp}
              </strong>
            </p>
          </div>
        )}

        {otpError && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">
            {otpError}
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

        <form onSubmit={handleVerifyOtpSubmit} className="mt-5 space-y-4">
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
            disabled={otpLoading || otpCode.length !== 6}
            className="min-h-[52px] w-full rounded-xl bg-[#0D9488] px-5 py-3 text-base font-extrabold text-white hover:bg-[#0F766E] disabled:opacity-60"
          >
            {otpLoading
              ? isEn
                ? "Verifying..."
                : "Vérification..."
              : isEn
                ? "Confirm my account"
                : "Confirmer mon compte"}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={resendLoading}
            onClick={() => handleResendVerification(pendingVerificationEmail)}
            className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-slate-50 disabled:opacity-60"
          >
            {resendLoading
              ? isEn
                ? "Sending..."
                : "Envoi en cours..."
              : isEn
                ? "Resend a new code"
                : "Renvoyer un nouveau code"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPendingVerificationEmail(null);
              setOtpCode("");
              setOtpError(null);
              setDevPreviewOtp(null);
              setResendMessage(null);
              setResendError(null);
              setMode("login");
            }}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            {isEn ? "Back to sign in" : "Retour à la connexion"}
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setAuthError(null);
              setUnverifiedEmailForResend(null);
              setResendMessage(null);
              setResendError(null);
              setDevPreviewOtp(null);
            }}
            className={`min-h-[48px] rounded-xl text-sm font-bold transition ${
              mode === "login" ? "bg-[#0F2A4A] text-white" : "text-slate-700"
            }`}
          >
            {isEn ? "Sign in" : "Me connecter"}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              if (formStartedAtRef.current === null) {
                formStartedAtRef.current = Date.now();
              }
              setAuthError(null);
              setUnverifiedEmailForResend(null);
              setResendMessage(null);
              setResendError(null);
              setDevPreviewOtp(null);
            }}
            className={`min-h-[48px] rounded-xl text-sm font-bold transition ${
              mode === "register" ? "bg-[#0F2A4A] text-white" : "text-slate-700"
            }`}
          >
            {isEn ? "Create account" : "Créer mon compte"}
          </button>
        </div>

        <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
          {mode === "login"
            ? isEn
              ? "Access my candidate portal"
              : "Accéder à mon espace candidat"
            : isEn
              ? "Create a free account"
              : "Créer un compte gratuit"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {mode === "login"
            ? isEn
              ? "Access your tailored resumes, recommended jobs, and immigration progress."
              : "Retrouve tes CV, tes offres recommandées et l'avancement de tes procédures."
            : isEn
              ? "Save your resumes, job applications, and guided checklists once you confirm your 6-digit email code."
              : "Enregistre tes CV, candidatures et procédures guidées après validation par code à 6 chiffres."}
        </p>

        {authError && (
          <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">
            <p>{authError}</p>
            {unverifiedEmailForResend && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingVerificationEmail(unverifiedEmailForResend);
                    setOtpCode("");
                    setAuthError(null);
                  }}
                  className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0D9488] px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-[#0F766E]"
                >
                  {isEn ? "Enter my 6-digit code" : "Saisir mon code à 6 chiffres"}
                </button>
                <button
                  type="button"
                  disabled={resendLoading}
                  onClick={() => handleResendVerification(unverifiedEmailForResend, true)}
                  className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0F2A4A] px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
                >
                  {resendLoading
                    ? isEn
                      ? "Sending..."
                      : "Envoi en cours..."
                    : isEn
                      ? "Resend a new code"
                      : "Renvoyer un nouveau code"}
                </button>
              </div>
            )}
          </div>
        )}

        {resendMessage && (
          <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
            {resendMessage}
          </p>
        )}
        {resendError && (
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">
            {resendError}
          </p>
        )}

        <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
          {mode === "register" && (
            <>
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="nichot-website-field">{isEn ? "Website" : "Site web"}</label>
                <input
                  id="nichot-website-field"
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
                  {isEn ? "Your full name" : "Ton nom complet"}
                </label>
                <input
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isEn ? "e.g. Samuel Ndongo" : "Ex : Samuel Ndongo"}
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                    {isEn ? "Current country" : "Pays actuel"}
                  </label>
                  <select
                    value={originInput}
                    onChange={(e) => {
                      originTouchedRef.current = true;
                      setOriginInput(e.target.value);
                    }}
                    className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    {VISITOR_COUNTRY_OPTIONS.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.flagEmoji} {getLocalizedCountryLabel(c, locale)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                    {isEn ? "Target country" : "Pays souhaité"}
                  </label>
                  <select
                    value={targetInput}
                    onChange={(e) => {
                      targetTouchedRef.current = true;
                      setTargetInput(e.target.value);
                    }}
                    className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    {countries.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.flagEmoji}{" "}
                        {isEn ? COUNTRY_NAME_EN_BY_SLUG[c.slug] ?? c.name : c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                  {isEn ? "Primary profession" : "Ton métier principal"}
                </label>
                <input
                  type="text"
                  value={professionInput}
                  onChange={(e) => setProfessionInput(e.target.value)}
                  placeholder={
                    isEn
                      ? "e.g. Software Developer, Nurse, Logistics, Accountant"
                      : "Ex : Développeur, Infirmier, Logistique, Comptable"
                  }
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
                />
              </div>
            </>
          )}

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
              {isEn ? "Password" : "Mot de passe"}
            </label>
            <input
              type="password"
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              required
              minLength={mode === "register" ? 8 : 6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                isEn ? "Minimum 8 characters on sign up" : "Minimum 8 caractères à l'inscription"
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="min-h-[54px] w-full rounded-xl bg-[#0D9488] px-5 py-3 text-base font-extrabold text-white hover:bg-[#0F766E] disabled:opacity-60"
          >
            {authLoading
              ? isEn
                ? "Please wait..."
                : "Patiente un instant..."
              : mode === "login"
                ? isEn
                  ? "Sign in"
                  : "Me connecter"
                : isEn
                  ? "Create my free account"
                  : "Créer mon compte gratuit"}
          </button>
        </form>
      </div>
    );
  }

  // Recommended jobs based on profile (target country + local origin + profession keywords)
  const profTokens = editProfession
    .toLowerCase()
    .split(/[\s,;]+/)
    .filter((t) => t.length >= 3);

  const recommendedJobs = jobs
    .filter(
      (j) =>
        j.countrySlug === editTarget ||
        (j.countrySlug === editOrigin && j.jobScope === "local") ||
        profTokens.some((tok) =>
          [j.title, j.sector, ...j.keywords].join(" ").toLowerCase().includes(tok)
        )
    )
    .slice(0, 6);

  const unlockedPrograms = programs.filter(
    (p) =>
      isAdminRole(user.role) ||
      user.hasAllAccessPass ||
      user.unlockedProgramSlugs.includes(p.slug)
  );

  return (
    <div className="space-y-10">
      {/* User Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <p className="text-xs font-bold uppercase text-[#0F766E]">
            {isEn ? "My Personal Portal" : "Mon espace personnel"}
          </p>
          <h1 className="font-display text-2xl font-extrabold text-[#0F2A4A] sm:text-3xl">
            {isEn ? `Hello, ${user.fullName}` : `Bonjour ${user.fullName}`}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user.email} ·{" "}
            {isEn ? "Available resume credits: " : "Crédits CV disponibles : "}
            <strong className="text-[#0F2A4A]">{user.cvCredits}</strong>
            {user.hasAllAccessPass &&
              (isEn ? " · Horizon All-Access Pass active" : " · Pass Horizon Tout-Accès actif")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isAdminRole(user.role) && (
            <a
              href={localizedHref("admin", locale)}
              onClick={() => dispatchNavigationStart()}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? "Open Admin Panel" : "Ouvrir Panneau Admin"}</span>
            </a>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{isEn ? "Sign out" : "Me déconnecter"}</span>
          </button>
        </div>
      </section>

      {/* Profile & Targeting */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
          {isEn
            ? "My profile for matching local and international job offers"
            : "Mon profil pour filtrer les offres locales et internationales"}
        </h2>
        <form onSubmit={handleSaveProfile} className="mt-4 grid gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {isEn ? "My profession" : "Mon métier"}
            </label>
            <input
              type="text"
              value={editProfession}
              onChange={(e) => setEditProfession(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {isEn ? "Current country (local jobs)" : "Pays actuel (offres locales)"}
            </label>
            <select
              value={editOrigin}
              onChange={(e) => setEditOrigin(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
            >
              {VISITOR_COUNTRY_OPTIONS.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.flagEmoji} {getLocalizedCountryLabel(c, locale)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {isEn ? "Target country (international)" : "Pays visé (international)"}
            </label>
            <select
              value={editTarget}
              onChange={(e) => setEditTarget(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
            >
              {countries.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.flagEmoji} {isEn ? COUNTRY_NAME_EN_BY_SLUG[c.slug] ?? c.name : c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="min-h-[48px] w-full rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-bold text-white hover:bg-[#1E3A5F]"
            >
              {isEn ? "Update my profile" : "Mettre à jour mon profil"}
            </button>
          </div>
        </form>
        {profileNotice && (
          <p className="mt-3 text-xs font-bold text-emerald-700">{profileNotice}</p>
        )}
      </section>

      {/* Recommended Jobs */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
            <Briefcase className="h-5 w-5 text-[#0D9488]" aria-hidden="true" />
            <span>
              {isEn
                ? `Jobs matching your profile (${recommendedJobs.length})`
                : `Offres qui correspondent à ton profil (${recommendedJobs.length})`}
            </span>
          </h2>
          <Link
            href={localizedHref("jobs", locale)}
            className="text-sm font-bold text-[#1D4ED8] hover:underline"
          >
            {isEn ? "All job offers →" : "Toutes les offres →"}
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {recommendedJobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      </section>

      {/* Sent Job Applications */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#0F2A4A]">
            <Mail className="h-5 w-5 text-[#0D9488]" aria-hidden="true" />
            <span>
              {isEn
                ? `My sent applications (${initialApplications.length})`
                : `Mes candidatures envoyées (${initialApplications.length})`}
            </span>
          </h2>
          <Link
            href={localizedHref("jobs", locale)}
            className="text-sm font-bold text-[#1D4ED8] hover:underline"
          >
            {isEn ? "Browse jobs ->" : "Voir les offres ->"}
          </Link>
        </div>

        <div className="mt-4 space-y-3">
          {initialApplications.length === 0 ? (
            <p className="text-sm text-slate-600">
              {isEn
                ? "You have not sent an application from Nichot yet. Open any job offer to apply directly by email and receive replies in your inbox."
                : "Tu n'as pas encore envoyé de candidature depuis Nichot. Clique sur une offre pour postuler directement par e-mail et recevoir les réponses dans ta boîte."}
            </p>
          ) : (
            initialApplications.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4"
              >
                <div>
                  <Link
                    href={localizedHref("jobDetail", locale, { slug: app.jobSlug })}
                    className="font-display text-base font-bold text-[#0F2A4A] hover:underline"
                  >
                    {app.jobTitle}
                  </Link>
                  <p className="mt-0.5 text-xs font-semibold text-slate-600">
                    {app.company} · {isEn ? "Sent to" : "Envoyée à"} {app.recipientEmail}
                  </p>
                  <p className="mt-0.5 text-xs text-[#0F766E]">
                    {isEn ? "Replies sent to:" : "Réponses reçues sur :"} {app.candidateEmail}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                    {isEn ? "Sent by email" : "Envoyée par e-mail"}
                  </span>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(app.createdAt).toLocaleDateString(isEn ? "en-US" : "fr-FR")}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Unlocked Procedures & CVs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#0F2A4A]">
            <Unlock className="h-5 w-5 text-[#0D9488]" aria-hidden="true" />
            <span>
              {isEn
                ? `My guided procedures (${unlockedPrograms.length})`
                : `Mes procédures guidées (${unlockedPrograms.length})`}
            </span>
          </h2>
          <div className="mt-4 space-y-2.5">
            {unlockedPrograms.length === 0 ? (
              <p className="text-sm text-slate-600">
                {isEn ? "No procedures unlocked yet. " : "Aucune procédure débloquée pour le moment. "}
                <Link
                  href={localizedHref("countries", locale)}
                  className="font-bold text-[#1D4ED8] underline"
                >
                  {isEn ? "Choose a country" : "Choisir un pays"}
                </Link>
              </p>
            ) : (
              unlockedPrograms.map((p) => (
                <Link
                  key={p.id}
                  href={localizedHref("programDetail", locale, {
                    slug: p.countrySlug,
                    programSlug: p.slug,
                  })}
                  className="block rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5 text-sm font-bold text-[#0F2A4A] hover:border-[#0D9488]"
                >
                  {p.name} ({p.countrySlug.toUpperCase()}) →
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#0F2A4A]">
              <FileText className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {isEn
                  ? `My generated resumes (${initialCvs.length})`
                  : `Mes CV générés (${initialCvs.length})`}
              </span>
            </h2>
            <Link
              href={localizedHref("cvStudio", locale)}
              className="rounded-xl bg-[#0D9488] px-3 py-1.5 text-xs font-bold text-white"
            >
              {isEn ? "+ New Resume" : "+ Nouveau CV"}
            </Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {initialCvs.length === 0 ? (
              <p className="text-sm text-slate-600">
                {isEn
                  ? "You have not saved any tailored resumes in your portal yet."
                  : "Tu n'as pas encore enregistré de CV dans ton espace."}
              </p>
            ) : (
              initialCvs.map((cv) => (
                <div
                  key={cv.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAF9F6] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0F2A4A]">{cv.title}</p>
                    <p className="text-slate-500">
                      {isEn ? "Format" : "Format"} {cv.standardCountry} ·{" "}
                      {isEn ? "ATS Score" : "Score ATS"} {cv.atsScore} %
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {cv.isPaidExport && (
                      <a
                        href={`/api/v1/cv/pdf?cvId=${encodeURIComponent(cv.id)}`}
                        className="rounded-lg bg-[#0D9488] px-2.5 py-1.5 font-bold text-white hover:bg-[#0F766E]"
                      >
                        PDF
                      </a>
                    )}
                    <Link
                      href={`${localizedHref("cvStudio", locale)}?cvId=${encodeURIComponent(
                        cv.id
                      )}&standard=${cv.standardCountry}${
                        cv.targetJobId ? `&jobId=${cv.targetJobId}` : ""
                      }`}
                      className="font-bold text-[#1D4ED8] hover:underline"
                    >
                      {isEn ? "Open" : "Ouvrir"}
                    </Link>
                  </div>
                </div>
              ))
            )}

            {initialOrders.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase text-slate-500">
                  {isEn ? "My purchases" : "Mes achats"}
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                  {initialOrders.map((o) => (
                    <li key={o.id}>
                      {o.status === "paid" ? "✓" : o.status === "pending" ? "…" : "✕"}{" "}
                      {o.referenceCode} · {o.productType} (
                      {o.currency === "XAF"
                        ? `${o.amountXaf.toLocaleString(isEn ? "en-US" : "fr-FR")} FCFA`
                        : `${o.amountEur} € · ${o.currency}`}
                      )
                      {o.status !== "paid" && (
                        <span className="ml-1.5 font-semibold text-slate-500">
                          [{o.status === "pending" ? (isEn ? "Pending" : "En attente") : (isEn ? "Failed" : "Échoué")}]
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
