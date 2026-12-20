"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";
import type { CurrencyCode, ExchangeRatesConfig } from "@/types/domain";
import {
  DEFAULT_EUR_TO_RATES,
  formatPriceFromEur,
  formatTariffPrice,
} from "@/lib/currency";
import { useLocale } from "./locale-provider";
import { useVisitorCountry } from "./visitor-country-provider";

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (next: CurrencyCode) => void;
  rates: ExchangeRatesConfig;
  formatEur: (amountEur: number) => string;
  formatTariff: (amountEur: number, amountXaf?: number | null) => string;
}

const STORAGE_KEY = "nichot_currency";
const CURRENCY_EVENT = "nichot-currency-change";

function subscribeCurrency(callback: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  const onCustom = () => callback();
  window.addEventListener("storage", onStorage);
  window.addEventListener(CURRENCY_EVENT, onCustom);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CURRENCY_EVENT, onCustom);
  };
}

function getSavedCurrencySnapshot(): CurrencyCode | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "EUR" || saved === "XAF" || saved === "CAD" || saved === "USD") {
      return saved;
    }
  } catch {
    // Ignoré en navigation privée stricte
  }
  return null;
}

function getSavedCurrencyServerSnapshot(): CurrencyCode | null {
  return null;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "XAF",
  setCurrency: () => undefined,
  rates: DEFAULT_EUR_TO_RATES,
  formatEur: (amountEur) => formatPriceFromEur(amountEur, "XAF", "fr", DEFAULT_EUR_TO_RATES),
  formatTariff: (amountEur, amountXaf) =>
    formatTariffPrice({
      eur: amountEur,
      xaf: amountXaf,
      currency: "XAF",
      locale: "fr",
      rates: DEFAULT_EUR_TO_RATES,
    }),
});

export function CurrencyProvider({
  children,
  initialRates = DEFAULT_EUR_TO_RATES,
  defaultCurrency,
}: {
  children: React.ReactNode;
  initialRates?: ExchangeRatesConfig;
  defaultCurrency?: CurrencyCode;
}) {
  const { locale } = useLocale();
  const { visitorOption } = useVisitorCountry();
  const fallbackCurrency: CurrencyCode =
    visitorOption.defaultCurrency || defaultCurrency || "XAF";
  const serverFallbackCurrency: CurrencyCode = defaultCurrency || fallbackCurrency;

  const savedCurrency = useSyncExternalStore(
    subscribeCurrency,
    getSavedCurrencySnapshot,
    getSavedCurrencyServerSnapshot
  );
  const currency: CurrencyCode = savedCurrency ?? (typeof window === "undefined" ? serverFallbackCurrency : fallbackCurrency);

  const setCurrency = (next: CurrencyCode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new Event(CURRENCY_EVENT));
    } catch {
      // Ignoré
    }
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        rates: initialRates,
        formatEur: (amountEur) =>
          formatPriceFromEur(amountEur, currency, locale, initialRates),
        formatTariff: (amountEur, amountXaf) =>
          formatTariffPrice({
            eur: amountEur,
            xaf: amountXaf,
            currency,
            locale,
            rates: initialRates,
          }),
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
