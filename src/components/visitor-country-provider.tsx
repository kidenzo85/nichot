"use client";

import React, { createContext, startTransition, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getVisitorCountryOption,
  isValidVisitorCountrySlug,
  mapAcceptLanguageToVisitorCountry,
  mapTimezoneToVisitorCountry,
  type VisitorCountryOption,
  type VisitorCountrySource,
} from "@/lib/geo-shared";

const AUTO_DETECT_SESSION_KEY = "nichot_geo_autodetected";

function isAutoDetectionSource(source: VisitorCountrySource): boolean {
  return (
    source === "vercel-header" ||
    source === "geo-header" ||
    source === "timezone" ||
    source === "accept-language"
  );
}

interface VisitorCountryContextValue {
  visitorCountry: string;
  visitorOption: VisitorCountryOption;
  detectionSource: VisitorCountrySource;
  isAutoDetected: boolean;
  setVisitorCountry: (slug: string) => Promise<void>;
}

const VisitorCountryContext = createContext<VisitorCountryContextValue>({
  visitorCountry: "gabon",
  visitorOption: getVisitorCountryOption("gabon"),
  detectionSource: "default",
  isAutoDetected: false,
  setVisitorCountry: async () => undefined,
});

export function VisitorCountryProvider({
  initialCountrySlug,
  initialSource = "cookie",
  children,
}: {
  initialCountrySlug: string;
  initialSource?: VisitorCountrySource;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [override, setOverride] = useState<{
    baseSlug: string;
    baseSource: VisitorCountrySource;
    slug: string;
    source: VisitorCountrySource;
  } | null>(null);

  const hasActiveOverride =
    override !== null &&
    override.baseSlug === initialCountrySlug &&
    override.baseSource === initialSource;

  const visitorCountry = hasActiveOverride ? override.slug : initialCountrySlug;
  const detectionSource = hasActiveOverride ? override.source : initialSource;

  useEffect(() => {
    if (initialSource !== "default" && initialSource !== "accept-language") {
      return;
    }

    try {
      if (window.sessionStorage.getItem(AUTO_DETECT_SESSION_KEY) === "1") {
        return;
      }
    } catch {
      // Navigation privée stricte
    }

    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2500);

    const markDone = () => {
      try {
        window.sessionStorage.setItem(AUTO_DETECT_SESSION_KEY, "1");
      } catch {
        // Ignoré
      }
    };

    const runAutoDetect = async () => {
      let resolvedSlug: string | null = null;
      let resolvedSource: VisitorCountrySource | null = null;

      try {
        const res = await fetch("/api/v1/preferences/country", {
          method: "GET",
          signal: controller.signal,
          cache: "no-store",
        });
        if (res.ok) {
          const json = (await res.json()) as {
            success?: boolean;
            data?: { visitorCountry?: string; source?: VisitorCountrySource };
          };
          const apiSlug = json?.data?.visitorCountry;
          const apiSource = json?.data?.source;
          if (
            apiSlug &&
            isValidVisitorCountrySlug(apiSlug) &&
            (apiSource === "cookie" ||
              apiSource === "vercel-header" ||
              apiSource === "geo-header")
          ) {
            resolvedSlug = apiSlug;
            resolvedSource = apiSource;
          }
        }
      } catch {
        // Hors-ligne ou timeout : repli fuseau horaire ci-dessous
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (cancelled) return;

      if (!resolvedSlug) {
        try {
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
          const fromTz = mapTimezoneToVisitorCountry(tz);
          if (fromTz) {
            resolvedSlug = fromTz;
            resolvedSource = "timezone";
          }
        } catch {
          // Ignoré
        }
      }

      if (!resolvedSlug) {
        const langHeader =
          typeof navigator !== "undefined"
            ? Array.isArray(navigator.languages) && navigator.languages.length > 0
              ? navigator.languages.join(",")
              : navigator.language
            : "";
        const fromLocale = mapAcceptLanguageToVisitorCountry(langHeader, {
          allowGenericDefaults: true,
        });
        if (fromLocale) {
          resolvedSlug = fromLocale;
          resolvedSource = "accept-language";
        }
      }

      markDone();

      if (cancelled || !resolvedSlug || !resolvedSource) return;

      setOverride({
        baseSlug: initialCountrySlug,
        baseSource: initialSource,
        slug: resolvedSlug,
        source: resolvedSource,
      });

      if (resolvedSource !== "cookie") {
        try {
          await fetch("/api/v1/preferences/country", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ countrySlug: resolvedSlug, source: "auto" }),
          });
        } catch {
          // Ignoré
        }
      }

      if (!cancelled && resolvedSlug !== initialCountrySlug) {
        startTransition(() => {
          router.refresh();
        });
      }
    };

    void runAutoDetect();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [initialCountrySlug, initialSource, router]);

  const setVisitorCountry = async (slug: string) => {
    try {
      window.sessionStorage.setItem(AUTO_DETECT_SESSION_KEY, "1");
    } catch {
      // Ignoré
    }
    setOverride({
      baseSlug: initialCountrySlug,
      baseSource: initialSource,
      slug,
      source: "cookie",
    });
    try {
      await fetch("/api/v1/preferences/country", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countrySlug: slug, source: "manual" }),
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
        detectionSource,
        isAutoDetected: isAutoDetectionSource(detectionSource),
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
