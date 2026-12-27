import {
  getOrderByReferenceCode,
  transitionOrderStatus,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { grantOrderEntitlements } from "@/lib/checkout-fulfillment";
import { appendGuestEntitlementCookie } from "@/lib/entitlements";
import {
  capturePaypalOrder,
  getPaypalOrder,
  isPaypalConfigured,
  mapPaypalStatusToOrderStatus,
} from "@/lib/paypal";
import {
  getSaspayApiKey,
  getSaspayCheckoutSessionStatus,
  mapSaspayStatusToOrderStatus,
} from "@/lib/saspay";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const ref = url.searchParams.get("ref")?.trim() || "";
    const isCancelledRedirect = url.searchParams.get("cancelled") === "1";
    if (!ref) {
      return apiError("VALIDATION_ERROR", "Référence de commande manquante.", 400);
    }

    const order = await getOrderByReferenceCode(ref);
    if (!order) {
      return apiError("NOT_FOUND", "Commande introuvable.", 404);
    }

    if (order.status === "paid") {
      await appendGuestEntitlementCookie(order.referenceCode);
      return apiSuccess(
        { order, status: "paid", unlocked: true },
        "Paiement confirmé ! Votre accès est activé."
      );
    }

    if (
      order.provider === "paypal" &&
      order.externalSessionId &&
      order.status === "pending" &&
      isPaypalConfigured()
    ) {
      const paypalOrder = await getPaypalOrder(order.externalSessionId);

      if (paypalOrder.status === "APPROVED") {
        const capture = await capturePaypalOrder(order.externalSessionId);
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
              },
            });
          }
          await appendGuestEntitlementCookie((updated || order).referenceCode);
          return apiSuccess(
            {
              order: updated || order,
              status: "paid",
              unlocked: true,
            },
            "Paiement confirmé ! Votre accès est activé."
          );
        }

        if (mapped === "failed" || mapped === "cancelled") {
          const { order: updated, transitioned } = await transitionOrderStatus({
            orderId: order.id,
            nextStatus: mapped,
            onlyFrom: ["pending"],
            externalTransactionId: capture.captureId,
            externalReference: capture.orderId,
          });
          if (transitioned && updated) {
            await recordServerAnalyticsEvent({
              request,
              eventName: "checkout_failed",
              category: "commerce",
              userId: updated.userId,
              metadata: {
                productType: updated.productType,
                status: mapped,
                provider: "paypal",
              },
            });
          }
          return apiSuccess(
            {
              order: updated || order,
              status: mapped,
              unlocked: false,
            },
            mapped === "cancelled"
              ? "Paiement PayPal annulé."
              : "Le paiement PayPal n'a pas abouti."
          );
        }
      } else if (paypalOrder.status === "COMPLETED") {
        const mapped = mapPaypalStatusToOrderStatus(
          paypalOrder.status,
          paypalOrder.captureStatus
        );
        if (mapped === "paid") {
          const { order: updated, transitioned } = await transitionOrderStatus({
            orderId: order.id,
            nextStatus: "paid",
            onlyFrom: ["pending"],
            externalTransactionId: paypalOrder.captureId,
            externalReference: paypalOrder.id,
          });
          if (transitioned && updated) {
            await grantOrderEntitlements(updated);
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
              },
            });
          }
          await appendGuestEntitlementCookie((updated || order).referenceCode);
          return apiSuccess(
            {
              order: updated || order,
              status: "paid",
              unlocked: true,
            },
            "Paiement confirmé ! Votre accès est activé."
          );
        }
      } else if (
        paypalOrder.status === "VOIDED" ||
        (isCancelledRedirect &&
          (paypalOrder.status === "CREATED" ||
            paypalOrder.status === "PAYER_ACTION_REQUIRED" ||
            paypalOrder.status === "SAVED"))
      ) {
        const { order: updated, transitioned } = await transitionOrderStatus({
          orderId: order.id,
          nextStatus: "cancelled",
          onlyFrom: ["pending"],
          externalReference: paypalOrder.id,
        });
        if (transitioned && updated) {
          await recordServerAnalyticsEvent({
            request,
            eventName: "checkout_failed",
            category: "commerce",
            userId: updated.userId,
            metadata: {
              productType: updated.productType,
              status: "cancelled",
              provider: "paypal",
            },
          });
        }
        return apiSuccess(
          {
            order: updated || order,
            status: "cancelled",
            unlocked: false,
          },
          "Paiement PayPal annulé."
        );
      }
    }

    if (
      order.provider === "saspay" &&
      order.externalSessionId &&
      order.status === "pending" &&
      getSaspayApiKey()
    ) {
      const saspayStatus = await getSaspayCheckoutSessionStatus(
        order.externalSessionId
      );
      const mapped = mapSaspayStatusToOrderStatus(
        saspayStatus.status,
        saspayStatus.transactionStatus
      );

      if (mapped === "paid") {
        const { order: updated, transitioned } = await transitionOrderStatus({
          orderId: order.id,
          nextStatus: "paid",
          onlyFrom: ["pending"],
          externalTransactionId: saspayStatus.transactionId,
          externalReference: saspayStatus.transactionReference,
        });
        if (transitioned && updated) {
          await grantOrderEntitlements(updated);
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
              provider: updated.provider || "saspay",
            },
          });
        }
        await appendGuestEntitlementCookie((updated || order).referenceCode);
        return apiSuccess(
          {
            order: updated || order,
            status: "paid",
            unlocked: true,
          },
          "Paiement confirmé ! Votre accès est activé."
        );
      }

      if (mapped === "failed" || mapped === "cancelled") {
        const { order: updated, transitioned } = await transitionOrderStatus({
          orderId: order.id,
          nextStatus: mapped,
          onlyFrom: ["pending"],
          externalTransactionId: saspayStatus.transactionId,
          externalReference: saspayStatus.transactionReference,
        });
        if (transitioned && updated) {
          await recordServerAnalyticsEvent({
            request,
            eventName: "checkout_failed",
            category: "commerce",
            userId: updated.userId,
            metadata: {
              productType: updated.productType,
              status: mapped,
              provider: updated.provider || "saspay",
            },
          });
        }
        return apiSuccess(
          {
            order: updated || order,
            status: mapped,
            unlocked: false,
          },
          mapped === "cancelled"
            ? "Paiement annulé ou expiré."
            : "Le paiement n'a pas abouti."
        );
      }
    }

    return apiSuccess(
      {
        order,
        status: order.status,
        unlocked: false,
      },
      "Paiement en attente de confirmation."
    );
  } catch (err) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : "Impossible de vérifier la commande.";
    return apiError("INTERNAL_ERROR", message, 500);
  }
}
