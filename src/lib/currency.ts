import type { CurrencyCode } from "@/types/domain";
import type { Locale } from "@/lib/i18n/config";

const EUR_TO_RATES: Record<CurrencyCode, number> = {
  EUR: 1,
  XAF: 655.957,
  CAD: 1.48,
  USD: 1.09,
};

export function formatPriceFromEur(
  amountEur: number,
  currency: CurrencyCode = "EUR",
  locale: Locale = "fr"
): string {
  const rate = EUR_TO_RATES[currency] ?? 1;
  const converted = amountEur * rate;

  if (currency === "XAF") {
    const rounded = Math.round(converted / 100) * 100;
    return locale === "en"
      ? `${rounded.toLocaleString("en-US")} XAF`
      : `${rounded.toLocaleString("fr-FR")} FCFA`;
  }
  if (currency === "CAD") {
    const roundedCad = Math.round(converted);
    return locale === "en"
      ? `CAD $${roundedCad.toLocaleString("en-US")}`
      : `${roundedCad} $ CA`;
  }
  if (currency === "USD") {
    const roundedUsd = Math.round(converted);
    return locale === "en"
      ? `USD $${roundedUsd.toLocaleString("en-US")}`
      : `${roundedUsd} $ US`;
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
