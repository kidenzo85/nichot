import { z } from "zod";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import {
  VISITOR_COUNTRY_COOKIE,
  extractIsoFromGeoHeaders,
  getVisitorCountryOption,
  isValidVisitorCountrySlug,
  mapAcceptLanguageToVisitorCountry,
  mapIsoToVisitorCountry,
  type VisitorCountrySource,
} from "@/lib/geo-shared";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";

const countryPrefSchema = z.object({
  countrySlug: z.string().min(2),
  source: z.enum(["manual", "auto"]).optional(),
});

function readCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx < 0) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      const value = pair.slice(idx + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

export async function GET(request: Request) {
  let slug: string | null = null;
  let source: VisitorCountrySource = "default";

  const saved = readCookieValue(request.headers.get("cookie"), VISITOR_COUNTRY_COOKIE);
  if (saved && isValidVisitorCountrySlug(saved)) {
    slug = saved;
    source = "cookie";
  }

  if (!slug) {
    const geoHeader = extractIsoFromGeoHeaders((name) => request.headers.get(name));
    if (geoHeader) {
      const mapped = mapIsoToVisitorCountry(geoHeader.isoCode);
      if (mapped) {
        slug = mapped;
        source = geoHeader.source;
      }
    }
  }

  if (!slug) {
    const fromLang = mapAcceptLanguageToVisitorCountry(
      request.headers.get("accept-language"),
      { allowGenericDefaults: false }
    );
    if (fromLang) {
      slug = fromLang;
      source = "accept-language";
    }
  }

  const finalSlug = slug ?? "gabon";
  const option = getVisitorCountryOption(finalSlug);

  return NextResponse.json(
    {
      success: true,
      data: {
        visitorCountry: option.slug,
        source,
        isoCode: option.isoCode,
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = countryPrefSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Pays invalide.", 400);
    }

    if (!isValidVisitorCountrySlug(parsed.data.countrySlug)) {
      return apiError("NOT_FOUND", "Pays non pris en charge.", 404);
    }

    const changeSource = parsed.data.source ?? "manual";
    await recordServerAnalyticsEvent({
      request,
      eventName:
        changeSource === "auto" ? "country_auto_detected" : "country_preference_changed",
      category: "engagement",
      metadata: { countrySlug: parsed.data.countrySlug, source: changeSource },
    });

    const res = NextResponse.json({
      success: true,
      data: { visitorCountry: parsed.data.countrySlug },
    });

    res.cookies.set(VISITOR_COUNTRY_COOKIE, parsed.data.countrySlug, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 180,
      secure: process.env.NODE_ENV === "production",
    });

    return res;
  } catch {
    return apiError("INTERNAL_ERROR", "Impossible de enregistrer le pays.", 500);
  }
}
