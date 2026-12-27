import type { CurrencyCode } from "@/types/domain";
import type { PaypalBillingCurrency } from "@/lib/currency";

export type PaypalMode = "sandbox" | "live" | "disabled";

export interface PaypalCheckoutOrderInput {
  amount: number;
  currency: PaypalBillingCurrency;
  description: string;
  referenceCode: string;
  returnUrl: string;
  cancelUrl: string;
  locale?: "fr" | "en";
}

export interface PaypalCheckoutOrderResult {
  id: string;
  status: string;
  approveUrl: string;
}

export interface PaypalOrderDetails {
  id: string;
  status: string;
  customId: string | null;
  captureId: string | null;
  captureStatus: string | null;
  captureCurrency: string | null;
  captureValue: string | null;
}

export interface PaypalCaptureResult {
  orderId: string;
  orderStatus: string;
  captureId: string | null;
  captureStatus: string | null;
  customId: string | null;
  currency: string | null;
  value: string | null;
}

export interface PaypalWebhookVerificationInput {
  headers: Headers;
  eventBody: unknown;
  webhookId?: string;
}

const DEFAULT_SANDBOX_BASE_URL = "https://api-m.sandbox.paypal.com";
const DEFAULT_LIVE_BASE_URL = "https://api-m.paypal.com";
const REQUEST_TIMEOUT_MS = 15_000;

interface CachedToken {
  cacheKey: string;
  token: string;
  expiresAtMs: number;
}

let cachedToken: CachedToken | null = null;

export function resetPaypalTokenCacheForTests(): void {
  cachedToken = null;
}

export function getPaypalMode(): PaypalMode {
  const raw = (process.env.PAYPAL_MODE || "").trim().toLowerCase();
  if (raw === "disabled" || raw === "off" || raw === "false") {
    return "disabled";
  }
  if (raw === "live" || raw === "production") {
    return "live";
  }
  return "sandbox";
}

export function getPaypalClientId(): string {
  return (process.env.PAYPAL_CLIENT_ID || "").trim();
}

export function getPaypalClientSecret(): string {
  return (process.env.PAYPAL_CLIENT_SECRET || "").trim();
}

export function getPaypalWebhookId(): string {
  return (process.env.PAYPAL_WEBHOOK_ID || "").trim();
}

export function getPaypalBaseUrl(): string {
  const explicit = (process.env.PAYPAL_API_BASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  if (explicit) return explicit;
  return getPaypalMode() === "live"
    ? DEFAULT_LIVE_BASE_URL
    : DEFAULT_SANDBOX_BASE_URL;
}

export function isPaypalConfigured(): boolean {
  return (
    getPaypalMode() !== "disabled" &&
    Boolean(getPaypalClientId() && getPaypalClientSecret())
  );
}

/**
 * Résout la devise et le montant exact facturés sur PayPal.
 * PayPal prend en charge EUR, USD et CAD ; le FCFA (XAF) est converti sur le tarif EUR officiel.
 */
export function resolvePaypalChargeQuote(params: {
  currency: CurrencyCode;
  amountEur: number;
  chargeAmount: number;
}): {
  currency: PaypalBillingCurrency;
  amount: number;
} {
  if (params.currency === "USD") {
    return { currency: "USD", amount: params.chargeAmount };
  }
  if (params.currency === "CAD") {
    return { currency: "CAD", amount: params.chargeAmount };
  }
  return { currency: "EUR", amount: params.amountEur };
}

class PaypalApiError extends Error {
  status: number;
  issue?: string;

  constructor(message: string, status: number, issue?: string) {
    super(message);
    this.status = status;
    this.issue = issue;
  }
}

function extractPaypalError(
  payload: unknown,
  fallbackStatus: number
): { message: string; issue?: string } {
  if (payload && typeof payload === "object") {
    const obj = payload as {
      message?: string;
      error_description?: string;
      details?: Array<{ issue?: string; description?: string }>;
      name?: string;
    };
    const firstDetail = Array.isArray(obj.details) ? obj.details[0] : undefined;
    const message =
      firstDetail?.description ||
      obj.message ||
      obj.error_description ||
      obj.name ||
      `PayPal HTTP ${fallbackStatus}`;
    return {
      message,
      issue: firstDetail?.issue || obj.name,
    };
  }
  return { message: `PayPal HTTP ${fallbackStatus}` };
}

export async function getPaypalAccessToken(): Promise<string> {
  const clientId = getPaypalClientId();
  const clientSecret = getPaypalClientSecret();
  if (!clientId || !clientSecret) {
    throw new Error("Identifiants PayPal manquants côté serveur.");
  }

  const baseUrl = getPaypalBaseUrl();
  const cacheKey = `${baseUrl}:${clientId}`;
  const now = Date.now();
  if (
    cachedToken &&
    cachedToken.cacheKey === cacheKey &&
    cachedToken.expiresAtMs > now + 60_000
  ) {
    return cachedToken.token;
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });

  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    const errInfo = extractPaypalError(parsed, res.status);
    throw new PaypalApiError(errInfo.message, res.status, errInfo.issue);
  }

  const data = parsed as { access_token?: string; expires_in?: number } | null;
  if (!data?.access_token) {
    throw new Error("Jeton OAuth PayPal manquant dans la réponse.");
  }

  const expiresInSec = Number(data.expires_in) || 3600;
  cachedToken = {
    cacheKey,
    token: data.access_token,
    expiresAtMs: now + Math.max(60, expiresInSec) * 1000,
  };

  return data.access_token;
}

