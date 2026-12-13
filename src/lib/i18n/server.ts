import { headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  getLocaleFromPathname,
  LOCALE_HEADER,
  normalizeLocale,
  PATHNAME_HEADER,
  type Locale,
} from "./config";
import { getSiteUrl } from "./routes";

export async function getRequestLocale(): Promise<Locale> {
  try {
    const h = await headers();
    const explicit = h.get(LOCALE_HEADER);
    if (explicit) return normalizeLocale(explicit);

    const pathname = h.get(PATHNAME_HEADER) || h.get("x-invoke-path");
    if (pathname) return getLocaleFromPathname(pathname);

    return DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export async function resolveRequestSiteUrl(): Promise<string> {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit && !explicit.includes("nichot.vercel.app")) {
    return explicit.replace(/\/+$/, "");
  }

  try {
    const h = await headers();
    const rawHost = h.get("x-forwarded-host") || h.get("host");
    if (rawHost) {
      const host = rawHost.split(",")[0].trim().toLowerCase();
      if (
        host &&
        !host.startsWith("localhost") &&
        !host.startsWith("127.0.0.1") &&
        !host.endsWith(".vercel.app")
      ) {
        const proto = h.get("x-forwarded-proto")?.split(",")[0].trim() || "https";
        return `${proto}://${host}`;
      }
    }
  } catch {
    // Outside request context (unit tests / static generation)
  }

  return getSiteUrl();
}
