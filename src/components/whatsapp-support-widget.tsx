"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Check, Copy, ExternalLink, ShieldCheck, X } from "lucide-react";
import { useLocale } from "./locale-provider";
import { trackClientEvent } from "@/lib/analytics-client";
import {
  buildWhatsAppUrl,
  formatWhatsAppPhoneDisplay,
  isWhatsAppSupportActive,
} from "@/lib/support-config";
import type { SupportSettingsRecord } from "@/types/domain";

export function WhatsAppLogoIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16.004c0 2.352.615 4.648 1.784 6.67L2.56 29.44l6.942-1.82a13.28 13.28 0 0 0 6.502 1.703h.005c7.362 0 13.334-5.973 13.334-13.319 0-3.562-1.388-6.911-3.908-9.431a13.247 13.247 0 0 0-9.431-3.906Zm7.79 18.847c-.325.915-1.894 1.75-2.614 1.855-.669.099-1.515.141-2.444-.154-.564-.179-1.288-.418-2.214-.819-3.896-1.682-6.44-5.603-6.634-5.862-.194-.259-1.584-2.109-1.584-4.023 0-1.915 1.003-2.855 1.359-3.245.356-.39.777-.487 1.036-.487.259 0 .518.003.745.014.239.011.559-.091.875.667.325.778 1.102 2.692 1.2 2.886.097.195.162.422.033.681-.13.26-.195.422-.389.649-.195.227-.41.508-.584.682-.195.194-.398.405-.171.794.227.39 1.01 1.666 2.169 2.7 1.491 1.33 2.748 1.743 3.137 1.937.39.195.617.163.844-.097.227-.26.973-1.136 1.233-1.526.259-.39.519-.324.875-.194.357.13 2.268 1.07 2.657 1.265.389.195.649.292.746.454.097.163.097.941-.228 1.857Z" />
    </svg>
  );
}

interface SupportTopic {
  id: string;
  labelFr: string;
  labelEn: string;
  promptFr: string;
  promptEn: string;
}

const SUPPORT_TOPICS: SupportTopic[] = [
  {
    id: "cv",
    labelFr: "CV & PDF",
    labelEn: "Resume & PDF",
    promptFr: "la création ou le téléchargement de mon CV PDF",
    promptEn: "creating or downloading my ATS resume PDF",
  },
  {
    id: "payment",
    labelFr: "Paiement & Pack",
    labelEn: "Payment & Packs",
    promptFr: "un paiement ou l'activation de mon pack",
    promptEn: "a payment or activating my pass",
  },
  {
    id: "procedures",
    labelFr: "Procédures & Visas",
    labelEn: "Visa Procedures",
    promptFr: "une procédure officielle ou un programme d'immigration",
    promptEn: "an official immigration procedure or guide",
  },
  {
    id: "jobs",
    labelFr: "Offres d'emploi",
    labelEn: "Jobs & Applications",
    promptFr: "une offre d'emploi ou ma candidature",
    promptEn: "a job listing or my direct application",
  },
];

interface WhatsAppSupportWidgetProps {
  config: SupportSettingsRecord;
}

export function buildComposedSupportMessage(params: {
  prefill: string;
  topicPrompt?: string | null;
  customMessage?: string | null;
  pathname?: string | null;
  isEn: boolean;
}): string {
  const parts: string[] = [];
  const basePrefill = params.prefill.trim();
  const topic = params.topicPrompt?.trim() || "";
  const custom = params.customMessage?.trim() || "";

  if (basePrefill && topic) {
    parts.push(`${basePrefill} ${topic}.`);
  } else if (basePrefill) {
    parts.push(basePrefill);
  } else if (topic) {
    parts.push(topic);
  }

  if (custom) {
    parts.push(custom);
  }

  const cleanPath = params.pathname?.trim() || "";
  if (cleanPath && cleanPath !== "/" && cleanPath !== "/en") {
    parts.push(params.isEn ? `(Page: ${cleanPath})` : `(Page : ${cleanPath})`);
  }

  return parts.join("\n").trim();
}

