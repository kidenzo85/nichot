import {
  getCvProfileByOrderId,
  getOrderById,
  getOrderByReferenceCode,
  getPlatformPricingConfig,
  transitionOrderStatus,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession } from "@/lib/auth";
import {
  getGrantedCreditsForProduct,
  grantOrderEntitlements,
  materializeOrderCvDraftIfNeeded,
} from "@/lib/checkout-fulfillment";
import { computeCvUnlockFingerprint } from "@/lib/cv-fingerprint";
import {
  appendGuestEntitlementCookie,
  appendGuestTokenCookie,
  appendUnlockedCvFingerprintCookie,
  getGuestAccessHashesFromCookie,
  getGuestEntitlementRefsFromCookie,
  getGuestTokensFromCookie,
  getPendingCheckoutRefsFromCookie,
  hashGuestAccessToken,
  resolveViewerEntitlements,
  signReceiptAccessToken,
  verifyReceiptAccessToken,
} from "@/lib/entitlements";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { sendGuestCvReceiptEmail } from "@/lib/mailer";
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
  verifySaspayPayment,
} from "@/lib/saspay";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";
import type { CvProfileRecord, OrderRecord } from "@/types/domain";

async function grantVerifiedBrowserCookieIfEligible(
  targetOrder: OrderRecord,
  transitioned: boolean,
  fingerprintToUnlock?: string | null
): Promise<boolean> {
  const [session, pendingRefs, existingRefs, guestHashes] = await Promise.all([
    getCurrentSession().catch(() => null),
    getPendingCheckoutRefsFromCookie(),
    getGuestEntitlementRefsFromCookie(),
    getGuestAccessHashesFromCookie(),
  ]);

  const matchesGuestNonce = Boolean(
    targetOrder.checkoutNonceHash && guestHashes.includes(targetOrder.checkoutNonceHash)
  );
  const hasInitiatorCookie =
    pendingRefs.includes(targetOrder.referenceCode) ||
    existingRefs.includes(targetOrder.referenceCode) ||
    matchesGuestNonce;

  if (targetOrder.userId) {
    const isOwnerSession = Boolean(session && session.userId === targetOrder.userId);
    if (!session && (pendingRefs.includes(targetOrder.referenceCode) || matchesGuestNonce)) {
      await appendGuestEntitlementCookie(targetOrder.referenceCode);
      if (fingerprintToUnlock) {
        await appendUnlockedCvFingerprintCookie(fingerprintToUnlock);
      }
      return true;
    }
    if (isOwnerSession && fingerprintToUnlock) {
      await appendUnlockedCvFingerprintCookie(fingerprintToUnlock);
    }
    return isOwnerSession;
  }

  if (hasInitiatorCookie || transitioned) {
    await appendGuestEntitlementCookie(targetOrder.referenceCode);
    if (fingerprintToUnlock) {
      await appendUnlockedCvFingerprintCookie(fingerprintToUnlock);
    }
    return true;
  }

  return false;
}

