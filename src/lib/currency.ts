import type { CurrencyCode } from "@/types/domain";
import type { Locale } from "@/lib/i18n/config";

export const DEFAULT_EUR_TO_RATES: Record<CurrencyCode, number> = {
  EUR: 1,
  XAF: 655.957,
  CAD: 1.48,
  USD: 1.09,
};

export function convertFromEur(
  amountEur: number,
  currency: CurrencyCode = "EUR",
  customRates?: Partial<Record<CurrencyCode, number>>
): number {
  const rate = customRates?.[currency] ?? DEFAULT_EUR_TO_RATES[currency] ?? 1;
  const converted = amountEur * rate;

  if (currency === "XAF") {
    return Math.round(converted / 100) * 100;
  }
  if (currency === "CAD" || currency === "USD") {
    return Math.round(converted);
  }
  return amountEur;
}

export function formatAmountInCurrency(
  amount: number,
  currency: CurrencyCode = "EUR",
  locale: Locale = "fr"
): string {
  if (currency === "XAF") {
    return locale === "en"
      ? `${amount.toLocaleString("en-US")} XAF`
      : `${amount.toLocaleString("fr-FR")} FCFA`;
  }
  if (currency === "CAD") {
    return locale === "en"
      ? `CAD $${amount.toLocaleString("en-US")}`
      : `${amount} $ CA`;
  }
  if (currency === "USD") {
    return locale === "en"
      ? `USD $${amount.toLocaleString("en-US")}`
      : `${amount} $ US`;
  }
  return locale === "en" ? `€${amount}` : `${amount} €`;
}

export function formatPriceFromEur(
  amountEur: number,
  currency: CurrencyCode = "EUR",
  locale: Locale = "fr",
  customRates?: Partial<Record<CurrencyCode, number>>
): string {
  const converted = convertFromEur(amountEur, currency, customRates);
  return formatAmountInCurrency(converted, currency, locale);
}

/**
 * Formate un tarif plateforme en utilisant le montant exact en FCFA lorsqu'il est défini
 * (afin que l'affichage FCFA corresponde au centime près au montant débité par SasPay).
 */
export function formatTariffPrice(params: {
  eur: number;
  xaf?: number | null;
  currency?: CurrencyCode;
  locale?: Locale;
  rates?: Partial<Record<CurrencyCode, number>>;
}): string {
  const currency = params.currency ?? "EUR";
  const locale = params.locale ?? "fr";
  if (currency === "XAF" && typeof params.xaf === "number" && params.xaf >= 0) {
    return formatAmountInCurrency(params.xaf, "XAF", locale);
  }
  return formatPriceFromEur(params.eur, currency, locale, params.rates);
}

export function formatRelativeMinutes(isoDate: string, locale: Locale = "fr"): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) {
    return locale === "en" ? "just now" : "à l'instant";
  }
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) {
    return locale === "en" ? `${minutes}m ago` : `il y a ${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return locale === "en" ? `${hours}h ago` : `il y a ${hours} h`;
  }
  const days = Math.floor(hours / 24);
  return locale === "en" ? `${days}d ago` : `il y a ${days} j`;
}

export type PaypalBillingCurrency = "EUR" | "USD" | "CAD";

export function getPaypalBillingCurrency(
  currency: CurrencyCode = "EUR"
): PaypalBillingCurrency {
  if (currency === "USD") return "USD";
  if (currency === "CAD") return "CAD";
  return "EUR";
}

export function getPaypalDisplayCharge(params: {
  eur: number;
  currency?: CurrencyCode;
  locale?: Locale;
  rates?: Partial<Record<CurrencyCode, number>>;
}): {
  billingCurrency: PaypalBillingCurrency;
  amount: number;
  formatted: string;
  isConvertedFromXaf: boolean;
} {
  const userCurrency = params.currency ?? "EUR";
  const locale = params.locale ?? "fr";
  const billingCurrency = getPaypalBillingCurrency(userCurrency);
  const amount =
    billingCurrency === "EUR"
      ? params.eur
      : convertFromEur(params.eur, billingCurrency, params.rates);
  return {
    billingCurrency,
    amount,
    formatted: formatAmountInCurrency(amount, billingCurrency, locale),
    isConvertedFromXaf: userCurrency === "XAF",
  };
}
