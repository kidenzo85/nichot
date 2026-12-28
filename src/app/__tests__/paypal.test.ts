// @vitest-environment node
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
import { getPaypalDisplayCharge } from "@/lib/currency";
import {
  getPaypalBaseUrl,
  resetPaypalTokenCacheForTests,
  resolvePaypalChargeQuote,
} from "@/lib/paypal";
import { POST as checkoutPost } from "@/app/api/v1/checkout/route";
import { GET as verifyGet } from "@/app/api/v1/checkout/verify/route";
import { POST as paypalWebhookPost } from "@/app/api/v1/webhooks/paypal/route";

describe("Intégration Paiement PayPal & Carte (Orders v2, Devises, Verify, Webhooks)", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    resetMemorySnapshotForTests();
    resetPaypalTokenCacheForTests();
    vi.restoreAllMocks();
    process.env.PAYMENT_MODE = "saspay";
    process.env.SASPAY_API_KEY = "sk_test_saspay_for_mobile_money";
    process.env.PAYPAL_MODE = "sandbox";
    process.env.PAYPAL_CLIENT_ID = "paypal_sandbox_client_id";
    process.env.PAYPAL_CLIENT_SECRET = "paypal_sandbox_secret";
    process.env.PAYPAL_WEBHOOK_ID = "WH-TEST-PAYPAL-001";
    delete process.env.PAYPAL_API_BASE_URL;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetPaypalTokenCacheForTests();
    vi.unstubAllGlobals();
  });

  it("déduit l'URL Sandbox ou Live selon PAYPAL_MODE", () => {
    process.env.PAYPAL_MODE = "sandbox";
    expect(getPaypalBaseUrl()).toBe("https://api-m.sandbox.paypal.com");

    process.env.PAYPAL_MODE = "live";
    expect(getPaypalBaseUrl()).toBe("https://api-m.paypal.com");
  });

  it("convertit XAF en EUR et conserve EUR, USD et CAD pour PayPal", () => {
    expect(
      resolvePaypalChargeQuote({ currency: "XAF", amountEur: 8, chargeAmount: 4900 })
    ).toEqual({ currency: "EUR", amount: 8 });
    expect(
      resolvePaypalChargeQuote({ currency: "EUR", amountEur: 8, chargeAmount: 8 })
    ).toEqual({ currency: "EUR", amount: 8 });
    expect(
      resolvePaypalChargeQuote({ currency: "USD", amountEur: 8, chargeAmount: 9 })
    ).toEqual({ currency: "USD", amount: 9 });
    expect(
      resolvePaypalChargeQuote({ currency: "CAD", amountEur: 8, chargeAmount: 12 })
    ).toEqual({ currency: "CAD", amount: 12 });

    const xafDisplay = getPaypalDisplayCharge({
      eur: 8,
      currency: "XAF",
      locale: "fr",
    });
    expect(xafDisplay.billingCurrency).toBe("EUR");
    expect(xafDisplay.isConvertedFromXaf).toBe(true);
    expect(xafDisplay.formatted).toBe("8 €");

    const usdDisplay = getPaypalDisplayCharge({
      eur: 10,
      currency: "USD",
      locale: "en",
      rates: { USD: 1.1 },
    });
    expect(usdDisplay.billingCurrency).toBe("USD");
    expect(usdDisplay.isConvertedFromXaf).toBe(false);
    expect(usdDisplay.amount).toBe(11);
  });

  it("refuse le fallback simulation si PAYMENT_MODE!=simulation et PayPal non configuré", async () => {
    delete process.env.PAYPAL_CLIENT_ID;
    delete process.env.PAYPAL_CLIENT_SECRET;

    const res = await checkoutPost(
      new Request("https://www.nichot.com/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_pro",
          productRef: "cv_pro",
          email: "candidat@nichot.com",
          currency: "EUR",
          paymentMethod: "paypal",
          returnPath: "/tarifs",
        }),
      })
    );

    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error.code).toBe("PAYMENT_GATEWAY_NOT_CONFIGURED");
  });

  it("crée une commande PayPal en EUR pour un utilisateur XAF puis capture et crédite de manière idempotente via /verify", async () => {
    const initialUser = await getUserByEmail("candidat@nichot.com");
    const initialCredits = initialUser?.cvCredits ?? 0;

    let createdOrderPayload: Record<string, unknown> | null = null;
    let captureCount = 0;

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/v1/oauth2/token")) {
        return new Response(
          JSON.stringify({ access_token: "pp-token-123", expires_in: 3600 }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/v2/checkout/orders")) {
        createdOrderPayload = JSON.parse(String(init?.body || "{}")) as Record<
          string,
          unknown
        >;
        return new Response(
          JSON.stringify({
            id: "PP-ORDER-001",
            status: "PAYER_ACTION_REQUIRED",
            links: [
              {
                rel: "payer-action",
                href: "https://www.sandbox.paypal.com/checkoutnow?token=PP-ORDER-001",
              },
            ],
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/v2/checkout/orders/PP-ORDER-001")) {
        return new Response(
          JSON.stringify({
            id: "PP-ORDER-001",
            status: captureCount > 0 ? "COMPLETED" : "APPROVED",
            purchase_units: [
              {
                custom_id: "NCH-REF",
                ...(captureCount > 0
                  ? {
                      payments: {
                        captures: [
                          {
                            id: "PP-CAP-001",
                            status: "COMPLETED",
                            amount: { currency_code: "EUR", value: "8.00" },
                          },
                        ],
                      },
                    }
                  : {}),
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/v2/checkout/orders/PP-ORDER-001/capture")) {
        captureCount += 1;
        return new Response(
          JSON.stringify({
            id: "PP-ORDER-001",
            status: "COMPLETED",
            purchase_units: [
              {
                custom_id: "NCH-REF",
                payments: {
                  captures: [
                    {
                      id: "PP-CAP-001",
                      status: "COMPLETED",
                      amount: { currency_code: "EUR", value: "8.00" },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("Not Found", { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    // 1. Lancement checkout en XAF avec option PayPal / Carte -> facture en EUR
    const checkoutRes = await checkoutPost(
      new Request("https://www.nichot.com/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_pro",
          productRef: "cv_pro",
          email: "candidat@nichot.com",
          currency: "XAF",
          paymentMethod: "paypal",
          returnPath: "/tarifs",
          locale: "fr",
        }),
      })
    );

    expect(checkoutRes.status).toBe(201);
    const checkoutJson = await checkoutRes.json();
    expect(checkoutJson.data.provider).toBe("paypal");
    expect(checkoutJson.data.chargedCurrency).toBe("EUR");
    expect(checkoutJson.data.chargedAmount).toBe(8);
    expect(checkoutJson.data.order.currency).toBe("EUR");
    expect(checkoutJson.data.order.paymentMethod).toBe("paypal");
    expect(checkoutJson.data.checkoutUrl).toBe(
      "https://www.sandbox.paypal.com/checkoutnow?token=PP-ORDER-001"
    );

    const units = (createdOrderPayload as { purchase_units?: Array<{ amount: { currency_code: string; value: string } }> } | null)
      ?.purchase_units;
    expect(units?.[0]?.amount.currency_code).toBe("EUR");
    expect(units?.[0]?.amount.value).toBe("8.00");

    const refCode = checkoutJson.data.order.referenceCode as string;

    // 2. Retour utilisateur -> /verify capture l'ordre PayPal et accorde les crédits
    const verifyRes1 = await verifyGet(
      new Request(
        `https://www.nichot.com/api/v1/checkout/verify?ref=${encodeURIComponent(refCode)}`
      )
    );
    expect(verifyRes1.status).toBe(200);
    const verifyJson1 = await verifyRes1.json();
    expect(verifyJson1.data.status).toBe("paid");
    expect(verifyJson1.data.unlocked).toBe(true);
    expect(captureCount).toBe(1);

    const storedOrder = await getOrderByReferenceCode(refCode);
    expect(storedOrder?.status).toBe("paid");
    expect(storedOrder?.externalTransactionId).toBe("PP-CAP-001");

    const afterUser = await getUserByEmail("candidat@nichot.com");
    expect(afterUser?.cvCredits).toBe(initialCredits + 10);

    // 3. Rejeu de /verify -> aucun double crédit
    const verifyRes2 = await verifyGet(
      new Request(
        `https://www.nichot.com/api/v1/checkout/verify?ref=${encodeURIComponent(refCode)}`
      )
    );
    expect(verifyRes2.status).toBe(200);
    expect(captureCount).toBe(1);

    const replayUser = await getUserByEmail("candidat@nichot.com");
    expect(replayUser?.cvCredits).toBe(initialCredits + 10);
  });

  it("facture directement en USD lorsque la devise utilisateur est USD", async () => {
    let billedAmount: { currency_code: string; value: string } | null = null;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/v1/oauth2/token")) {
          return new Response(
            JSON.stringify({ access_token: "pp-token-usd", expires_in: 3600 }),
            { status: 200 }
          );
        }
        if (url.endsWith("/v2/checkout/orders")) {
          const parsed = JSON.parse(String(init?.body || "{}")) as {
            purchase_units: Array<{ amount: { currency_code: string; value: string } }>;
          };
          billedAmount = parsed.purchase_units[0].amount;
          return new Response(
            JSON.stringify({
              id: "PP-ORDER-USD",
              status: "PAYER_ACTION_REQUIRED",
              links: [
                {
                  rel: "payer-action",
                  href: "https://www.sandbox.paypal.com/checkoutnow?token=PP-ORDER-USD",
                },
              ],
            }),
            { status: 201 }
          );
        }
        return new Response("Not Found", { status: 404 });
      })
    );

    const res = await checkoutPost(
      new Request("https://www.nichot.com/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_single",
          productRef: "cv_single",
          email: "candidat@nichot.com",
          currency: "USD",
          paymentMethod: "paypal",
          returnPath: "/en/pricing",
          locale: "en",
        }),
      })
    );

    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.data.chargedCurrency).toBe("USD");
    expect(billedAmount).toEqual({
      currency_code: "USD",
      value: `${Number(json.data.chargedAmount).toFixed(2)}`,
    });
  });

  it("marque une commande annulée immédiatement si cancelled=1 est reçu après annulation sur PayPal", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/v1/oauth2/token")) {
          return new Response(
            JSON.stringify({ access_token: "pp-token-cancel", expires_in: 3600 }),
            { status: 200 }
          );
        }
        if (url.endsWith("/v2/checkout/orders")) {
          return new Response(
            JSON.stringify({
              id: "PP-ORDER-CANCEL",
              status: "PAYER_ACTION_REQUIRED",
              links: [
                {
                  rel: "payer-action",
                  href: "https://www.sandbox.paypal.com/checkoutnow?token=PP-ORDER-CANCEL",
                },
              ],
            }),
            { status: 201 }
          );
        }
        if (url.endsWith("/v2/checkout/orders/PP-ORDER-CANCEL")) {
          return new Response(
            JSON.stringify({
              id: "PP-ORDER-CANCEL",
              status: "PAYER_ACTION_REQUIRED",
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
          productType: "cv_single",
          productRef: "cv_single",
          email: "candidat@nichot.com",
          currency: "EUR",
          paymentMethod: "paypal",
        }),
      })
    );
    const checkoutJson = await checkoutRes.json();
    const refCode = checkoutJson.data.order.referenceCode as string;

    const verifyRes = await verifyGet(
      new Request(
        `https://www.nichot.com/api/v1/checkout/verify?ref=${encodeURIComponent(refCode)}&cancelled=1`
      )
    );
    expect(verifyRes.status).toBe(200);
    const verifyJson = await verifyRes.json();
    expect(verifyJson.data.status).toBe("cancelled");
    expect(verifyJson.data.unlocked).toBe(false);
  });

  it("rejette un webhook PayPal non vérifié (403) et traite PAYMENT.CAPTURE.COMPLETED de façon idempotente", async () => {
    let verifySignatureResult = "FAILURE";

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/v1/oauth2/token")) {
          return new Response(
            JSON.stringify({ access_token: "pp-token-wh", expires_in: 3600 }),
            { status: 200 }
          );
        }
        if (url.endsWith("/v2/checkout/orders")) {
          return new Response(
            JSON.stringify({
              id: "PP-ORDER-WH-1",
              status: "PAYER_ACTION_REQUIRED",
              links: [
                {
                  rel: "payer-action",
                  href: "https://www.sandbox.paypal.com/checkoutnow?token=PP-ORDER-WH-1",
                },
              ],
            }),
            { status: 201 }
          );
        }
        if (url.endsWith("/v1/notifications/verify-webhook-signature")) {
          return new Response(
            JSON.stringify({ verification_status: verifySignatureResult }),
            { status: 200 }
          );
        }
        return new Response("Not Found", { status: 404 });
      })
    );

    const initialUser = await getUserByEmail("candidat@nichot.com");
    const initialCredits = initialUser?.cvCredits ?? 0;

    const checkoutRes = await checkoutPost(
      new Request("https://www.nichot.com/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_pro",
          productRef: "cv_pro",
          email: "candidat@nichot.com",
          currency: "CAD",
          paymentMethod: "paypal",
        }),
      })
    );
    const checkoutJson = await checkoutRes.json();
    const refCode = checkoutJson.data.order.referenceCode as string;

    const webhookEvent = {
      event_type: "PAYMENT.CAPTURE.COMPLETED",
      resource: {
        id: "PP-CAP-WH-99",
        status: "COMPLETED",
        custom_id: refCode,
        supplementary_data: {
          related_ids: {
            order_id: "PP-ORDER-WH-1",
          },
        },
      },
    };

    const badRes = await paypalWebhookPost(
      new Request("https://www.nichot.com/api/v1/webhooks/paypal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(webhookEvent),
      })
    );
    expect(badRes.status).toBe(403);

    verifySignatureResult = "SUCCESS";
    const okRes = await paypalWebhookPost(
      new Request("https://www.nichot.com/api/v1/webhooks/paypal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "paypal-transmission-id": "tx-id-1",
          "paypal-transmission-time": new Date().toISOString(),
          "paypal-transmission-sig": "sig-valid",
          "paypal-cert-url": "https://api.sandbox.paypal.com/cert.pem",
          "paypal-auth-algo": "SHA256withRSA",
        },
        body: JSON.stringify(webhookEvent),
      })
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.data.matched).toBe(true);
    expect(okJson.data.status).toBe("paid");

    const updatedUser = await getUserByEmail("candidat@nichot.com");
    expect(updatedUser?.cvCredits).toBe(initialCredits + 10);
  });

  it("route paymentMethod='card' vers PayPal Orders v2 tout en conservant paymentMethod='card' sur la commande", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/v1/oauth2/token")) {
        return new Response(
          JSON.stringify({ access_token: "pp-token-card", expires_in: 3600 }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/v2/checkout/orders")) {
        return new Response(
          JSON.stringify({
            id: "PP-CARD-ORDER-001",
            status: "PAYER_ACTION_REQUIRED",
            links: [
              {
                rel: "payer-action",
                href: "https://www.sandbox.paypal.com/checkoutnow?token=PP-CARD-ORDER-001",
              },
            ],
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("Not Found", { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    const checkoutRes = await checkoutPost(
      new Request("https://www.nichot.com/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_pro",
          productRef: "cv_pro",
          email: "card.buyer@nichot.com",
          currency: "XAF",
          paymentMethod: "card",
          returnPath: "/tarifs",
          locale: "fr",
        }),
      })
    );

    expect(checkoutRes.status).toBe(201);
    const checkoutJson = await checkoutRes.json();
    expect(checkoutJson.data.provider).toBe("paypal");
    expect(checkoutJson.data.order.paymentMethod).toBe("card");

    const refCode = checkoutJson.data.order.referenceCode as string;
    const savedOrder = await getOrderByReferenceCode(refCode);
    expect(savedOrder?.paymentMethod).toBe("card");
  });
});
