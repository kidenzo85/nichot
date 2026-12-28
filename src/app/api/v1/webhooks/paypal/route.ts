import {
  getOrderByExternalSessionId,
  getOrderByExternalTransactionId,
  getOrderByReferenceCode,
  transitionOrderStatus,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  grantOrderEntitlements,
  materializeOrderCvDraftIfNeeded,
} from "@/lib/checkout-fulfillment";
import {
  capturePaypalOrder,
  getPaypalWebhookId,
  isPaypalConfigured,
  mapPaypalStatusToOrderStatus,
  verifyPaypalWebhookSignature,
} from "@/lib/paypal";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";
import type { OrderRecord } from "@/types/domain";

interface PaypalWebhookPayload {
  event_type?: string;
  resource?: {
    id?: string;
    status?: string;
    custom_id?: string;
    purchase_units?: Array<{
      custom_id?: string;
      reference_id?: string;
    }>;
    supplementary_data?: {
      related_ids?: {
        order_id?: string;
      };
    };
  };
}

async function resolveOrderForPaypalWebhook(
  resource: NonNullable<PaypalWebhookPayload["resource"]>
): Promise<OrderRecord | null> {
  const unitCustomId = Array.isArray(resource.purchase_units)
    ? resource.purchase_units[0]?.custom_id || resource.purchase_units[0]?.reference_id
    : null;
  const referenceCode = resource.custom_id || unitCustomId || null;

  if (referenceCode) {
    const byRef = await getOrderByReferenceCode(referenceCode);
    if (byRef) return byRef;
  }

  const relatedOrderId = resource.supplementary_data?.related_ids?.order_id;
  if (relatedOrderId) {
    const bySession = await getOrderByExternalSessionId(relatedOrderId);
    if (bySession) return bySession;
  }

  if (resource.id) {
    const bySession = await getOrderByExternalSessionId(resource.id);
    if (bySession) return bySession;
    const byTx = await getOrderByExternalTransactionId(resource.id);
    if (byTx) return byTx;
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const webhookId = getPaypalWebhookId();
    if (!webhookId || !isPaypalConfigured()) {
      return apiError(
        "WEBHOOK_NOT_CONFIGURED",
        "PAYPAL_WEBHOOK_ID ou identifiants PayPal manquants côté serveur.",
        503
      );
    }

    const rawBody = await request.text();
    let payload: PaypalWebhookPayload;
    try {
      payload = JSON.parse(rawBody) as PaypalWebhookPayload;
    } catch {
      return apiError("BAD_REQUEST", "Corps JSON webhook PayPal invalide.", 400);
    }

    const isValid = await verifyPaypalWebhookSignature({
      headers: request.headers,
      eventBody: payload,
      webhookId,
    });
    if (!isValid) {
      return apiError("FORBIDDEN", "Signature webhook PayPal invalide.", 403);
    }

    const eventType = (payload.event_type || "").toUpperCase();
    const resource = payload.resource;
    if (!resource) {
      return apiSuccess({ received: true, ignored: true, eventType });
    }

    const order = await resolveOrderForPaypalWebhook(resource);
    if (!order || order.provider !== "paypal") {
      return apiSuccess({ received: true, matched: false, eventType });
    }

    if (eventType === "CHECKOUT.ORDER.APPROVED") {
      const paypalOrderId = resource.id || order.externalSessionId;
      if (!paypalOrderId) {
        return apiSuccess({ received: true, matched: true, unlocked: false });
      }

      const capture = await capturePaypalOrder(paypalOrderId);
      const mapped = mapPaypalStatusToOrderStatus(
        capture.orderStatus,
        capture.captureStatus
      );

      if (mapped === "paid") {
        const { order: updated, transitioned } = await transitionOrderStatus({
          orderId: order.id,
          nextStatus: "paid",
          onlyFrom: ["pending"],
          externalTransactionId: capture.captureId,
          externalReference: capture.orderId,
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
              currency: updated.currency,
              provider: "paypal",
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

      return apiSuccess({
        received: true,
        matched: true,
        orderId: order.id,
        status: mapped,
        unlocked: false,
      });
    }

    if (eventType === "PAYMENT.CAPTURE.COMPLETED") {
      const captureStatus = (resource.status || "COMPLETED").toUpperCase();
      if (captureStatus !== "COMPLETED") {
        return apiSuccess({
          received: true,
          matched: true,
          orderId: order.id,
          status: "pending",
          unlocked: false,
        });
      }

      const relatedOrderId =
        resource.supplementary_data?.related_ids?.order_id ||
        order.externalSessionId;

      const { order: updated, transitioned } = await transitionOrderStatus({
        orderId: order.id,
        nextStatus: "paid",
        onlyFrom: ["pending"],
        externalTransactionId: resource.id ?? order.externalTransactionId ?? null,
        externalReference: relatedOrderId ?? order.externalReference ?? null,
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
            currency: updated.currency,
            provider: "paypal",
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

    if (
      eventType === "PAYMENT.CAPTURE.DENIED" ||
      eventType === "PAYMENT.CAPTURE.DECLINED" ||
      eventType === "CHECKOUT.ORDER.VOIDED"
    ) {
      const nextStatus =
        eventType === "CHECKOUT.ORDER.VOIDED" ? "cancelled" : "failed";
      const { transitioned } = await transitionOrderStatus({
        orderId: order.id,
        nextStatus,
        onlyFrom: ["pending"],
        externalTransactionId: resource.id ?? order.externalTransactionId ?? null,
        externalReference:
          resource.supplementary_data?.related_ids?.order_id ??
          order.externalReference ??
          null,
      });
      if (transitioned) {
        await recordServerAnalyticsEvent({
          request,
          eventName: "checkout_failed",
          category: "commerce",
          userId: order.userId,
          metadata: {
            productType: order.productType,
            status: nextStatus,
            provider: "paypal",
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
    }

    return apiSuccess({ received: true, ignored: true, eventType });
  } catch (err) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : "Erreur lors du traitement du webhook PayPal.";
    return apiError("INTERNAL_ERROR", message, 500);
  }
}
