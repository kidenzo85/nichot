import { z } from "zod";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-response";
import { VISITOR_COUNTRY_COOKIE, VISITOR_COUNTRY_OPTIONS } from "@/lib/geo-shared";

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

    const exists = VISITOR_COUNTRY_OPTIONS.some(
      (c) => c.slug === parsed.data.countrySlug
    );
    if (!exists) {
      return apiError("NOT_FOUND", "Pays non pris en charge.", 404);
    }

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
