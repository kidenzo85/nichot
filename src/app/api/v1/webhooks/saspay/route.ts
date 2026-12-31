import {
  getOrderByExternalSessionId,
  getOrderByExternalTransactionId,
  getOrderByReferenceCode,
  listPendingOrders,
  transitionOrderStatus,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  grantOrderEntitlements,
  materializeOrderCvDraftIfNeeded,
} from "@/lib/checkout-fulfillment";
import {
  getSaspayApiKey,
  getSaspayCheckoutSessionStatus,
  getSaspayWebhookSecret,
  listSaspayCheckoutSessions,
  mapSaspayStatusToOrderStatus,
  verifySaspayPayment,
  verifySaspayWebhookSignature,
} from "@/lib/saspay";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";
import type { OrderRecord } from "@/types/domain";

interface SaspayWebhookPayload {
  event?: string;
  data?: {
    id?: string;
    reference?: string;
    status?: string;
    currency?: string;
    amount?: string;
    checkout_session?: string;
    checkout_session_id?: string;
    metadata?: Record<string, unknown>;
  };
}

async function resolveOrderForWebhook(
  data: NonNullable<SaspayWebhookPayload["data"]>
): Promise<OrderRecord | null> {
  const refFromMeta =
    data.metadata && typeof data.metadata.referenceCode === "string"
      ? data.metadata.referenceCode
      : null;
  if (refFromMeta) {
    const byRef = await getOrderByReferenceCode(refFromMeta);
    if (byRef) return byRef;
  }

  const sessionId = data.checkout_session || data.checkout_session_id;
  if (sessionId) {
    const bySession = await getOrderByExternalSessionId(sessionId);
    if (bySession) return bySession;
  }

  if (data.id) {
    const byTx = await getOrderByExternalTransactionId(data.id);
    if (byTx) return byTx;

    if (getSaspayApiKey()) {
      const sessions = await listSaspayCheckoutSessions(25).catch(() => []);
      const matched = sessions.find((s) => s.transaction === data.id);
      if (matched) {
        const byMatchedSession = await getOrderByExternalSessionId(matched.id);
        if (byMatchedSession) return byMatchedSession;
        const metaRef =
          typeof matched.metadata?.referenceCode === "string"
            ? matched.metadata.referenceCode
            : null;
        if (metaRef) {
          const byMetaRef = await getOrderByReferenceCode(metaRef);
          if (byMetaRef) return byMetaRef;
        }
      }

      const pendingOrders = await listPendingOrders(10);
      for (const pending of pendingOrders) {
        if (pending.provider !== "saspay" || !pending.externalSessionId) continue;
        const st = await getSaspayCheckoutSessionStatus(pending.externalSessionId).catch(
          () => null
        );
        if (st?.transactionId === data.id) {
          return pending;
        }
      }
    }
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const secret = getSaspayWebhookSecret();
    if (!secret) {
      return apiError(
        "WEBHOOK_NOT_CONFIGURED",
        "SASPAY_WEBHOOK_SECRET manquant côté serveur.",
        503
      );
    }

    const rawBody = await request.text();
    const signatureHeader = request.headers.get("x-webhook-signature");
    const timestampHeader = request.headers.get("x-webhook-timestamp");

    const isValid = verifySaspayWebhookSignature({
      rawBody,
      signatureHeader,
      timestampHeader,
      secret,
    });

    if (!isValid) {
      return apiError("FORBIDDEN", "Signature webhook SasPay invalide.", 403);
    }

    let payload: SaspayWebhookPayload;
    try {
      payload = JSON.parse(rawBody) as SaspayWebhookPayload;
    } catch {
      return apiError("BAD_REQUEST", "Corps JSON webhook invalide.", 400);
    }

    const eventName = (
      payload.event ||
      request.headers.get("x-webhook-event") ||
      ""
    ).toLowerCase();

    if (eventName === "webhook.test" || eventName === "transaction.created") {
      return apiSuccess({ received: true, event: eventName });
    }

    if (
      !payload.data ||
      (eventName !== "transaction.success" &&
        eventName !== "transaction.failed" &&
        eventName !== "transaction.cancelled")
    ) {
      return apiSuccess({ received: true, ignored: true, event: eventName });
    }

    const order = await resolveOrderForWebhook(payload.data);
    if (!order) {
      return apiSuccess({
        received: true,
        matched: false,
        event: eventName,
      });
    }

    const txId = payload.data.id ?? order.externalTransactionId ?? null;
    const txRef = payload.data.reference ?? order.externalReference ?? null;

    if (eventName === "transaction.success") {
      // Double vérification temps réel auprès de SasPay si la clé API est disponible
      if (txId && getSaspayApiKey()) {
        const verified = await verifySaspayPayment(txId).catch(() => null);
        if (verified && mapSaspayStatusToOrderStatus(null, verified.status) !== "paid") {
          return apiSuccess({
            received: true,
            matched: true,
            verifiedStatus: verified.status,
            unlocked: false,
          });
        }
      }

      const { order: updated, transitioned } = await transitionOrderStatus({
        orderId: order.id,
        nextStatus: "paid",
        onlyFrom: ["pending"],
        externalTransactionId: txId,
        externalReference: txRef,
      });

      if (transitioned && updated) {
        await grantOrderEntitlements(updated);
        await materializeOrderCvDraftIfNeeded(updated);
        await recordServerAnalyticsEvent({
          request,
          eventName: "checkout_paid",
          category: "commerce",
          userId: updated.userId,
          metadata: {
            productType: updated.productType,
            productRef: updated.productRef,
            amountXaf: updated.amountXaf,
            amountEur: updated.amountEur,
            provider: "saspay",
            source: "webhook",
          },
        });
      }

      return apiSuccess({
        received: true,
        matched: true,
        orderId: order.id,
        status: "paid",
        unlocked: transitioned || order.status === "paid",
      });
    }

    const nextStatus =
      eventName === "transaction.cancelled" ? "cancelled" : "failed";

    const { transitioned: failTransitioned } = await transitionOrderStatus({
      orderId: order.id,
      nextStatus,
      onlyFrom: ["pending"],
      externalTransactionId: txId,
      externalReference: txRef,
    });
    if (failTransitioned) {
      await recordServerAnalyticsEvent({
        request,
        eventName: "checkout_failed",
        category: "commerce",
        userId: order.userId,
        metadata: {
          productType: order.productType,
          status: nextStatus,
          provider: "saspay",
          source: "webhook",
        },
      });
    }

    return apiSuccess({
      received: true,
      matched: true,
      orderId: order.id,
      status: nextStatus,
      unlocked: false,
    });
  } catch (err) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : "Erreur lors du traitement du webhook SasPay.";
    return apiError("INTERNAL_ERROR", message, 500);
  }
}
