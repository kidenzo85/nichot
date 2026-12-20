import crypto from "node:crypto";
import { z } from "zod";
import { insertAnalyticsEvent } from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/anti-spam";
import { getCurrentSession } from "@/lib/auth";
import {
  ANALYTICS_CATEGORIES,
  classifyRouteGroup,
  detectLocaleFromPath,
  isExcludedAdminPath,
  normalizeAnalyticsPath,
  sanitizeEventMetadata,
} from "@/lib/analytics";
import { extractRequestAnalyticsContext } from "@/lib/analytics-server";
import type { AnalyticsEventRecord } from "@/types/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COLLECT_IP_LIMIT = { limit: 80, windowMs: 60_000 };

const collectSchema = z.object({
  eventType: z.enum(["page_view", "action"]).default("page_view"),
  eventName: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9_:-]+$/i, "Nom d'événement invalide."),
  category: z.enum(ANALYTICS_CATEGORIES as [string, ...string[]]).optional(),
  path: z.string().trim().min(1).max(500).default("/"),
  referrer: z.string().max(1000).optional().default(""),
  utmSource: z.string().max(120).nullable().optional(),
  utmMedium: z.string().max(120).nullable().optional(),
  utmCampaign: z.string().max(120).nullable().optional(),
  sessionId: z.string().trim().min(4).max(80).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export async function POST(request: Request) {
  try {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return apiError("BAD_REQUEST", "Corps JSON invalide.", 400);
    }

    const parsed = collectSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Charge analytique invalide.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const path = normalizeAnalyticsPath(parsed.data.path);
    if (isExcludedAdminPath(path)) {
      return apiSuccess({ accepted: false, reason: "excluded_path" }, undefined, 202);
    }

    const ctx = extractRequestAnalyticsContext(request, parsed.data.referrer);
    if (ctx.isBot) {
      return apiSuccess({ accepted: false, reason: "bot_filtered" }, undefined, 202);
    }

    const rate = checkRateLimit(
      "analytics_collect",
      ctx.ip,
      COLLECT_IP_LIMIT.limit,
      COLLECT_IP_LIMIT.windowMs
    );
    if (!rate.allowed) {
      return apiError(
        "RATE_LIMITED",
        "Trop d'événements analytiques envoyés.",
        429,
        { retryAfterSeconds: rate.retryAfterSeconds }
      );
    }

    const session = await getCurrentSession().catch(() => null);
    const defaultCategory =
      parsed.data.eventType === "page_view" ? "navigation" : "engagement";
    const cleanMeta = sanitizeEventMetadata(parsed.data.metadata);

    const record: AnalyticsEventRecord = {
      id: `evt-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
      eventType: parsed.data.eventType,
      eventName: parsed.data.eventName.toLowerCase(),
      category: (parsed.data.category ?? defaultCategory) as AnalyticsEventRecord["category"],
      path,
      routeGroup: classifyRouteGroup(path),
      locale: detectLocaleFromPath(path),
      visitorHash: ctx.visitorHash,
      sessionId: parsed.data.sessionId || `ses-${ctx.visitorHash.slice(0, 12)}`,
      userId: session?.userId ?? null,
      countryCode: ctx.countryCode,
      referrerHost: ctx.referrerHost,
      utmSource: parsed.data.utmSource?.trim().slice(0, 80) || null,
      utmMedium: parsed.data.utmMedium?.trim().slice(0, 80) || null,
      utmCampaign: parsed.data.utmCampaign?.trim().slice(0, 80) || null,
      deviceType: ctx.deviceType,
      browser: ctx.browser,
      os: ctx.os,
      metadata: cleanMeta,
      createdAt: new Date().toISOString(),
    };

    await insertAnalyticsEvent(record);
    return apiSuccess({ accepted: true }, undefined, 202);
  } catch {
    return apiError("INTERNAL_ERROR", "Erreur de collecte analytique.", 500);
  }
}
