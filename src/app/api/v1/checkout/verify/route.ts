import {
  getOrderByReferenceCode,
  transitionOrderStatus,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { grantOrderEntitlements } from "@/lib/checkout-fulfillment";
import { appendGuestEntitlementCookie } from "@/lib/entitlements";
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
