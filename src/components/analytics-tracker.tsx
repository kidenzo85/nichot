"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { isExcludedAdminPath, normalizeAnalyticsPath } from "@/lib/analytics";
import { getOrCreateSessionId, sendAnalyticsPayload } from "@/lib/analytics-client";

const DEDUPE_WINDOW_MS = 15_000;

function PageViewTrackerInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastSentRef = useRef<{ path: string; ts: number }>({ path: "", ts: 0 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (process.env.NODE_ENV === "test") return;

    const normalizedPath = normalizeAnalyticsPath(pathname || "/");
    if (isExcludedAdminPath(normalizedPath)) return;

    const now = Date.now();
    if (
      lastSentRef.current.path === normalizedPath &&
      now - lastSentRef.current.ts < DEDUPE_WINDOW_MS
    ) {
      return;
    }
    lastSentRef.current = { path: normalizedPath, ts: now };

    const utmSource = searchParams?.get("utm_source")?.trim().slice(0, 80) || null;
    const utmMedium = searchParams?.get("utm_medium")?.trim().slice(0, 80) || null;
    const utmCampaign = searchParams?.get("utm_campaign")?.trim().slice(0, 80) || null;

    sendAnalyticsPayload({
      eventType: "page_view",
      eventName: "page_view",
      category: "navigation",
      path: normalizedPath,
      referrer: typeof document !== "undefined" ? document.referrer || "" : "",
      sessionId: getOrCreateSessionId(),
      utmSource,
      utmMedium,
      utmCampaign,
    });
  }, [pathname, searchParams]);

  return null;
}

export function AnalyticsTracker() {
  const isTest = process.env.NODE_ENV === "test";
  if (isTest) return null;

  return (
    <>
      <Suspense fallback={null}>
        <PageViewTrackerInner />
      </Suspense>
      <Analytics
        beforeSend={(event) => {
          if (event.url.includes("/admin") || event.url.includes("/en/admin")) {
            return null;
          }
          return event;
        }}
      />
    </>
  );
}
