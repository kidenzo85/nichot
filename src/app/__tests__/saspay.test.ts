// @vitest-environment node
import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn(() => undefined),
    set: vi.fn(),
    delete: vi.fn(),
  })),
  headers: vi.fn(async () => new Headers()),
}));

import { resetMemorySnapshotForTests } from "@/db/local-store";
import { getOrderByReferenceCode, getUserByEmail } from "@/db/repository";
import {
  getSaspayBaseUrl,
  verifySaspayWebhookSignature,
} from "@/lib/saspay";
import { POST as checkoutPost } from "@/app/api/v1/checkout/route";
import { GET as verifyGet } from "@/app/api/v1/checkout/verify/route";
import { POST as webhookPost } from "@/app/api/v1/webhooks/saspay/route";

function signSaspayPayload(rawBody: string, secret: string, timestamp: number): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
}

describe("Intégration Paiement SasPay (Checkout, Verify, Webhooks HMAC)", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetMemorySnapshotForTests();
    vi.restoreAllMocks();
    process.env.PAYMENT_MODE = "saspay";
    process.env.SASPAY_API_KEY = "sk_test_nichot_sandbox_123";
    process.env.SASPAY_WEBHOOK_SECRET = "whsec_nichot_test_secret_32chars_ok";
    delete process.env.SASPAY_API_BASE_URL;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
  });

  it("déduit l'URL Sandbox pour sk_test_ et Live pour sk_live_", () => {
    process.env.SASPAY_API_KEY = "sk_test_abc";
    expect(getSaspayBaseUrl()).toBe("https://sandbox-api.saspay.me/api/v1");

    process.env.SASPAY_API_KEY = "sk_live_abc";
    expect(getSaspayBaseUrl()).toBe("https://api.saspay.me/api/v1");
  });

  it("valide la signature HMAC-SHA256 et rejette les webhooks expirés ou falsifiés", () => {
    const secret = "my_webhook_secret_key";
    const now = 1_790_000_000;
    const rawBody = JSON.stringify({ event: "transaction.success", data: { id: "tx-1" } });
    const sig = signSaspayPayload(rawBody, secret, now);

    expect(
      verifySaspayWebhookSignature({
        rawBody,
        signatureHeader: sig,
        timestampHeader: String(now),
        secret,
        nowSeconds: now + 30,
      })
    ).toBe(true);

    // Expiré (> 300s)
    expect(
      verifySaspayWebhookSignature({
        rawBody,
        signatureHeader: sig,
        timestampHeader: String(now),
        secret,
        nowSeconds: now + 301,
      })
    ).toBe(false);

    // Corps altéré
    expect(
      verifySaspayWebhookSignature({
        rawBody: rawBody + " ",
        signatureHeader: sig,
        timestampHeader: String(now),
        secret,
        nowSeconds: now + 5,
      })
    ).toBe(false);
  });

  it("crée une session SasPay puis confirme et débloque de manière idempotente via webhook", async () => {
    const initialUser = await getUserByEmail("candidat@nichot.com");
    const initialCredits = initialUser?.cvCredits ?? 0;

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/checkout-sessions/")) {
        return new Response(
          JSON.stringify({
            success: true,
            code: 201,
            data: {
              id: "sess-uuid-001",
              slug: "abc123",
              checkout_url: "https://pay.saspay.me/checkout/abc123",
              status: "PENDING",
            },
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/payments/tx-uuid-999/verify/")) {
        return new Response(
          JSON.stringify({
            success: true,
            code: 200,
            data: {
              id: "tx-uuid-999",
              reference: "TXN-2026-999",
              status: "SUCCESS",
              currency: "XAF",
              requested_amount: "4900.00",
              debited_amount: "4900.00",
              net_amount: "4900.00",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/checkout-sessions/?")) {
        return new Response(
          JSON.stringify({
            success: true,
            code: 200,
            data: {
              count: 1,
              results: [
                {
                  id: "sess-uuid-001",
                  status: "PAID",
                  transaction: "tx-uuid-999",
                  metadata: {},
                },
              ],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("Not Found", { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    // 1. Création checkout
    const checkoutRes = await checkoutPost(
      new Request("https://www.nichot.com/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_pro",
          productRef: "cv_pro",
          email: "candidat@nichot.com",
          currency: "XAF",
          paymentMethod: "mobile_money",
          returnPath: "/tarifs",
        }),
      })
    );
    expect(checkoutRes.status).toBe(201);
    const checkoutJson = await checkoutRes.json();
    expect(checkoutJson.data.checkoutUrl).toBe("https://pay.saspay.me/checkout/abc123");
    expect(checkoutJson.data.unlocked).toBe(false);
    expect(checkoutJson.data.order.status).toBe("pending");

    const refCode = checkoutJson.data.order.referenceCode as string;

    // 2. Webhook transaction.success (sans metadata dans data, rapproché via sessions)
    const webhookBody = JSON.stringify({
      event: "transaction.success",
      data: {
        id: "tx-uuid-999",
        reference: "TXN-2026-999",
        status: "SUCCESS",
        amount: "4900.00",
        currency: "XAF",
      },
    });
    const ts = Math.floor(Date.now() / 1000);
    const sig = signSaspayPayload(webhookBody, process.env.SASPAY_WEBHOOK_SECRET!, ts);

    const whRes1 = await webhookPost(
      new Request("https://www.nichot.com/api/v1/webhooks/saspay", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Webhook-Timestamp": String(ts),
          "X-Webhook-Signature": sig,
          "X-Webhook-Event": "transaction.success",
        },
        body: webhookBody,
      })
    );
    expect(whRes1.status).toBe(200);
    const whJson1 = await whRes1.json();
    expect(whJson1.data.matched).toBe(true);
    expect(whJson1.data.status).toBe("paid");

    const afterOrder = await getOrderByReferenceCode(refCode);
    expect(afterOrder?.status).toBe("paid");
    expect(afterOrder?.externalTransactionId).toBe("tx-uuid-999");

    const afterUser = await getUserByEmail("candidat@nichot.com");
    expect(afterUser?.cvCredits).toBe(initialCredits + 10);

    // 3. Rejeu du même webhook + appel /verify : aucun double crédit !
    const whRes2 = await webhookPost(
      new Request("https://www.nichot.com/api/v1/webhooks/saspay", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Webhook-Timestamp": String(ts),
          "X-Webhook-Signature": sig,
        },
        body: webhookBody,
      })
    );
    expect(whRes2.status).toBe(200);

    const verifyRes = await verifyGet(
      new Request(`https://www.nichot.com/api/v1/checkout/verify?ref=${encodeURIComponent(refCode)}`)
    );
    expect(verifyRes.status).toBe(200);
    const verifyJson = await verifyRes.json();
    expect(verifyJson.data.unlocked).toBe(true);

    const userAfterReplay = await getUserByEmail("candidat@nichot.com");
    expect(userAfterReplay?.cvCredits).toBe(initialCredits + 10);
  });

  it("rejette un webhook non signé avec 403 et vérifie via /checkout/verify quand le retour URL arrive avant le webhook", async () => {
    const badWhRes = await webhookPost(
      new Request("https://www.nichot.com/api/v1/webhooks/saspay", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Webhook-Timestamp": String(Math.floor(Date.now() / 1000)),
          "X-Webhook-Signature": "deadbeef",
        },
        body: JSON.stringify({ event: "transaction.success", data: { id: "tx-1" } }),
      })
    );
    expect(badWhRes.status).toBe(403);

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/checkout-sessions/")) {
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                id: "sess-uuid-verify-1",
                slug: "xyz",
                checkout_url: "https://pay.saspay.me/checkout/xyz",
                status: "PENDING",
              },
            }),
            { status: 201 }
          );
        }
        if (url.includes("/checkout-sessions/sess-uuid-verify-1/status/")) {
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                id: "sess-uuid-verify-1",
                slug: "xyz",
                status: "PAID",
                transaction_id: "tx-verify-1",
                transaction_status: "SUCCESS",
                transaction_reference: "TXN-VERIFY-1",
              },
            }),
            { status: 200 }
          );
        }
        return new Response("Not Found", { status: 404 });
      })
    );

    const checkoutRes = await checkoutPost(
      new Request("https://www.nichot.com/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "program_pack",
          productRef: "canada-entree-express",
          email: "candidat@nichot.com",
          currency: "XAF",
          paymentMethod: "mobile_money",
        }),
      })
    );
    const checkoutJson = await checkoutRes.json();
    const refCode = checkoutJson.data.order.referenceCode as string;

    const verifyRes = await verifyGet(
      new Request(`https://www.nichot.com/api/v1/checkout/verify?ref=${encodeURIComponent(refCode)}`)
    );
    expect(verifyRes.status).toBe(200);
    const verifyJson = await verifyRes.json();
    expect(verifyJson.data.status).toBe("paid");
    expect(verifyJson.data.unlocked).toBe(true);
  });

  it("conserve l'origine exacte (nichot.com sans www) dans return_url et confirme via verifySaspayPayment si le statut session reste PENDING", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.nichot.com";
    let sentReturnUrl = "";

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/checkout-sessions/")) {
          const payload = JSON.parse(String(init?.body || "{}")) as { return_url?: string };
          sentReturnUrl = payload.return_url || "";
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                id: "sess-uuid-apex-1",
                slug: "apex1",
                checkout_url: "https://sandbox-checkout.saspay.me/checkout/apex1",
                status: "PENDING",
              },
            }),
            { status: 201 }
          );
        }
        if (url.includes("/checkout-sessions/sess-uuid-apex-1/status/")) {
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                id: "sess-uuid-apex-1",
                slug: "apex1",
                status: "PENDING",
                transaction_id: "tx-apex-1",
                transaction_status: "PENDING",
              },
            }),
            { status: 200 }
          );
        }
        if (url.includes("/payments/tx-apex-1/verify/")) {
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                id: "tx-apex-1",
                reference: "TXN-APEX-1",
                status: "SUCCESS",
                currency: "XAF",
              },
            }),
            { status: 200 }
          );
        }
        return new Response("Not Found", { status: 404 });
      })
    );

    const checkoutRes = await checkoutPost(
      new Request("https://nichot.com/api/v1/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          host: "nichot.com",
        },
        body: JSON.stringify({
          productType: "cv_single",
          productRef: "cv_single",
          email: "candidat@nichot.com",
          currency: "XAF",
          paymentMethod: "mobile_money",
          returnPath: "/cv-studio?standard=canada",
        }),
      })
    );
    expect(checkoutRes.status).toBe(201);
    const checkoutJson = await checkoutRes.json();
    const refCode = checkoutJson.data.order.referenceCode as string;

    expect(sentReturnUrl).toMatch(/^https:\/\/nichot\.com\/cv-studio\?/);
    expect(sentReturnUrl).toContain(`payment_ref=${encodeURIComponent(refCode)}`);

    const verifyRes = await verifyGet(
      new Request(`https://nichot.com/api/v1/checkout/verify?ref=${encodeURIComponent(refCode)}`)
    );
    expect(verifyRes.status).toBe(200);
    const verifyJson = await verifyRes.json();
    expect(verifyJson.data.status).toBe("paid");
    expect(verifyJson.data.unlocked).toBe(true);
  });
});
