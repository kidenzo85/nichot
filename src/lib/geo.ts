import { cookies, headers } from "next/headers";
import {
  VISITOR_COUNTRY_COOKIE,
  extractIsoFromGeoHeaders,
  isValidVisitorCountrySlug,
  mapAcceptLanguageToVisitorCountry,
  mapIsoToVisitorCountry,
  type VisitorCountrySource,
} from "@/lib/geo-shared";

export * from "@/lib/geo-shared";

/**
 * Détecte le pays du visiteur côté serveur via :
 * 1) Paramètre explicite (ex: ?geo=GA)
 * 2) Préférence choisie manuellement (cookie nichot_visitor_country)
 * 3) Géolocalisation automatique IP (Vercel / Cloudflare / CloudFront / Fastly / Fly / proxy)
 * 4) Indice régional non générique Accept-Language (ignore fr-FR / en-US par défaut)
 */
export async function detectVisitorCountryFromServer(
  explicitGeoParam?: string | null
): Promise<{
  slug: string;
  source: VisitorCountrySource;
}> {
  if (explicitGeoParam) {
    const byIso = mapIsoToVisitorCountry(explicitGeoParam);
    const candidate = byIso ?? explicitGeoParam.toLowerCase();
    if (isValidVisitorCountrySlug(candidate)) {
      return { slug: candidate, source: "param" };
    }
  }

  try {
    const cookieStore = await cookies();
    const saved = cookieStore.get(VISITOR_COUNTRY_COOKIE)?.value;
    if (saved && isValidVisitorCountrySlug(saved)) {
      return { slug: saved, source: "cookie" };
    }
  } catch {
    // Hors contexte requête Next.js
  }

  try {
    const headerStore = await headers();
    const geoHeader = extractIsoFromGeoHeaders((name) => headerStore.get(name));
    if (geoHeader) {
      const mapped = mapIsoToVisitorCountry(geoHeader.isoCode);
      if (mapped) {
        return { slug: mapped, source: geoHeader.source };
      }
    }

    const fromLang = mapAcceptLanguageToVisitorCountry(
      headerStore.get("accept-language"),
      { allowGenericDefaults: false }
    );
    if (fromLang) {
      return { slug: fromLang, source: "accept-language" };
    }
  } catch {
    // Hors contexte requête Next.js
  }

  return { slug: "gabon", source: "default" };
}