export function WhatsAppSupportWidget({ config }: WhatsAppSupportWidgetProps) {
  const pathname = usePathname() || "/";
  const { locale } = useLocale();
  const isEn = locale === "en";
  const dialogId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [customMessage, setCustomMessage] = useState("");
  const [copiedPhone, setCopiedPhone] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const normalizedPath = pathname.toLowerCase();
  const isAdminRoute =
    normalizedPath === "/admin" ||
    normalizedPath.startsWith("/admin/") ||
    normalizedPath === "/en/admin" ||
    normalizedPath.startsWith("/en/admin/");

  const active = !isAdminRoute && isWhatsAppSupportActive(config);

  // Fermeture par touche Escape ou clic extérieur
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [isOpen]);

  const selectedTopic = useMemo(
    () => SUPPORT_TOPICS.find((item) => item.id === selectedTopicId) ?? null,
    [selectedTopicId]
  );

  const composedMessage = useMemo(
    () =>
      buildComposedSupportMessage({
        prefill: isEn ? config.defaultPrefillEn : config.defaultPrefillFr,
        topicPrompt: selectedTopic
          ? isEn
            ? selectedTopic.promptEn
            : selectedTopic.promptFr
          : null,
        customMessage,
        pathname,
        isEn,
      }),
    [config.defaultPrefillEn, config.defaultPrefillFr, selectedTopic, customMessage, pathname, isEn]
  );

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl(config.whatsappPhone, composedMessage),
    [config.whatsappPhone, composedMessage]
  );

  if (!active || !whatsappUrl) {
    return null;
  }

  const teamName = isEn ? config.supportTeamNameEn : config.supportTeamNameFr;
  const responseTime = isEn ? config.responseTimeLabelEn : config.responseTimeLabelFr;
  const welcomeMessage = isEn ? config.welcomeMessageEn : config.welcomeMessageFr;
  const formattedPhone = formatWhatsAppPhoneDisplay(config.whatsappPhone);

  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        trackClientEvent("whatsapp_support_open", {
          category: "engagement",
          metadata: { locale, page: pathname },
        });
      }
      return next;
    });
  };

  const handleLaunchClick = () => {
    trackClientEvent("whatsapp_support_launch", {
      category: "engagement",
      metadata: {
        locale,
        topic: selectedTopicId || "general",
        hasCustomMessage: Boolean(customMessage.trim()),
      },
    });
  };

  const handleCopyPhone = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(config.whatsappPhone);
        setCopiedPhone(true);
        setTimeout(() => setCopiedPhone(false), 2200);
      }
    } catch {
      // Silencieux si le navigateur bloque l'accès au presse-papiers
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid="whatsapp-support-widget"
      className="no-print fixed right-3.5 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-3 sm:right-5 lg:right-6 lg:bottom-6"
    >
      {isOpen && (
        <section
          id={dialogId}
          role="dialog"
          aria-modal="false"
          aria-label={isEn ? "Contact Nichot Support on WhatsApp" : "Contacter le support Nichot sur WhatsApp"}
          className="nichot-wa-pop w-[calc(100vw-1.75rem)] max-w-[368px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-14px_rgba(15,42,74,0.34)]"
        >
          {/* Header Nichot Navy */}
          <div className="relative bg-[#0F2A4A] px-5 py-4 text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-sm">
                  <WhatsAppLogoIcon className="h-6 w-6" />
                  <span
                    className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-[#0F2A4A] bg-emerald-300"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-extrabold leading-tight text-white">
                    {teamName}
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-emerald-200">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                    <span className="truncate">{responseTime}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  triggerRef.current?.focus();
                }}
                aria-label={isEn ? "Close support panel" : "Fermer le panneau de support"}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="space-y-4 bg-[#FAF9F6] p-4">
            {/* Bulle d'accueil */}
            <div className="rounded-2xl rounded-tl-md border border-slate-200/80 bg-white px-4 py-3 text-[13px] leading-relaxed text-slate-700 shadow-2xs">
              {welcomeMessage}
            </div>

            {/* Sujets rapides */}
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {isEn ? "Quick topic (optional)" : "Sujet rapide (optionnel)"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUPPORT_TOPICS.map((topic) => {
                  const selected = selectedTopicId === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() =>
                        setSelectedTopicId((prev) => (prev === topic.id ? null : topic.id))
                      }
                      aria-pressed={selected}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        selected
                          ? "bg-[#0F2A4A] text-white shadow-2xs"
                          : "border border-slate-200 bg-white text-slate-700 hover:border-[#0D9488] hover:text-[#0F2A4A]"
                      }`}
                    >
                      {isEn ? topic.labelEn : topic.labelFr}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Message personnalisé */}
            <div>
              <label
                htmlFor={`${dialogId}-message`}
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                {isEn ? "Your message (optional)" : "Votre message (optionnel)"}
              </label>
              <textarea
                id={`${dialogId}-message`}
                rows={2}
                maxLength={400}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    handleLaunchClick();
                    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
                  }
                }}
                placeholder={
                  isEn
                    ? "Briefly describe your question..."
                    : "Décris brièvement ta question..."
                }
                className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            {/* CTA principal WhatsApp */}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleLaunchClick}
              data-testid="whatsapp-launch-link"
              className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#15803D] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#166534] active:scale-[0.99]"
            >
              <WhatsAppLogoIcon className="h-5 w-5 shrink-0" />
              <span>{isEn ? "Start WhatsApp Chat" : "Démarrer sur WhatsApp"}</span>
              <ExternalLink className="h-4 w-4 shrink-0 opacity-85" aria-hidden="true" />
            </a>

            {/* Numéro officiel + copie rapide */}
            <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3 text-xs text-slate-500">
              <div className="flex min-w-0 items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" aria-hidden="true" />
                <span className="truncate font-semibold text-slate-700" dir="ltr">
                  {formattedPhone}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyPhone}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                {copiedPhone ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-700">{isEn ? "Copied" : "Copié"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>{isEn ? "Copy" : "Copier"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Bouton flottant persistant en bas à droite */}
      <button
        ref={triggerRef}
        type="button"
        data-testid="whatsapp-floating-trigger"
        aria-expanded={isOpen}
        aria-controls={dialogId}
        aria-label={
          isOpen
            ? isEn
              ? "Close WhatsApp support"
              : "Fermer le support WhatsApp"
            : isEn
              ? "Contact support on WhatsApp"
              : "Contacter le support sur WhatsApp"
        }
        onClick={handleToggle}
        className={`group inline-flex touch-manipulation items-center justify-center transition-all duration-200 active:scale-95 ${
          isOpen
            ? "h-13 w-13 rounded-full bg-[#0F2A4A] text-white shadow-[0_12px_28px_-6px_rgba(15,42,74,0.45)] ring-2 ring-white/90 hover:bg-[#1E3A5F]"
            : "h-14 w-14 rounded-full bg-[#15803D] text-white shadow-[0_12px_30px_-6px_rgba(21,128,61,0.5)] ring-2 ring-white/95 hover:bg-[#166534] sm:h-14 sm:w-auto sm:gap-2.5 sm:bg-[#0F2A4A] sm:pr-4 sm:pl-1.5 sm:shadow-[0_14px_34px_-8px_rgba(15,42,74,0.42)] sm:hover:bg-[#16355B]"
        }`}
      >
        {isOpen ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <>
            <span className="nichot-wa-pulse relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-inner">
              <WhatsAppLogoIcon className="h-6 w-6" />
              <span
                className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400 sm:border-[#0F2A4A]"
                aria-hidden="true"
              />
            </span>
            <span className="hidden text-left sm:flex sm:flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 leading-none">
                {isEn ? "Support" : "Aide directe"}
              </span>
              <span className="mt-0.5 font-display text-sm font-extrabold text-white leading-none">
                WhatsApp
              </span>
            </span>
          </>
        )}
      </button>
    </div>
  );
}
