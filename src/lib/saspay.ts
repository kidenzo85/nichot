import crypto from "node:crypto";
import type { CurrencyCode } from "@/types/domain";

export type PaymentMode = "simulation" | "saspay" | "paypal" | "unconfigured";

export interface SaspayCheckoutSessionInput {
  amount: number;
  currency: CurrencyCode | "XOF";
  description: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  countryIso2?: string;
  returnUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface SaspayCheckoutSessionResult {
  id: string;
  slug: string;
  checkoutUrl: string;
  status: string;
}

export interface SaspayCheckoutStatusResult {
  id: string;
  slug: string;
  status: string; // PENDING | PAID | EXPIRED | CANCELLED
  transactionId: string | null;
  transactionStatus: string | null; // PENDING | SUCCESS | FAILED | CANCELLED
  transactionReference: string | null;
}

export interface SaspayCheckoutSessionSummary {
  id: string;
  status: string;
  transaction: string | null;
  metadata: Record<string, unknown>;
}

export interface SaspayPaymentVerifyResult {
  id: string;
  reference: string;
  status: string; // PENDING | SUCCESS | FAILED | CANCELLED
  currency: string;
  requestedAmount: string;
  debitedAmount: string;
  netAmount: string;
}

const DEFAULT_LIVE_BASE_URL = "https://api.saspay.me/api/v1";
const DEFAULT_SANDBOX_BASE_URL = "https://sandbox-api.saspay.me/api/v1";
const WEBHOOK_TOLERANCE_SECONDS = 300;
const REQUEST_TIMEOUT_MS = 15_000;

export function isPaymentSimulationAllowed(): boolean {
  if (process.env.VITEST || process.env.NODE_ENV !== "production") {
    return true;
  }
  return (process.env.ALLOW_PAYMENT_SIMULATION || "").trim().toLowerCase() === "true";
}

function hasPaypalEnvCredentials(): boolean {
  const mode = (process.env.PAYPAL_MODE || "").trim().toLowerCase();
  if (mode === "disabled" || mode === "off" || mode === "false") {
    return false;
  }
  return Boolean(
    (process.env.PAYPAL_CLIENT_ID || "").trim() &&
      (process.env.PAYPAL_CLIENT_SECRET || "").trim()
  );
}

export function getPaymentMode(): PaymentMode {
  const raw = (process.env.PAYMENT_MODE || "").trim().toLowerCase();
  if (raw === "saspay") return "saspay";
  if (raw === "paypal") return "paypal";
  if (raw === "simulation") {
    if (isPaymentSimulationAllowed()) return "simulation";
    if (getSaspayApiKey()) return "saspay";
    if (hasPaypalEnvCredentials()) return "paypal";
    return "unconfigured";
  }
  if (getSaspayApiKey()) return "saspay";
  if (!isPaymentSimulationAllowed()) {
    return hasPaypalEnvCredentials() ? "paypal" : "unconfigured";
  }
  return "simulation";
}

export function getSaspayApiKey(): string {
  return (process.env.SASPAY_API_KEY || "").trim();
}

export function getSaspayWebhookSecret(): string {
  return (process.env.SASPAY_WEBHOOK_SECRET || "").trim();
}

export function getSaspayBaseUrl(): string {
  const explicit = (process.env.SASPAY_API_BASE_URL || "").trim().replace(/\/+$/, "");
  if (explicit) return explicit;
  const apiKey = getSaspayApiKey();
  if (apiKey.startsWith("sk_test_")) return DEFAULT_SANDBOX_BASE_URL;
  return DEFAULT_LIVE_BASE_URL;
}

export function isSaspayConfigured(): boolean {
  return getPaymentMode() === "saspay" && Boolean(getSaspayApiKey());
}

function unwrapEnvelope<T>(payload: unknown): T {
  if (payload && typeof payload === "object" && "data" in payload) {
    const wrapped = payload as { success?: boolean; data?: T; error?: { message?: string; code?: string }; message?: string };
    if (wrapped.success === false) {
      throw new Error(wrapped.error?.message || wrapped.message || "SasPay API error");
    }
    if (wrapped.data !== undefined) {
      return wrapped.data;
    }
  }
  return payload as T;
}

function extractErrorMessage(payload: unknown, fallbackStatus: number): string {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (obj.error && typeof obj.error === "object") {
      const errObj = obj.error as Record<string, unknown>;
      if (typeof errObj.message === "string" && errObj.message) return errObj.message;
      const firstField = Object.values(errObj)[0];
      if (Array.isArray(firstField) && typeof firstField[0] === "string") return firstField[0];
    }
    if (typeof obj.message === "string" && obj.message) return obj.message;
    if (typeof obj.detail === "string" && obj.detail) return obj.detail;
  }
  return `SasPay HTTP ${fallbackStatus}`;
}

