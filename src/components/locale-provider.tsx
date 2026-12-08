"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Locale } from "@/lib/i18n/config";

interface LocaleContextValue {
  locale: Locale;
  alternatePath: string | null;
  setAlternatePath: (path: string | null) => void;
}

const DEFAULT_VALUE: LocaleContextValue = {
  locale: "fr",
  alternatePath: null,
  setAlternatePath: () => {},
};

const LocaleContext = createContext<LocaleContextValue>(DEFAULT_VALUE);

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const [alternatePath, setAlternatePath] = useState<string | null>(null);

  const value = useMemo(
    () => ({
      locale,
      alternatePath,
      setAlternatePath,
    }),
    [locale, alternatePath]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}

export function AlternateRouteRegistrar({
  alternatePath,
}: {
  alternatePath: string | null;
}) {
  const { setAlternatePath } = useLocale();

  useEffect(() => {
    setAlternatePath(alternatePath);
    return () => setAlternatePath(null);
  }, [alternatePath, setAlternatePath]);

  return null;
}
