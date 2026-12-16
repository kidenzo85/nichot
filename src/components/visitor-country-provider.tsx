"use client";

import React, { createContext, startTransition, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getVisitorCountryOption,
  type VisitorCountryOption,
} from "@/lib/geo-shared";

interface VisitorCountryContextValue {
  visitorCountry: string;
  visitorOption: VisitorCountryOption;
  setVisitorCountry: (slug: string) => Promise<void>;
}

const VisitorCountryContext = createContext<VisitorCountryContextValue>({
  visitorCountry: "gabon",
  visitorOption: getVisitorCountryOption("gabon"),
  setVisitorCountry: async () => undefined,
});

export function VisitorCountryProvider({
  initialCountrySlug,
  children,
}: {
  initialCountrySlug: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [visitorCountry, setVisitorCountryState] = useState(initialCountrySlug);

  const setVisitorCountry = async (slug: string) => {
    setVisitorCountryState(slug);
    try {
      await fetch("/api/v1/preferences/country", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countrySlug: slug }),
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      // Ignoré
    }
  };

  return (
    <VisitorCountryContext.Provider
      value={{
        visitorCountry,
        visitorOption: getVisitorCountryOption(visitorCountry),
        setVisitorCountry,
      }}
    >
      {children}
    </VisitorCountryContext.Provider>
  );
}

export function useVisitorCountry() {
  return useContext(VisitorCountryContext);
}
