import crypto from "node:crypto";
import { track as vercelServerTrack } from "@vercel/analytics/server";
import { insertAnalyticsEvent } from "@/db/repository";
import { getClientIp } from "@/lib/anti-spam";
import {
  classifyRouteGroup,
  detectLocaleFromPath,
  extractReferrerHost,
  isBotUserAgent,
  normalizeAnalyticsPath,
  parseUserAgentSummary,
  sanitizeEventMetadata,
} from "@/lib/analytics";
import type {
  AnalyticsEventCategory,
  AnalyticsEventRecord,
  AnalyticsEventType,
  AnalyticsMetadataValue,
  ContentLocale,
} from "@/types/domain";

export interface RequestAnalyticsContext {
  ip: string;
  userAgent: string;
  isBot: boolean;
  countryCode: string;
  referrerHost: string;
  deviceType: "mobile" | "tablet" | "desktop";
  browser: string;
  os: string;
  visitorHash: string;
}

export function buildPrivacyVisitorHash(
  ip: string,
  userAgent: string,
  date = new Date()
): string {
  const dayKey = date.toISOString().slice(0, 10);
  const salt = process.env.AUTH_SECRET?.trim() || "nichot-analytics";
  return crypto
    .createHash("sha256")
    .update(`${ip}|${userAgent}|${dayKey}|${salt}`)
    .digest("hex")
    .slice(0, 16);
}

export function extractCountryCodeFromRequest(request?: Request | null): string {
  if (!request) return "UNKNOWN";
  const raw = request.headers.get("x-vercel-ip-country")?.trim().toUpperCase();
  if (raw && /^[A-Z]{2}$/.test(raw)) {
    return raw;
  }
  return "UNKNOWN";
}

export function extractRequestAnalyticsContext(
  request: Request,
  explicitReferrer?: string | null
): RequestAnalyticsContext {
  const ip = getClientIp(request);
  const userAgent = request.headers.get("user-agent") || "";
  const isBot = isBotUserAgent(userAgent);
  const uaSummary = parseUserAgentSummary(userAgent);
  const countryCode = extractCountryCodeFromRequest(request);
  const siteHost = request.headers.get("host") || "";
  const referrerHost = extractReferrerHost(
    explicitReferrer ?? request.headers.get("referer"),
    siteHost
  );
  const visitorHash = buildPrivacyVisitorHash(ip, userAgent);

  return {
    ip,
    userAgent,
    isBot,
    countryCode,
    referrerHost,
    deviceType: uaSummary.deviceType,
    browser: uaSummary.browser,
    os: uaSummary.os,
    visitorHash,
  };
}

export interface RecordServerAnalyticsParams {
  request?: Request | null;
  eventType?: AnalyticsEventType;
  eventName: string;
  category: AnalyticsEventCategory;
  path?: string;
  locale?: ContentLocale;
  userId?: string | null;
  sessionId?: string | null;
  metadata?: Record<string, AnalyticsMetadataValue>;
}

function toVercelTrackProps(
  metadata: Record<string, AnalyticsMetadataValue>
): Record<string, string | number | boolean | null> {
  const props: Record<string, string | number | boolean | null> = {};
  for (const [k, v] of Object.entries(metadata)) {
    props[k] = v;
  }
  return props;
}

/**
 * Enregistre un événement analytique côté serveur sans jamais interrompre
 * la réponse API métier en cas d'erreur réseau ou base de données.
 */
export async function recordServerAnalyticsEvent(
  params: RecordServerAnalyticsParams
): Promise<void> {
  try {
    const eventType = params.eventType ?? "action";
    const ctx = params.request
      ? extractRequestAnalyticsContext(params.request)
      : {
          ip: "server",
          userAgent: "server",
          isBot: false,
          countryCode: "UNKNOWN",
          referrerHost: "internal",
          deviceType: "desktop" as const,
          browser: "Other",
          os: "Other",
          visitorHash: buildPrivacyVisitorHash(
            params.userId || "server",
            params.eventName
          ),
        };

    // Filtre les robots uniquement sur les pages vues ; les actions serveur réelles
    // (ex: webhooks de paiement, inscriptions validées) sont toujours conservées.
    if (eventType === "page_view" && ctx.isBot) {
      return;
    }

    const path = normalizeAnalyticsPath(
      params.path || (params.request ? new URL(params.request.url).pathname : "/")
    );
    const locale = params.locale ?? detectLocaleFromPath(path);
    const cleanMetadata = sanitizeEventMetadata(params.metadata);
    const nowIso = new Date().toISOString();

    const record: AnalyticsEventRecord = {
      id: `evt-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
      eventType,
      eventName: params.eventName.slice(0, 80),
      category: params.category,
      path,
      routeGroup: classifyRouteGroup(path),
      locale,
      visitorHash: ctx.visitorHash,
      sessionId: (params.sessionId || `srv-${ctx.visitorHash.slice(0, 12)}`).slice(0, 80),
      userId: params.userId ?? null,
      countryCode: ctx.countryCode,
      referrerHost: ctx.referrerHost,
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      deviceType: ctx.deviceType,
      browser: ctx.browser,
      os: ctx.os,
      metadata: cleanMetadata,
      createdAt: nowIso,
    };

    await insertAnalyticsEvent(record);

    if (
      process.env.VERCEL === "1" &&
      !process.env.VITEST &&
      eventType === "action"
    ) {
      try {
        await vercelServerTrack(record.eventName, toVercelTrackProps(cleanMetadata));
      } catch {
        // Ignoré si le plan Vercel ne supporte pas les événements personnalisés
      }
    }
  } catch {
    // Non-bloquant par conception
  }
}