async function paypalRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const token = await getPaypalAccessToken();
  const baseUrl = getPaypalBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  const res = await fetch(`${baseUrl}${normalizedPath}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });

  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    const errInfo = extractPaypalError(parsed, res.status);
    throw new PaypalApiError(errInfo.message, res.status, errInfo.issue);
  }

  return parsed as T;
}

interface RawPaypalOrderResponse {
  id: string;
  status?: string;
  links?: Array<{ rel?: string; href?: string }>;
  purchase_units?: Array<{
    custom_id?: string;
    reference_id?: string;
    payments?: {
      captures?: Array<{
        id?: string;
        status?: string;
        amount?: { currency_code?: string; value?: string };
      }>;
    };
  }>;
}

function parseOrderDetails(data: RawPaypalOrderResponse): PaypalOrderDetails {
  const unit = Array.isArray(data.purchase_units)
    ? data.purchase_units[0]
    : undefined;
  const capture = Array.isArray(unit?.payments?.captures)
    ? unit.payments.captures[0]
    : undefined;

  return {
    id: data.id,
    status: (data.status || "CREATED").toUpperCase(),
    customId: unit?.custom_id || unit?.reference_id || null,
    captureId: capture?.id || null,
    captureStatus: capture?.status ? capture.status.toUpperCase() : null,
    captureCurrency: capture?.amount?.currency_code || null,
    captureValue: capture?.amount?.value || null,
  };
}

/**
 * Crée une commande PayPal Orders v2 (paiement via compte PayPal ou Carte Bancaire).
 */
export async function createPaypalOrder(
  input: PaypalCheckoutOrderInput
): Promise<PaypalCheckoutOrderResult> {
  const cleanDescription = input.description
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

  const body = {
    intent: "CAPTURE",
    purchase_units: [
      {
        reference_id: input.referenceCode,
        custom_id: input.referenceCode,
        description: cleanDescription || `Nichot ${input.referenceCode}`,
        amount: {
          currency_code: input.currency,
          value: Number(input.amount).toFixed(2),
        },
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          payment_method_preference: "UNRESTRICTED",
          brand_name: "Nichot",
          locale: input.locale === "en" ? "en-US" : "fr-FR",
          landing_page: "GUEST_CHECKOUT",
          shipping_preference: "NO_SHIPPING",
          user_action: "PAY_NOW",
          return_url: input.returnUrl,
          cancel_url: input.cancelUrl,
        },
      },
    },
  };

  const data = await paypalRequest<RawPaypalOrderResponse>("/v2/checkout/orders", {
    method: "POST",
    headers: {
      "PayPal-Request-Id": input.referenceCode,
    },
    body: JSON.stringify(body),
  });

  const approveUrl =
    data.links?.find((link) => link.rel === "payer-action")?.href ||
    data.links?.find((link) => link.rel === "approve")?.href ||
    "";

  if (!data?.id || !approveUrl) {
    throw new Error("Réponse PayPal invalide : lien de paiement manquant.");
  }

  return {
    id: data.id,
    status: (data.status || "CREATED").toUpperCase(),
    approveUrl,
  };
}

/**
 * Récupère l'état temps réel d'une commande PayPal.
 */
export async function getPaypalOrder(
  orderId: string
): Promise<PaypalOrderDetails> {
  const data = await paypalRequest<RawPaypalOrderResponse>(
    `/v2/checkout/orders/${encodeURIComponent(orderId)}`,
    { method: "GET" }
  );
  return parseOrderDetails(data);
}

/**
 * Capture une commande PayPal approuvée par l'utilisateur.
 * Gère de façon idempotente ORDER_ALREADY_CAPTURED en relisant la commande.
 */
export async function capturePaypalOrder(
  orderId: string
): Promise<PaypalCaptureResult> {
  try {
    const data = await paypalRequest<RawPaypalOrderResponse>(
      `/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
      {
        method: "POST",
        headers: {
          "PayPal-Request-Id": `capture-${orderId}`,
          Prefer: "return=representation",
        },
        body: "{}",
      }
    );
    const parsed = parseOrderDetails(data);
    return {
      orderId: parsed.id,
      orderStatus: parsed.status,
      captureId: parsed.captureId,
      captureStatus: parsed.captureStatus,
      customId: parsed.customId,
      currency: parsed.captureCurrency,
      value: parsed.captureValue,
    };
  } catch (err) {
    if (err instanceof PaypalApiError && err.issue === "ORDER_ALREADY_CAPTURED") {
      const existing = await getPaypalOrder(orderId);
      return {
        orderId: existing.id,
        orderStatus: existing.status,
        captureId: existing.captureId,
        captureStatus: existing.captureStatus,
        customId: existing.customId,
        currency: existing.captureCurrency,
        value: existing.captureValue,
      };
    }
    throw err;
  }
}

