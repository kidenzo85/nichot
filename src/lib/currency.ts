import type { CurrencyCode } from "@/types/domain";
import type { Locale } from "@/lib/i18n/config";

const EUR_TO_RATES: Record<CurrencyCode, number> = {
  EUR: 1,
  XAF: 655.957,
  CAD: 1.48,
  USD: 1.09,
};

export function convertFromEur(
  amountEur: number,
  currency: CurrencyCode = "EUR"
): number {
  const rate = EUR_TO_RATES[currency] ?? 1;
  const converted = amountEur * rate;

  if (currency === "XAF") {
    return Math.round(converted / 100) * 100;
  }
  if (currency === "CAD" || currency === "USD") {
    return Math.round(converted);
  }
  return amountEur;
}

export function formatPriceFromEur(
  amountEur: number,
  currency: CurrencyCode = "EUR",
  locale: Locale = "fr"
): string {
  const converted = convertFromEur(amountEur, currency);

  if (currency === "XAF") {
    return locale === "en"
      ? `${converted.toLocaleString("en-US")} XAF`
      : `${converted.toLocaleString("fr-FR")} FCFA`;
  }
  if (currency === "CAD") {
    return locale === "en"
      ? `CAD $${converted.toLocaleString("en-US")}`
      : `${converted} $ CA`;
  }
  if (currency === "USD") {
    return locale === "en"
      ? `USD $${converted.toLocaleString("en-US")}`
      : `${converted} $ US`;
  }
  return locale === "en" ? `€${amountEur}` : `${amountEur} €`;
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
