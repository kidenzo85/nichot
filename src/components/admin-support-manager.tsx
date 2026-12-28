"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Phone,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";
import { useLocale } from "./locale-provider";
import { WhatsAppLogoIcon } from "./whatsapp-support-widget";
import {
  WHATSAPP_COUNTRY_CODE_PRESETS,
  buildWhatsAppUrl,
  formatWhatsAppPhoneDisplay,
  normalizeSupportSettings,
  validateWhatsAppPhone,
} from "@/lib/support-config";
import type { SupportSettingsRecord } from "@/types/domain";

interface AdminSupportManagerProps {
  initialSupport: SupportSettingsRecord;
  onUpdated?: (next: SupportSettingsRecord) => void;
}

export function AdminSupportManager({
  initialSupport,
  onUpdated,
}: AdminSupportManagerProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const isEn = locale === "en";

  const normalizedInitial = useMemo(
    () => normalizeSupportSettings(initialSupport),
    [initialSupport]
  );

  const [savedSupport, setSavedSupport] = useState<SupportSettingsRecord>(normalizedInitial);
  const [whatsappEnabled, setWhatsappEnabled] = useState<boolean>(
    normalizedInitial.whatsappEnabled
  );
  const [whatsappPhone, setWhatsappPhone] = useState<string>(normalizedInitial.whatsappPhone);
  const [supportTeamNameFr, setSupportTeamNameFr] = useState<string>(
    normalizedInitial.supportTeamNameFr
  );
  const [supportTeamNameEn, setSupportTeamNameEn] = useState<string>(
    normalizedInitial.supportTeamNameEn
  );
  const [responseTimeLabelFr, setResponseTimeLabelFr] = useState<string>(
    normalizedInitial.responseTimeLabelFr
  );
  const [responseTimeLabelEn, setResponseTimeLabelEn] = useState<string>(
    normalizedInitial.responseTimeLabelEn
  );
  const [welcomeMessageFr, setWelcomeMessageFr] = useState<string>(
    normalizedInitial.welcomeMessageFr
  );
  const [welcomeMessageEn, setWelcomeMessageEn] = useState<string>(
    normalizedInitial.welcomeMessageEn
  );
  const [defaultPrefillFr, setDefaultPrefillFr] = useState<string>(
    normalizedInitial.defaultPrefillFr
  );
  const [defaultPrefillEn, setDefaultPrefillEn] = useState<string>(
    normalizedInitial.defaultPrefillEn
  );

  const [copyLang, setCopyLang] = useState<"fr" | "en">(locale);
  const [previewLang, setPreviewLang] = useState<"fr" | "en">(locale);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const phoneValidation = useMemo(
    () => validateWhatsAppPhone(whatsappPhone),
    [whatsappPhone]
  );

  const formattedDisplayPhone = useMemo(
    () => (phoneValidation.valid ? formatWhatsAppPhoneDisplay(phoneValidation.normalized) : ""),
    [phoneValidation]
  );

  const previewPrefill = previewLang === "en" ? defaultPrefillEn : defaultPrefillFr;
  const previewTestUrl = useMemo(
    () =>
      phoneValidation.valid
        ? buildWhatsAppUrl(phoneValidation.normalized, previewPrefill)
        : null,
    [phoneValidation, previewPrefill]
  );

  const willBeVisiblePublicly = whatsappEnabled && phoneValidation.valid;

  const handleApplyCountryPrefix = (code: string) => {
    const trimmed = whatsappPhone.trim();
    if (!trimmed) {
      setWhatsappPhone(`${code} `);
      return;
    }
    // Remplace uniquement si le champ contient déjà un simple indicatif court
    if (/^\+\d{1,4}\s*$/.test(trimmed)) {
      setWhatsappPhone(`${code} `);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (whatsappEnabled && !phoneValidation.valid) {
      setNotice({
        type: "error",
        text: isEn
          ? phoneValidation.errorEn ||
            "Please enter a valid international WhatsApp number before enabling the button."
          : phoneValidation.errorFr ||
            "Saisis un numéro WhatsApp international valide avant d'activer le bouton.",
      });
      return;
    }

    if (whatsappPhone.trim() && !phoneValidation.valid) {
      setNotice({
        type: "error",
        text: isEn
          ? phoneValidation.errorEn || "Invalid international WhatsApp phone number."
          : phoneValidation.errorFr || "Numéro WhatsApp international invalide.",
      });
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/v1/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_support",
          whatsappEnabled,
          whatsappPhone: whatsappPhone.trim() ? phoneValidation.normalized : "",
          supportTeamNameFr,
          supportTeamNameEn,
          responseTimeLabelFr,
          responseTimeLabelEn,
          welcomeMessageFr,
          welcomeMessageEn,
          defaultPrefillFr,
          defaultPrefillEn,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setNotice({
          type: "error",
          text:
            json.error?.message ||
            (isEn
              ? "Unable to save WhatsApp support configuration."
              : "Impossible d'enregistrer la configuration WhatsApp."),
        });
        return;
      }

      const updated = normalizeSupportSettings(json.data.support);
      setSavedSupport(updated);
      setWhatsappEnabled(updated.whatsappEnabled);
      setWhatsappPhone(updated.whatsappPhone);
      setSupportTeamNameFr(updated.supportTeamNameFr);
      setSupportTeamNameEn(updated.supportTeamNameEn);
      setResponseTimeLabelFr(updated.responseTimeLabelFr);
      setResponseTimeLabelEn(updated.responseTimeLabelEn);
      setWelcomeMessageFr(updated.welcomeMessageFr);
      setWelcomeMessageEn(updated.welcomeMessageEn);
      setDefaultPrefillFr(updated.defaultPrefillFr);
      setDefaultPrefillEn(updated.defaultPrefillEn);
      onUpdated?.(updated);

      setNotice({
        type: "success",
        text:
          json.message ||
          (isEn
            ? "WhatsApp support configuration saved and applied immediately."
            : "Configuration du support WhatsApp enregistrée et appliquée immédiatement."),
      });
      router.refresh();
    } catch {
      setNotice({
        type: "error",
        text: isEn
          ? "Network error while saving support settings."
          : "Erreur réseau lors de la sauvegarde.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleResetTexts = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_defaults",
          keepPhone: true,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setNotice({
          type: "error",
          text:
            json.error?.message ||
            (isEn ? "Unable to reset default texts." : "Impossible de réinitialiser les textes."),
        });
        return;
      }
      const updated = normalizeSupportSettings(json.data.support);
      setSavedSupport(updated);
      setWhatsappEnabled(updated.whatsappEnabled);
      setWhatsappPhone(updated.whatsappPhone);
      setSupportTeamNameFr(updated.supportTeamNameFr);
      setSupportTeamNameEn(updated.supportTeamNameEn);
      setResponseTimeLabelFr(updated.responseTimeLabelFr);
      setResponseTimeLabelEn(updated.responseTimeLabelEn);
      setWelcomeMessageFr(updated.welcomeMessageFr);
      setWelcomeMessageEn(updated.welcomeMessageEn);
      setDefaultPrefillFr(updated.defaultPrefillFr);
      setDefaultPrefillEn(updated.defaultPrefillEn);
      onUpdated?.(updated);

      setNotice({
        type: "success",
        text:
          json.message ||
          (isEn
            ? "Default support texts restored while preserving your WhatsApp number."
            : "Textes par défaut restaurés tout en conservant ton numéro WhatsApp."),
      });
      router.refresh();
    } catch {
      setNotice({
        type: "error",
        text: isEn ? "Network error while resetting texts." : "Erreur réseau lors de la réinitialisation.",
      });
    } finally {
      setBusy(false);
    }
  };

  const previewTeamName =
    previewLang === "en"
      ? supportTeamNameEn.trim() || "Nichot Support"
      : supportTeamNameFr.trim() || "Support Nichot";
  const previewResponseTime =
    previewLang === "en"
      ? responseTimeLabelEn.trim() || "Fast reply (Mon-Sat, 8am-8pm)"
      : responseTimeLabelFr.trim() || "Réponse rapide (Lun-Sam, 8h-20h)";
  const previewWelcome =
    previewLang === "en"
      ? welcomeMessageEn.trim() || "Need help? Message our team directly on WhatsApp."
      : welcomeMessageFr.trim() || "Besoin d'aide ? Écris-nous directement sur WhatsApp.";

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Colonne gauche : Formulaire de configuration */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#25D366]/15 text-[#15803D]">
                <WhatsAppLogoIcon className="h-5 w-5" />
              </span>
              <h2 className="font-display text-xl font-extrabold text-[#0F2A4A]">
                {isEn ? "Persistent WhatsApp Support" : "Support WhatsApp persistant"}
              </h2>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              {isEn
                ? "Configure the official WhatsApp number and bilingual welcome texts displayed in the floating bottom-right support button across all public pages."
                : "Configure le numéro WhatsApp officiel et les textes bilingues affichés dans le bouton de support persistant en bas à droite sur toutes les pages publiques."}
            </p>
          </div>

          <span
            data-testid="admin-support-status-badge"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              savedSupport.whatsappEnabled && validateWhatsAppPhone(savedSupport.whatsappPhone).valid
                ? "bg-emerald-100 text-emerald-900"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                savedSupport.whatsappEnabled && validateWhatsAppPhone(savedSupport.whatsappPhone).valid
                  ? "bg-emerald-600"
                  : "bg-amber-500"
              }`}
              aria-hidden="true"
            />
            {savedSupport.whatsappEnabled && validateWhatsAppPhone(savedSupport.whatsappPhone).valid
              ? isEn
                ? "Active on site"
                : "Actif sur le site"
              : isEn
                ? "Hidden on site"
                : "Masqué sur le site"}
          </span>
        </div>

        {notice && (
          <div
            role="status"
            className={`mb-5 flex items-start gap-2.5 rounded-2xl border p-3.5 text-sm font-semibold ${
              notice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            {notice.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Interrupteur d'activation */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#0F2A4A]">
                {isEn ? "Show persistent WhatsApp button" : "Afficher le bouton WhatsApp persistant"}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {isEn
                  ? "Displays the bottom-right floating support widget on all public FR & EN pages (automatically hidden on admin and print views)."
                  : "Affiche le bouton flottant en bas à droite sur tout le site public FR et EN (masqué automatiquement en administration et à l'impression PDF)."}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={whatsappEnabled}
              aria-label={
                isEn
                  ? "Enable WhatsApp support button"
                  : "Activer le bouton de support WhatsApp"
              }
              onClick={() => setWhatsappEnabled((prev) => !prev)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                whatsappEnabled ? "bg-[#15803D]" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  whatsappEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Numéro de téléphone WhatsApp */}
          <div>
            <label
              htmlFor="admin-whatsapp-phone"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-[#0F2A4A]"
            >
              <Phone className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
              <span>
                {isEn
                  ? "Official WhatsApp Phone Number (international format)"
                  : "Numéro de téléphone WhatsApp officiel (format international)"}
              </span>
            </label>
            <input
              id="admin-whatsapp-phone"
              type="tel"
              inputMode="tel"
              dir="ltr"
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              placeholder="+237 6 90 00 00 00"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 font-mono text-sm font-semibold text-[#0F2A4A] placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none"
            />

            {/* Préfixes pays rapides */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500">
                {isEn ? "Quick codes:" : "Indicatifs rapides :"}
              </span>
              {WHATSAPP_COUNTRY_CODE_PRESETS.map((preset) => (
                <button
                  key={preset.code}
                  type="button"
                  onClick={() => handleApplyCountryPrefix(preset.code)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 transition hover:border-[#0D9488] hover:bg-teal-50 hover:text-[#0F2A4A]"
                >
                  <span aria-hidden="true">{preset.flag}</span>
                  <span>{preset.code}</span>
                </button>
              ))}
            </div>

            {/* Feedback de validation en temps réel */}
            {whatsappPhone.trim() ? (
              phoneValidation.valid ? (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs">
                  <span className="font-semibold text-emerald-900">
                    {isEn ? "Formatted number:" : "Numéro formaté :"} {formattedDisplayPhone}
                  </span>
                  <span className="font-mono text-[11px] text-emerald-800" dir="ltr">
                    wa.me/{phoneValidation.digits}
                  </span>
                </div>
              ) : (
                <p className="mt-2 text-xs font-semibold text-rose-700">
                  {isEn ? phoneValidation.errorEn : phoneValidation.errorFr}
                </p>
              )
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                {isEn
                  ? "Include country code without leading 0 (e.g. +237690000000, +33612345678, +15145550199)."
                  : "Indique l'indicatif pays sans le 0 initial (ex : +237690000000, +33612345678, +15145550199)."}
              </p>
            )}
          </div>

          {/* Personnalisation bilingue FR / EN */}
          <div className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-[#0F2A4A]">
                {isEn ? "Bilingual widget texts" : "Textes bilingues du widget"}
              </p>
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setCopyLang("fr")}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                    copyLang === "fr"
                      ? "bg-[#0F2A4A] text-white"
                      : "text-slate-600 hover:text-[#0F2A4A]"
                  }`}
                >
                  Français (FR)
                </button>
                <button
                  type="button"
                  onClick={() => setCopyLang("en")}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                    copyLang === "en"
                      ? "bg-[#0F2A4A] text-white"
                      : "text-slate-600 hover:text-[#0F2A4A]"
                  }`}
                >
                  English (EN)
                </button>
              </div>
            </div>

            {copyLang === "fr" ? (
              <div className="space-y-3.5">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="support-team-fr"
                      className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                    >
                      Nom affiché (FR)
                    </label>
                    <input
                      id="support-team-fr"
                      type="text"
                      maxLength={80}
                      value={supportTeamNameFr}
                      onChange={(e) => setSupportTeamNameFr(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="support-hours-fr"
                      className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                    >
                      Horaires / Réactivité (FR)
                    </label>
                    <input
                      id="support-hours-fr"
                      type="text"
                      maxLength={90}
                      value={responseTimeLabelFr}
                      onChange={(e) => setResponseTimeLabelFr(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="support-welcome-fr"
                    className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                  >
                    Message d&apos;accueil dans la bulle (FR)
                  </label>
                  <textarea
                    id="support-welcome-fr"
                    rows={2}
                    maxLength={320}
                    value={welcomeMessageFr}
                    onChange={(e) => setWelcomeMessageFr(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="support-prefill-fr"
                    className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                  >
                    Message pré-rempli WhatsApp (FR)
                  </label>
                  <input
                    id="support-prefill-fr"
                    type="text"
                    maxLength={240}
                    value={defaultPrefillFr}
                    onChange={(e) => setDefaultPrefillFr(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="support-team-en"
                      className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                    >
                      Display Name (EN)
                    </label>
                    <input
                      id="support-team-en"
                      type="text"
                      maxLength={80}
                      value={supportTeamNameEn}
                      onChange={(e) => setSupportTeamNameEn(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="support-hours-en"
                      className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                    >
                      Availability / Reply Time (EN)
                    </label>
                    <input
                      id="support-hours-en"
                      type="text"
                      maxLength={90}
                      value={responseTimeLabelEn}
                      onChange={(e) => setResponseTimeLabelEn(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="support-welcome-en"
                    className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                  >
                    Welcome Bubble Message (EN)
                  </label>
                  <textarea
                    id="support-welcome-en"
                    rows={2}
                    maxLength={320}
                    value={welcomeMessageEn}
                    onChange={(e) => setWelcomeMessageEn(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="support-prefill-en"
                    className="mb-1 block text-xs font-bold text-[#0F2A4A]"
                  >
                    Default Prefilled WhatsApp Message (EN)
                  </label>
                  <input
                    id="support-prefill-en"
                    type="text"
                    maxLength={240}
                    value={defaultPrefillEn}
                    onChange={(e) => setDefaultPrefillEn(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Boutons d'action */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#1E3A5F] disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {busy
                  ? isEn
                    ? "Saving..."
                    : "Enregistrement..."
                  : isEn
                    ? "Save WhatsApp settings"
                    : "Enregistrer la configuration"}
              </span>
            </button>

            {previewTestUrl && (
              <a
                href={previewTestUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#15803D] bg-emerald-50 px-4 py-3 text-sm font-bold text-[#15803D] transition hover:bg-emerald-100"
              >
                <WhatsAppLogoIcon className="h-4 w-4" />
                <span>{isEn ? "Test WhatsApp link" : "Tester le lien WhatsApp"}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleResetTexts}
              className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? "Reset default texts" : "Réinitialiser les textes"}</span>
            </button>
          </div>

          {savedSupport.updatedBy && (
            <p className="text-[11px] text-slate-500">
              {isEn ? "Last updated by" : "Dernière modification par"}{" "}
              <span className="font-semibold text-slate-700">{savedSupport.updatedBy}</span>{" "}
              ({new Date(savedSupport.updatedAt).toLocaleString(isEn ? "en-US" : "fr-FR")})
            </p>
          )}
        </form>
      </section>

      {/* Colonne droite : Aperçu interactif en temps réel */}
      <section className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
        <div>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-extrabold text-[#0F2A4A]">
              {isEn ? "Live Widget Preview" : "Aperçu en direct"}
            </h3>
            <div className="inline-flex rounded-xl border border-slate-200 bg-[#FAF9F6] p-1">
              <button
                type="button"
                onClick={() => setPreviewLang("fr")}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  previewLang === "fr" ? "bg-[#0F2A4A] text-white" : "text-slate-600"
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setPreviewLang("en")}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  previewLang === "en" ? "bg-[#0F2A4A] text-white" : "text-slate-600"
                }`}
              >
                EN
              </button>
            </div>
          </div>

          {!willBeVisiblePublicly && (
            <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
              {!whatsappEnabled
                ? isEn
                  ? "Currently toggled OFF: visitors will not see this button until you enable and save it."
                  : "Actuellement désactivé : les visiteurs ne verront pas ce bouton tant qu'il n'est pas activé et enregistré."
                : isEn
                  ? "Enter a valid international phone number to publish this button on the public site."
                  : "Saisis un numéro international valide pour afficher ce bouton sur le site public."}
            </div>
          )}

          {/* Zone de prévisualisation sur fond ivoire Nichot */}
          <div className="rounded-3xl border border-slate-200/90 bg-[#FAF9F6] p-4">
            <div
              className={`mx-auto max-w-[330px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg transition-opacity ${
                willBeVisiblePublicly ? "opacity-100" : "opacity-65"
              }`}
            >
              <div className="bg-[#0F2A4A] px-4 py-3.5 text-white">
                <div className="flex items-center gap-3">
                  <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white">
                    <WhatsAppLogoIcon className="h-5 w-5" />
                    <span
                      className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0F2A4A] bg-emerald-300"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-extrabold text-white">
                      {previewTeamName}
                    </p>
                    <p className="truncate text-[11px] font-medium text-emerald-200">
                      {previewResponseTime}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 bg-[#FAF9F6] p-3.5">
                <div className="rounded-2xl rounded-tl-md border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                  {previewWelcome}
                </div>

                <div className="flex flex-wrap gap-1">
                  {(previewLang === "en"
                    ? ["Resume & PDF", "Payment & Packs", "Visa Procedures"]
                    : ["CV & PDF", "Paiement & Pack", "Procédures & Visas"]
                  ).map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-700"
                    >
                      {chip}
                    </span>
                  ))}
                </div>

                <div className="flex min-h-[42px] items-center justify-center gap-2 rounded-2xl bg-[#15803D] px-3 py-2 text-xs font-extrabold text-white">
                  <WhatsAppLogoIcon className="h-4 w-4" />
                  <span>
                    {previewLang === "en" ? "Start WhatsApp Chat" : "Démarrer sur WhatsApp"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 border-t border-slate-200/80 pt-2 text-[11px] text-slate-600">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" aria-hidden="true" />
                  <span className="font-semibold" dir="ltr">
                    {formattedDisplayPhone || "+237 6 90 00 00 00"}
                  </span>
                </div>
              </div>
            </div>

            {/* Aperçu du bouton flottant fermé */}
            <div className="mt-4 flex justify-end">
              <div className="inline-flex h-12 items-center gap-2 rounded-full bg-[#0F2A4A] pr-3.5 pl-1.5 text-white shadow-md">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366] text-white">
                  <WhatsAppLogoIcon className="h-5 w-5" />
                </span>
                <span className="flex flex-col text-left">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-300 leading-none">
                    {previewLang === "en" ? "Support" : "Aide directe"}
                  </span>
                  <span className="mt-0.5 font-display text-xs font-extrabold text-white leading-none">
                    WhatsApp
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <ul className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <li>
            {isEn
              ? "1. Updates propagate immediately across all French and English pages."
              : "1. Toute modification est appliquée instantanément sur les pages FR et EN."}
          </li>
          <li>
            {isEn
              ? "2. Positioned safely above the mobile bottom navigation bar and excluded from PDF prints."
              : "2. Positionné au-dessus de la barre mobile et exclu des impressions PDF CV."}
          </li>
          <li>
            {isEn
              ? "3. Clicks and opens are recorded in Nichot first-party Analytics."
              : "3. Les ouvertures et démarrages WhatsApp sont suivis dans les Analytics Nichot."}
          </li>
        </ul>
      </section>
    </div>
  );
}
