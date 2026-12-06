import { cookies, headers } from "next/headers";
import {
  VISITOR_COUNTRY_COOKIE,
  VISITOR_COUNTRY_OPTIONS,
  mapIsoToVisitorCountry,
} from "@/lib/geo-shared";

export * from "@/lib/geo-shared";

/**
 * Détecte le pays du visiteur côté serveur via :
 * 1) Paramètre explicite (ex: ?geo=GA)
 * 2) Préférence choisie manuellement (cookie nichot_visitor_country)
 * 3) Géolocalisation automatique Vercel (en-tête x-vercel-ip-country)
 */
export async function detectVisitorCountryFromServer(
  explicitGeoParam?: string | null
): Promise<{
  slug: string;
  source: "param" | "cookie" | "vercel-header" | "default";
}> {
  if (explicitGeoParam) {
    const byIso = mapIsoToVisitorCountry(explicitGeoParam);
    const candidate = byIso ?? explicitGeoParam.toLowerCase();
    if (VISITOR_COUNTRY_OPTIONS.some((o) => o.slug === candidate)) {
      return { slug: candidate, source: "param" };
    }
  }

  try {
    const cookieStore = await cookies();
    const saved = cookieStore.get(VISITOR_COUNTRY_COOKIE)?.value;
    if (saved && VISITOR_COUNTRY_OPTIONS.some((o) => o.slug === saved)) {
      return { slug: saved, source: "cookie" };
    }
  } catch {
    // Hors contexte requête Next.js
  }

  try {
    const headerStore = await headers();
    const vercelCountry = headerStore.get("x-vercel-ip-country");
    const mapped = mapIsoToVisitorCountry(vercelCountry);
    if (mapped) {
      return { slug: mapped, source: "vercel-header" };
    }
  } catch {
    // Hors contexte requête Next.js
  }

  return { slug: "gabon", source: "default" };
}
