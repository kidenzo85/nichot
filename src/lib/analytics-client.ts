"use client";

import { track as vercelTrack } from "@vercel/analytics";
import { isExcludedAdminPath, normalizeAnalyticsPath, sanitizeEventMetadata } from "@/lib/analytics";
import type { AnalyticsEventCategory, AnalyticsMetadataValue } from "@/types/domain";

const SESSION_STORAGE_KEY = "nichot_sid";

export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "srv-session";
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.length >= 6) return existing.slice(0, 80);
    const created = `sid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return `sid-${Date.now().toString(36)}`;
  }
}

export function extractCurrentUtm(): {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
} {
  if (typeof window === "undefined") {
    return { utmSource: null, utmMedium: null, utmCampaign: null };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    return {
      utmSource: params.get("utm_source")?.trim().slice(0, 80) || null,
      utmMedium: params.get("utm_medium")?.trim().slice(0, 80) || null,
      utmCampaign: params.get("utm_campaign")?.trim().slice(0, 80) || null,
    };
  } catch {
    return { utmSource: null, utmMedium: null, utmCampaign: null };
  }
}

export function sendAnalyticsPayload(payload: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  const body = JSON.stringify(payload);

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      const sent = navigator.sendBeacon("/api/v1/analytics/collect", blob);
      if (sent) return;
    }
  } catch {
    // Repli sur fetch keepalive
  }

  try {
    void fetch("/api/v1/analytics/collect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Silencieux
  }
}

export function trackClientEvent(
  eventName: string,
  options?: {
    category?: AnalyticsEventCategory;
    metadata?: Record<string, AnalyticsMetadataValue>;
    path?: string;
    forceInTest?: boolean;
  }
): void {
  if (typeof window === "undefined") return;
  if (process.env.NODE_ENV === "test" && !options?.forceInTest) return;

  const currentPath = normalizeAnalyticsPath(options?.path || window.location.pathname);
  if (isExcludedAdminPath(currentPath)) return;

  const cleanMetadata = sanitizeEventMetadata(options?.metadata);
  const utm = extractCurrentUtm();

  sendAnalyticsPayload({
    eventType: "action",
    eventName,
    category: options?.category ?? "engagement",
    path: currentPath,
    referrer: typeof document !== "undefined" ? document.referrer || "" : "",
    sessionId: getOrCreateSessionId(),
    utmSource: utm.utmSource,
    utmMedium: utm.utmMedium,
    utmCampaign: utm.utmCampaign,
    metadata: cleanMetadata,
  });

  try {
    vercelTrack(eventName, cleanMetadata);
  } catch {
    // Silencieux si Vercel Analytics n'est pas actif (dev / Hobby custom events)
  }
}
