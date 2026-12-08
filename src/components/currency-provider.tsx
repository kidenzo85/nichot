"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";
import type { CurrencyCode } from "@/types/domain";
import { formatPriceFromEur } from "@/lib/currency";
import { useLocale } from "./locale-provider";

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (next: CurrencyCode) => void;
  formatEur: (amountEur: number) => string;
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

function getCurrencySnapshot(): CurrencyCode {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "EUR" || saved === "XAF" || saved === "CAD" || saved === "USD") {
      return saved;
    }
  } catch {
    // Ignoré en navigation privée stricte
  }
  return "XAF";
}

function getCurrencyServerSnapshot(): CurrencyCode {
  return "XAF";
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "XAF",
  setCurrency: () => undefined,
  formatEur: (amountEur) => formatPriceFromEur(amountEur, "XAF", "fr"),
});

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const { locale } = useLocale();
  const currency = useSyncExternalStore(
    subscribeCurrency,
    getCurrencySnapshot,
    getCurrencyServerSnapshot
  );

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
        formatEur: (amountEur) => formatPriceFromEur(amountEur, currency, locale),
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
