import { z } from "zod";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { VISITOR_COUNTRY_COOKIE, isValidVisitorCountrySlug } from "@/lib/geo-shared";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";

const countryPrefSchema = z.object({
  countrySlug: z.string().min(2),
});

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

    await recordServerAnalyticsEvent({
      request,
      eventName: "country_preference_changed",
      category: "engagement",
      metadata: { countrySlug: parsed.data.countrySlug },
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