async function saspayRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const apiKey = getSaspayApiKey();
  if (!apiKey) {
    throw new Error("SASPAY_API_KEY manquante.");
  }

  const baseUrl = getSaspayBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(`${baseUrl}${normalizedPath}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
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
    throw new Error(extractErrorMessage(parsed, res.status));
  }

  return unwrapEnvelope<T>(parsed);
}

/**
 * Crée une session de checkout hébergée SasPay (POST /checkout-sessions/).
 */
export async function createSaspayCheckoutSession(
  input: SaspayCheckoutSessionInput
): Promise<SaspayCheckoutSessionResult> {
  const body: Record<string, unknown> = {
    amount: Number(input.amount).toFixed(2),
    currency: input.currency,
    description: input.description,
    customer_email: input.customerEmail,
    customer_name: input.customerName,
  };

  if (input.customerPhone) body.customer_phone = input.customerPhone;
  if (input.countryIso2 && input.countryIso2.length === 2) {
    body.country = input.countryIso2.toUpperCase();
  }
  if (input.returnUrl) body.return_url = input.returnUrl;
  if (input.metadata) body.metadata = input.metadata;

  const data = await saspayRequest<{
    id: string;
    slug?: string;
    checkout_url: string;
    status?: string;
  }>("/checkout-sessions/", {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!data?.id || !data?.checkout_url) {
    throw new Error("Réponse SasPay invalide : checkout_url manquant.");
  }

  return {
    id: data.id,
    slug: data.slug || "",
    checkoutUrl: data.checkout_url,
    status: data.status || "PENDING",
  };
}

/**
 * Interroge le statut temps réel d'une session de checkout (revérification gateway).
 */
export async function getSaspayCheckoutSessionStatus(
  sessionId: string
): Promise<SaspayCheckoutStatusResult> {
  const data = await saspayRequest<{
    id: string;
    slug?: string;
    status: string;
    transaction_id?: string | null;
    transaction_status?: string | null;
    transaction_reference?: string | null;
    transaction?:
      | string
      | { id?: string | null; status?: string | null; reference?: string | null }
      | null;
  }>(`/checkout-sessions/${encodeURIComponent(sessionId)}/status/`, {
    method: "GET",
  });

  const nestedTx =
    data.transaction && typeof data.transaction === "object" ? data.transaction : null;
  const resolvedTxId =
    data.transaction_id ??
    (typeof data.transaction === "string" ? data.transaction : nestedTx?.id ?? null);
  const resolvedTxStatus = data.transaction_status ?? nestedTx?.status ?? null;
  const resolvedTxRef = data.transaction_reference ?? nestedTx?.reference ?? null;

  return {
    id: data.id,
    slug: data.slug || "",
    status: (data.status || "PENDING").toUpperCase(),
    transactionId: resolvedTxId,
    transactionStatus: resolvedTxStatus ? resolvedTxStatus.toUpperCase() : null,
    transactionReference: resolvedTxRef,
  };
}

/**
 * Liste les dernières sessions de checkout pour rapprocher un webhook transactionnel.
 */
export async function listSaspayCheckoutSessions(
  pageSize = 25
): Promise<SaspayCheckoutSessionSummary[]> {
  const data = await saspayRequest<{
    results?: Array<{
      id: string;
      status?: string;
      transaction?: string | { id?: string | null } | null;
      metadata?: Record<string, unknown>;
    }>;
  }>(`/checkout-sessions/?page=1&page_size=${Math.min(100, Math.max(1, pageSize))}`, {
    method: "GET",
  });

  return (data?.results || []).map((item) => {
    const txId =
      typeof item.transaction === "string"
        ? item.transaction
        : item.transaction && typeof item.transaction === "object"
          ? item.transaction.id ?? null
          : null;
    return {
      id: item.id,
      status: (item.status || "PENDING").toUpperCase(),
      transaction: txId,
      metadata: item.metadata && typeof item.metadata === "object" ? item.metadata : {},
    };
  });
}

/**
 * Vérifie directement une transaction côté SasPay (GET /payments/{payment_id}/verify/).
 */
export async function verifySaspayPayment(
  paymentId: string
): Promise<SaspayPaymentVerifyResult> {
  const data = await saspayRequest<{
    id: string;
    reference?: string;
    status: string;
    currency?: string;
    requested_amount?: string;
    debited_amount?: string;
    net_amount?: string;
  }>(`/payments/${encodeURIComponent(paymentId)}/verify/`, {
    method: "GET",
  });

  return {
    id: data.id,
    reference: data.reference || "",
    status: (data.status || "PENDING").toUpperCase(),
    currency: data.currency || "XAF",
    requestedAmount: data.requested_amount || "0.00",
    debitedAmount: data.debited_amount || "0.00",
    netAmount: data.net_amount || "0.00",
  };
}

/**
 * Vérifie la signature HMAC-SHA256 et l'horodatage (<= 5 min) d'un webhook SasPay.
 * Signature couverte : `${timestamp}.${rawBody}`.
 */
export function verifySaspayWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string | null;
  timestampHeader: string | null;
  secret?: string;
  nowSeconds?: number;
}): boolean {
  const secret = (params.secret ?? getSaspayWebhookSecret()).trim();
  if (!secret || !params.signatureHeader || !params.timestampHeader) {
    return false;
  }

  const timestampNum = Number(params.timestampHeader.trim());
  if (!Number.isFinite(timestampNum) || timestampNum <= 0) {
    return false;
  }

  const now = params.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestampNum) > WEBHOOK_TOLERANCE_SECONDS) {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(`${params.timestampHeader.trim()}.${params.rawBody}`)
    .digest("hex")
    .toLowerCase();

  const receivedHex = params.signatureHeader.trim().toLowerCase();
  const a = Buffer.from(receivedHex, "utf8");
  const b = Buffer.from(expectedHex, "utf8");

  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Convertit un statut SasPay en statut de commande Nichot.
 */
export function mapSaspayStatusToOrderStatus(
  sessionStatus?: string | null,
  transactionStatus?: string | null
): "paid" | "pending" | "failed" | "cancelled" {
  const tx = (transactionStatus || "").toUpperCase();
  const sess = (sessionStatus || "").toUpperCase();

  if (
    tx === "SUCCESS" ||
    tx === "COMPLETED" ||
    tx === "PAID" ||
    sess === "PAID" ||
    sess === "COMPLETED" ||
    sess === "SUCCESS"
  ) {
    return "paid";
  }
  if (tx === "FAILED") return "failed";
  if (tx === "CANCELLED" || sess === "CANCELLED" || sess === "EXPIRED") {
    return "cancelled";
  }
  return "pending";
}