/**
 * Vérifie la signature officielle d'un webhook PayPal via /v1/notifications/verify-webhook-signature.
 */
export async function verifyPaypalWebhookSignature(
  input: PaypalWebhookVerificationInput
): Promise<boolean> {
  const webhookId = (input.webhookId ?? getPaypalWebhookId()).trim();
  if (!webhookId) return false;

  const transmissionId = input.headers.get("paypal-transmission-id");
  const transmissionTime = input.headers.get("paypal-transmission-time");
  const transmissionSig = input.headers.get("paypal-transmission-sig");
  const certUrl = input.headers.get("paypal-cert-url");
  const authAlgo = input.headers.get("paypal-auth-algo");

  if (
    !transmissionId ||
    !transmissionTime ||
    !transmissionSig ||
    !certUrl ||
    !authAlgo
  ) {
    return false;
  }

  const res = await paypalRequest<{ verification_status?: string }>(
    "/v1/notifications/verify-webhook-signature",
    {
      method: "POST",
      body: JSON.stringify({
        auth_algo: authAlgo,
        cert_url: certUrl,
        transmission_id: transmissionId,
        transmission_sig: transmissionSig,
        transmission_time: transmissionTime,
        webhook_id: webhookId,
        webhook_event: input.eventBody,
      }),
    }
  );

  return (res?.verification_status || "").toUpperCase() === "SUCCESS";
}

/**
 * Convertit l'état PayPal (Order + Capture) en statut de commande Nichot.
 */
export function mapPaypalStatusToOrderStatus(
  orderStatus?: string | null,
  captureStatus?: string | null
): "paid" | "pending" | "failed" | "cancelled" {
  const ord = (orderStatus || "").toUpperCase();
  const cap = (captureStatus || "").toUpperCase();

  if (cap === "DECLINED" || cap === "FAILED") {
    return "failed";
  }
  if (ord === "COMPLETED" && (!cap || cap === "COMPLETED")) {
    return "paid";
  }
  if (ord === "VOIDED") {
    return "cancelled";
  }
  return "pending";
}