async function finalizePaidVerifyResult(params: {
  request: Request;
  order: OrderRecord;
  claimedToUser?: boolean;
  transitioned: boolean;
}) {
  const { request, order, claimedToUser = false, transitioned } = params;
  const boundCvProfile: CvProfileRecord | null =
    (await materializeOrderCvDraftIfNeeded(order)) ??
    (order.boundCvProfileId
      ? await getCvProfileByOrderId(order.id).catch(() => null)
      : null);

  const cookieOrder =
    claimedToUser && !order.userId ? { ...order, userId: "claimed" } : order;
  const browserEligible = await grantVerifiedBrowserCookieIfEligible(
    cookieOrder,
    transitioned,
    boundCvProfile?.fingerprint ?? null
  );

  if (browserEligible && boundCvProfile) {
    const profileFingerprint = computeCvUnlockFingerprint({
      standardCountry: boundCvProfile.standardCountry,
      mode: boundCvProfile.mode,
      templateId: boundCvProfile.templateId,
      targetJobId: boundCvProfile.targetJobId,
      targetProgramSlug: boundCvProfile.targetProgramSlug,
      cvLanguage: boundCvProfile.cvLanguage,
      fullName: boundCvProfile.fullName,
      email: boundCvProfile.email,
      phone: boundCvProfile.phone,
      location: boundCvProfile.location,
      headline: boundCvProfile.headline,
      summary: boundCvProfile.summary,
      experiences: boundCvProfile.experiences,
      education: boundCvProfile.education,
      skills: boundCvProfile.skills,
      certifications: boundCvProfile.certifications,
      languages: boundCvProfile.languages,
      programMeta: boundCvProfile.programMeta,
    });
    if (profileFingerprint !== boundCvProfile.fingerprint) {
      await appendUnlockedCvFingerprintCookie(profileFingerprint);
    }
  }

  let receiptToken: string | null = null;
  if (browserEligible && boundCvProfile) {
    const rawGuestTokens = await getGuestTokensFromCookie().catch(() => []);
    const matchedGuestToken = order.checkoutNonceHash
      ? rawGuestTokens.find((t) => hashGuestAccessToken(t) === order.checkoutNonceHash)
      : rawGuestTokens[0];
    if (matchedGuestToken || !order.checkoutNonceHash) {
      receiptToken = await signReceiptAccessToken({
        referenceCode: order.referenceCode,
        guestToken: matchedGuestToken ?? null,
        cvId: boundCvProfile.id,
      }).catch(() => null);
    }
  }

  if (transitioned && boundCvProfile && receiptToken) {
    const reqOrigin = new URL(request.url).origin;
    const baseUrl =
      reqOrigin.includes("localhost") || reqOrigin.includes("127.0.0.1")
        ? reqOrigin
        : await resolveRequestSiteUrl().catch(() => reqOrigin);
    const localePrefix = boundCvProfile.cvLanguage === "en" ? "/en" : "";
    const recoveryUrl = `${baseUrl}${localePrefix}/cv-studio?receipt=${encodeURIComponent(
      receiptToken
    )}`;
    const pdfDownloadUrl = `${baseUrl}/api/v1/cv/pdf?cvId=${encodeURIComponent(
      boundCvProfile.id
    )}&receipt=${encodeURIComponent(receiptToken)}`;
    void sendGuestCvReceiptEmail({
      to: order.email,
      candidateName: boundCvProfile.fullName,
      referenceCode: order.referenceCode,
      resumeTitle: boundCvProfile.title,
      recoveryUrl,
      pdfDownloadUrl,
      locale: boundCvProfile.cvLanguage ?? "fr",
    });
  }

  let hasAllAccessPass = false;
  let cvCreditsRemaining = 0;
  let unlockedProgramSlugs: string[] = [];

  if (browserEligible) {
    const [freshOrder, ent, pricing] = await Promise.all([
      getOrderById(order.id).catch(() => null),
      resolveViewerEntitlements().catch(() => null),
      getPlatformPricingConfig().catch(() => null),
    ]);
    const effectiveOrder = freshOrder ?? order;
    const isPassOrder =
      effectiveOrder.productType === "monthly_pass" ||
      effectiveOrder.productType === "horizon_pass";
    hasAllAccessPass = Boolean(ent?.hasAllAccessPass || isPassOrder);

    const alreadyCountedInGuest = Boolean(
      ent?.guestPaidOrders.some((o) => o.id === effectiveOrder.id)
    );
    const remainingOnOrder = Math.max(
      0,
      getGrantedCreditsForProduct(effectiveOrder.productType, pricing) -
        (effectiveOrder.consumedCredits ?? 0)
    );
    cvCreditsRemaining = ent?.cvCreditsRemaining ?? 0;
    if (!effectiveOrder.userId && !alreadyCountedInGuest) {
      cvCreditsRemaining += remainingOnOrder;
    } else if (
      effectiveOrder.userId &&
      !ent?.user &&
      !alreadyCountedInGuest
    ) {
      cvCreditsRemaining += remainingOnOrder;
    }

    unlockedProgramSlugs = Array.from(
      new Set([
        ...(ent?.unlockedProgramSlugs ?? []),
        ...(effectiveOrder.productType === "program_pack" ||
        effectiveOrder.productType === "opportunity_pack"
          ? [effectiveOrder.productRef]
          : []),
      ])
    );
  }

  return apiSuccess(
    {
      order,
      status: "paid" as const,
      unlocked: true,
      browserUnlocked: browserEligible,
      hasAllAccessPass,
      cvCreditsRemaining,
      unlockedProgramSlugs,
      ...(browserEligible && boundCvProfile ? { boundCvProfile } : {}),
      ...(browserEligible && receiptToken ? { receiptToken } : {}),
    },
    "Paiement confirmé ! Votre accès est activé."
  );
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const ref = url.searchParams.get("ref")?.trim() || "";
    const receiptParam = url.searchParams.get("receipt")?.trim() || "";
    const isCancelledRedirect = url.searchParams.get("cancelled") === "1";

    if (!ref && receiptParam) {
      const parsedReceipt = await verifyReceiptAccessToken(receiptParam);
      if (!parsedReceipt) {
        return apiError("VALIDATION_ERROR", "Lien de reçu invalide ou expiré.", 400);
      }
      const order = await getOrderByReferenceCode(parsedReceipt.referenceCode);
      if (!order || order.status !== "paid") {
        return apiError("NOT_FOUND", "Commande introuvable ou non réglée.", 404);
      }
      const nonceOk =
        !order.checkoutNonceHash ||
        Boolean(
          parsedReceipt.guestToken &&
            hashGuestAccessToken(parsedReceipt.guestToken) === order.checkoutNonceHash
        );
      if (!nonceOk) {
        return apiError("FORBIDDEN", "Reçu non autorisé.", 403);
      }
      if (parsedReceipt.guestToken) {
        await appendGuestTokenCookie(parsedReceipt.guestToken);
      }
      await appendGuestEntitlementCookie(order.referenceCode);
      const boundCvProfile = await getCvProfileByOrderId(order.id).catch(() => null);
      if (boundCvProfile?.fingerprint) {
        await appendUnlockedCvFingerprintCookie(boundCvProfile.fingerprint);
      }
      const ent = await resolveViewerEntitlements().catch(() => null);
      const isPassOrder =
        order.productType === "monthly_pass" || order.productType === "horizon_pass";
      return apiSuccess(
        {
          order,
          status: "paid" as const,
          unlocked: true,
          browserUnlocked: true,
          hasAllAccessPass: Boolean(ent?.hasAllAccessPass || isPassOrder),
          cvCreditsRemaining: ent?.cvCreditsRemaining ?? 0,
          ...(boundCvProfile ? { boundCvProfile } : {}),
        },
        "Reçu synchronisé sur ce navigateur."
      );
    }

    if (!ref) {
      return apiError("VALIDATION_ERROR", "Référence de commande manquante.", 400);
    }

    const order = await getOrderByReferenceCode(ref);
    if (!order) {
      return apiError("NOT_FOUND", "Commande introuvable.", 404);
    }

    if (order.status === "paid") {
      return finalizePaidVerifyResult({
        request,
        order,
        transitioned: false,
      });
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
          let claimedToUser = Boolean((updated || order).userId);
          if (transitioned && updated) {
            claimedToUser = (await grantOrderEntitlements(updated)) || claimedToUser;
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
          const finalOrder = updated || order;
          return finalizePaidVerifyResult({
            request,
            order: finalOrder,
            claimedToUser,
            transitioned,
          });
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
          let claimedToUser = Boolean((updated || order).userId);
          if (transitioned && updated) {
            claimedToUser = (await grantOrderEntitlements(updated)) || claimedToUser;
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
          const finalOrder = updated || order;
          return finalizePaidVerifyResult({
            request,
            order: finalOrder,
            claimedToUser,
            transitioned,
          });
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
      let mapped = mapSaspayStatusToOrderStatus(
        saspayStatus.status,
        saspayStatus.transactionStatus
      );
      let resolvedTxId = saspayStatus.transactionId;
      let resolvedTxRef = saspayStatus.transactionReference;

      if (mapped === "pending" && resolvedTxId) {
        const directTx = await verifySaspayPayment(resolvedTxId).catch(() => null);
        if (directTx) {
          mapped = mapSaspayStatusToOrderStatus(saspayStatus.status, directTx.status);
          resolvedTxId = directTx.id || resolvedTxId;
          resolvedTxRef = directTx.reference || resolvedTxRef;
        }
      }

      if (mapped === "paid") {
        const { order: updated, transitioned } = await transitionOrderStatus({
          orderId: order.id,
          nextStatus: "paid",
          onlyFrom: ["pending"],
          externalTransactionId: resolvedTxId,
          externalReference: resolvedTxRef,
        });
        let claimedToUser = Boolean((updated || order).userId);
        if (transitioned && updated) {
          claimedToUser = (await grantOrderEntitlements(updated)) || claimedToUser;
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
        const finalOrder = updated || order;
        return finalizePaidVerifyResult({
          request,
          order: finalOrder,
          claimedToUser,
          transitioned,
        });
      }

      if (mapped === "failed" || mapped === "cancelled") {
        const { order: updated, transitioned } = await transitionOrderStatus({
          orderId: order.id,
          nextStatus: mapped,
          onlyFrom: ["pending"],
          externalTransactionId: resolvedTxId,
          externalReference: resolvedTxRef,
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

      const refreshedOrder = await getOrderByReferenceCode(ref).catch(() => null);
      if (refreshedOrder && refreshedOrder.status === "paid") {
        return finalizePaidVerifyResult({
          request,
          order: refreshedOrder,
          claimedToUser: Boolean(refreshedOrder.userId),
          transitioned: false,
        });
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
