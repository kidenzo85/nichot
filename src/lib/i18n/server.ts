import { headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  getLocaleFromPathname,
  LOCALE_HEADER,
  normalizeLocale,
  PATHNAME_HEADER,
  type Locale,
} from "./config";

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
