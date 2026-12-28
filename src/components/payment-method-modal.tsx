"use client";

import { useEffect, useId, useState } from "react";
import { ArrowLeft, Check, CreditCard, Globe, Lock, ShieldCheck, Smartphone, X } from "lucide-react";
import { getPaypalDisplayCharge } from "@/lib/currency";
import { useCurrency } from "./currency-provider";
import { useLocale } from "./locale-provider";

export type UnifiedPaymentMethod = "mobile_money" | "card" | "paypal";

export interface PaymentMethodModalProps {
  isOpen: boolean;
  onClose: () => void;
  planTitle: string;
  planBadge?: string;
  priceEur: number;
  priceXaf: number;
  email: string;
  onEmailChange: (email: string) => void;
  selectedMethod: UnifiedPaymentMethod;
  onSelectMethod: (method: UnifiedPaymentMethod) => void;
  onConfirmPayment: (
    method: UnifiedPaymentMethod,
    confirmedEmail: string
  ) => void | Promise<void>;
  loading?: boolean;
  error?: string | null;
  onBackToPlans?: () => void;
  backLabel?: string;
}

export function PaymentMethodModal({
  isOpen,
  onClose,
  planTitle,
  planBadge,
  priceEur,
  priceXaf,
  email,
  onEmailChange,
  selectedMethod,
  onSelectMethod,
  onConfirmPayment,
  loading = false,
  error = null,
  onBackToPlans,
  backLabel,
}: PaymentMethodModalProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const { currency, rates, formatTariff } = useCurrency();
  const titleId = useId();
  const emailInputId = useId();
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const localPriceLabel = formatTariff(priceEur, priceXaf);
  const paypalCharge = getPaypalDisplayCharge({
    eur: priceEur,
    currency,
    locale,
    rates,
  });

  const activePriceLabel =
    selectedMethod === "mobile_money" ? localPriceLabel : paypalCharge.formatted;

  const effectiveError = localError || error;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setLocalError(
        isEn
          ? "Please enter a valid email address to receive your access receipt."
          : "Entre une adresse e-mail valide pour recevoir ton accès et ton reçu."
      );
      return;
    }
    setLocalError(null);
    await onConfirmPayment(selectedMethod, trimmed);
  };

  const methods: Array<{
    id: UnifiedPaymentMethod;
    title: string;
    subtitle: string;
    helper: string;
    priceLabel: string;
    priceSubLabel?: string;
    renderBadge: () => React.ReactNode;
  }> = [
    {
      id: "mobile_money",
      title: "Mobile Money",
      subtitle: "Orange Money · MTN MoMo",
      helper: isEn
        ? "Instant validation via mobile phone prompt"
        : "Validation rapide sur ton téléphone (OM / MoMo)",
      priceLabel: localPriceLabel,
      renderBadge: () => (
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
            <Smartphone className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="rounded-md bg-[#EA580C] px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-white">
            OM
          </span>
          <span className="rounded-md bg-[#EAB308] px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-950">
            MoMo
          </span>
        </div>
      ),
    },
    {
      id: "card",
      title: isEn ? "Bank Card" : "Carte Bancaire",
      subtitle: "Visa · Mastercard",
      helper: isEn
        ? "International debit or credit card checkout"
        : "Paiement sécurisé par carte internationale",
      priceLabel: paypalCharge.formatted,
      priceSubLabel: paypalCharge.isConvertedFromXaf
        ? isEn
          ? "Billed in EUR"
          : "Facturé en EUR"
        : undefined,
      renderBadge: () => (
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] ring-1 ring-blue-200">
            <CreditCard className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="rounded-md bg-[#1D4ED8] px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white">
            VISA
          </span>
          <span
            className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5"
            aria-hidden="true"
          >
            <svg width="20" height="12" viewBox="0 0 20 12" fill="none">
              <circle cx="7" cy="6" r="5" fill="#EF4444" fillOpacity="0.9" />
              <circle cx="13" cy="6" r="5" fill="#F59E0B" fillOpacity="0.85" />
            </svg>
          </span>
        </div>
      ),
    },
    {
      id: "paypal",
      title: "PayPal",
      subtitle: isEn ? "PayPal balance or saved card" : "Compte PayPal ou carte enregistrée",
      helper: isEn
        ? "Fast encrypted PayPal express checkout"
        : "Règlement express chiffré via PayPal",
      priceLabel: paypalCharge.formatted,
      priceSubLabel: paypalCharge.isConvertedFromXaf
        ? isEn
          ? "Billed in EUR"
          : "Facturé en EUR"
        : undefined,
      renderBadge: () => (
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 ring-1 ring-sky-200"
            aria-hidden="true"
          >
            <svg width="16" height="18" viewBox="0 0 16 18" fill="none">
              <path
                d="M4.2 15.5H2.1L4.1 2.5H9.3C11.9 2.5 13.4 3.8 13.1 6.1C12.7 9.1 10.6 10.6 7.8 10.6H5.7L4.9 15.5H4.2Z"
                fill="#003087"
              />
              <path
                d="M6.4 16.5H4.5L6 6.8H10.5C12.8 6.8 14.1 7.9 13.8 10C13.5 12.6 11.7 13.9 9.2 13.9H7.4L6.8 16.5H6.4Z"
                fill="#0079C1"
                fillOpacity="0.88"
              />
            </svg>
          </span>
          <span className="rounded-md bg-[#003087] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white">
            PayPal
          </span>
        </div>
      ),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="no-print fixed inset-0 z-[70] flex items-end justify-center overflow-y-auto bg-slate-950/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl">
        {/* En-tête récapitulatif */}
        <div className="border-b border-slate-200 bg-[#FAF9F6] px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {onBackToPlans && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={onBackToPlans}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F2A4A] hover:bg-slate-50 disabled:opacity-50"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{backLabel || (isEn ? "Change plan" : "Changer")}</span>
                  </button>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-[#0F766E] ring-1 ring-teal-200">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? "Secure payment" : "Paiement sécurisé"}</span>
                </span>
              </div>

              <h2
                id={titleId}
                className="mt-2 font-display text-xl font-extrabold text-[#0F2A4A] sm:text-2xl"
              >
                {isEn ? "Choose your payment method" : "Choisis ton moyen de paiement"}
              </h2>

              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                {planBadge && (
                  <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-bold text-[#0F2A4A]">
                    {planBadge}
                  </span>
                )}
                <span className="font-bold text-[#0F2A4A]">{planTitle}</span>
                <span>·</span>
                <span className="font-extrabold text-[#0F766E]">{localPriceLabel}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              aria-label={isEn ? "Close" : "Fermer"}
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Corps : e-mail de confirmation + choix des moyens de paiement */}
        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
          <div>
            <label
              htmlFor={emailInputId}
              className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#0F2A4A]"
            >
              {isEn ? "Email for instant access & receipt" : "E-mail pour recevoir ton accès et reçu"}
            </label>
            <input
              id={emailInputId}
              type="email"
              required
              value={email}
              onChange={(e) => {
                if (localError) setLocalError(null);
                onEmailChange(e.target.value);
              }}
              placeholder={isEn ? "e.g. name@example.com" : "ex : nom@exemple.com"}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-900 focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
            />
          </div>

          <div
            role="radiogroup"
            aria-label={isEn ? "Available payment methods" : "Moyens de paiement disponibles"}
            className="space-y-2.5"
          >
            {methods.map((method) => {
              const isActive = selectedMethod === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => onSelectMethod(method.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition sm:p-4 ${
                    isActive
                      ? "border-[#0D9488] bg-teal-50/70 ring-2 ring-[#0D9488]"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    {method.renderBadge()}
                    <div className="pt-0.5">
                      <p className="font-display text-sm font-extrabold text-[#0F2A4A] sm:text-base">
                        {method.title}{" "}
                        <span className="font-sans text-xs font-semibold text-slate-500">
                          ({method.subtitle})
                        </span>
                      </p>
                      <p className="text-xs text-slate-600">{method.helper}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <div className="text-right">
                      <p className="font-display text-sm font-extrabold text-[#0F2A4A] sm:text-base">
                        {method.priceLabel}
                      </p>
                      {method.priceSubLabel && (
                        <p className="text-[10px] font-bold text-[#0F766E]">
                          {method.priceSubLabel}
                        </p>
                      )}
                    </div>
                    <span
                      aria-hidden="true"
                      className={`flex h-6 w-6 items-center justify-center rounded-full border transition ${
                        isActive
                          ? "border-[#0D9488] bg-[#0D9488] text-white"
                          : "border-slate-300 bg-white text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedMethod !== "mobile_money" && paypalCharge.isConvertedFromXaf && (
            <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
              <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
              <span>
                {isEn
                  ? `International Card / PayPal payments are processed in euros (${paypalCharge.formatted}).`
                  : `Le règlement international Carte / PayPal est facturé en euros (${paypalCharge.formatted}).`}
              </span>
            </div>
          )}

          {effectiveError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-800"
            >
              {effectiveError}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#D97706] px-6 py-3.5 text-base font-extrabold text-white shadow-md transition hover:bg-amber-700 disabled:opacity-60"
          >
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {loading
                ? isEn
                  ? "Opening secure checkout..."
                  : "Ouverture du paiement sécurisé..."
                : isEn
                  ? `Continue to payment (${activePriceLabel})`
                  : `Poursuivre le paiement (${activePriceLabel})`}
            </span>
          </button>

          <p className="text-center text-[11px] font-medium text-slate-500">
            {isEn
              ? "Encrypted transaction · Instant activation upon confirmation"
              : "Transaction chiffrée · Activation immédiate après confirmation"}
          </p>
        </form>
      </div>
    </div>
  );
}
