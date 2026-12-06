import type { CurrencyCode } from "@/types/domain";

const EUR_TO_RATES: Record<CurrencyCode, number> = {
  EUR: 1,
  XAF: 655.957,
  CAD: 1.48,
  USD: 1.09,
};

export function formatPriceFromEur(
  amountEur: number,
  currency: CurrencyCode = "EUR"
): string {
  const rate = EUR_TO_RATES[currency] ?? 1;
  const converted = amountEur * rate;

  if (currency === "XAF") {
    const rounded = Math.round(converted / 100) * 100;
    return `${rounded.toLocaleString("fr-FR")} FCFA`;
  }
  if (currency === "CAD") {
    return `${Math.round(converted)} $ CA`;
  }
  if (currency === "USD") {
    return `${Math.round(converted)} $ US`;
  }
  return `${amountEur} €`;
}

export function formatRelativeMinutes(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) {
    return "à l'instant";
  }
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) {
    return `il y a ${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `il y a ${hours} h`;
  }
  const days = Math.floor(hours / 24);
  return `il y a ${days} j`;
}
