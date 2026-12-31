import { z } from "zod";
import { createOrder, getUserById } from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession } from "@/lib/auth";
import {
  getFreeActionBlockingProduct,
  grantOrderEntitlements,
  materializeOrderCvDraftIfNeeded,
  resolveProductQuote,
} from "@/lib/checkout-fulfillment";
import {
  appendGuestEntitlementCookie,
  appendGuestTokenCookie,
  appendPendingCheckoutCookie,
  appendUnlockedCvFingerprintCookie,
  generateGuestAccessToken,
  hashGuestAccessToken,
  signReceiptAccessToken,
} from "@/lib/entitlements";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { detectVisitorCountryFromServer, getVisitorCountryOption } from "@/lib/geo";
import {
  createPaypalOrder,
  isPaypalConfigured,
  resolvePaypalChargeQuote,
} from "@/lib/paypal";
import {
  createSaspayCheckoutSession,
  getPaymentMode,
  getSaspayApiKey,
  isPaymentSimulationAllowed,
} from "@/lib/saspay";
import { recordServerAnalyticsEvent } from "@/lib/analytics-server";
import type { CvDraftSnapshot, OrderRecord } from "@/types/domain";

const cvDraftSnapshotSchema = z.object({
  standardCountry: z.enum([
    "canada",
    "lituanie",
    "france",
    "cameroun",
    "chine",
    "russie",
    "allemagne",
    "usa",
    "australie",
    "royaume-uni",
    "portugal",
    "emirats",
    "nouvelle-zelande",
    "espagne",
    "pays-bas",
    "irlande",
    "suisse",
    "belgique",
    "luxembourg",
    "gabon",
    "cote-divoire",
    "senegal",
  ]),
  mode: z.enum(["free", "job", "program"]).optional(),
  templateId: z
    .enum([
      "canadien-ats",
      "usa-ats",
      "uk-anz-standard",
      "europass-ue",
      "allemagne-lebenslauf",
      "international-visa",
      "moderne-colonne",
      "executif-prestige",
      "epure-suisse",
      "creatif-impact",
    ])
    .optional(),
  accentColor: z
    .enum(["navy", "emerald", "royal", "burgundy", "slate"])
    .optional(),
  targetPages: z.union([z.literal(1), z.literal(2)]).optional(),
  density: z.enum(["compact", "comfortable"]).optional(),
  targetJobId: z.string().nullable().optional(),
  targetProgramSlug: z.string().nullable().optional(),
  cvLanguage: z.enum(["fr", "en"]).optional(),
  autoOptimize: z.boolean().optional(),
  fullName: z.string().min(1),
  email: z.string().min(3),
  phone: z.string().min(2),
  location: z.string().min(1),
  headline: z.string().min(1),
  summary: z.string().min(1),
  experiences: z
    .array(
      z.object({
        role: z.string(),
        company: z.string(),
        location: z.string(),
        period: z.string(),
        achievements: z.array(z.string()),
        weeklyHours: z.string().optional(),
      })
    )
    .default([]),
  education: z
    .array(
      z.object({
        degree: z.string(),
        school: z.string(),
        year: z.string(),
      })
    )
    .default([]),
  skills: z.array(z.string()).default([]),
  certifications: z.array(z.string()).optional(),
  languages: z
    .array(
      z.object({
        name: z.string(),
        level: z.string(),
      })
    )
    .default([]),
  programMeta: z
    .object({
      nocCode: z.string().optional(),
      languageTestScore: z.string().optional(),
      diplomaEquivalence: z.string().optional(),
      workAuthStatus: z.string().optional(),
      nationality: z.string().optional(),
      availability: z.string().optional(),
      drivingLicense: z.string().optional(),
      weeklyHours: z.string().optional(),
    })
    .optional(),
  showReferencesFooter: z.boolean().optional(),
});

const checkoutSchema = z.object({
  productType: z.enum([
    "cv_single",
    "cv_pro",
    "job_apply_single",
    "simulator_single",
    "program_pack",
    "opportunity_pack",
    "monthly_pass",
    "horizon_pass",
    "expert_review",
  ]),
  productRef: z.string().min(1).default("general"),
  email: z.string().email("Adresse e-mail requise pour le reçu."),
  currency: z.enum(["EUR", "XAF", "CAD", "USD"]).default("XAF"),
  paymentMethod: z
    .enum(["mobile_money", "paypal", "card", "simulation"])
    .default("mobile_money"),
  returnPath: z.string().optional(),
  locale: z.enum(["fr", "en"]).optional(),
  cvDraft: cvDraftSnapshotSchema.optional(),
});

function sanitizeReturnPath(raw?: string): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/tarifs";
  }
  return raw;
}

async function resolveCheckoutReturnOrigin(request: Request): Promise<string> {
  const fwdHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = fwdHost || request.headers.get("host")?.split(",")[0]?.trim();
  if (hostHeader) {
    const cleanHost = hostHeader.toLowerCase();
    const fwdProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const proto =
      fwdProto ||
      (cleanHost.startsWith("localhost") || cleanHost.startsWith("127.0.0.1")
        ? "http"
        : "https");
    return `${proto}://${cleanHost}`;
  }

  try {
    const reqOrigin = new URL(request.url).origin;
    if (reqOrigin && reqOrigin !== "null") {
      return reqOrigin;
    }
  } catch {
    // Ignore malformed request URL
  }

  return resolveRequestSiteUrl();
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Vérifiez les informations de paiement.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const blockingFreeAction = await getFreeActionBlockingProduct({
      productType: parsed.data.productType,
      productRef: parsed.data.productRef,
    });
    if (blockingFreeAction) {
      return apiError(
        "ACTION_FREE",
        "Cette action est actuellement gratuite sur Nichot : aucun paiement n'est nécessaire.",
        409,
        { freeAction: blockingFreeAction }
      );
    }

    const quote = await resolveProductQuote({
      productType: parsed.data.productType,
      productRef: parsed.data.productRef,
      currency: parsed.data.currency,
    });

    if (!quote) {
      return apiError("NOT_FOUND", "Programme demandé introuvable.", 404);
    }

    const session = await getCurrentSession();
    const sessionUser = session
      ? await getUserById(session.userId).catch(() => null)
      : null;

    const nowIso = new Date().toISOString();
    const referenceCode = `NCH-${new Date().getFullYear()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;
    const orderId = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const paymentMode = getPaymentMode();
    const isZeroCostOffer =
      quote.amountEur === 0 &&
      quote.amountXaf === 0 &&
      (parsed.data.productType === "program_pack" ||
        parsed.data.productType === "opportunity_pack");
    const returnPath = sanitizeReturnPath(parsed.data.returnPath);
    const checkoutLocale =
      parsed.data.locale ??
      (returnPath === "/en" || returnPath.startsWith("/en/") ? "en" : "fr");
    const guestToken = generateGuestAccessToken();
    const checkoutNonceHash = hashGuestAccessToken(guestToken);
    const draftCvSnapshot: CvDraftSnapshot | null = parsed.data.cvDraft ?? null;

    const wantsPaypal =
      parsed.data.paymentMethod === "paypal" ||
      parsed.data.paymentMethod === "card";
    const wantsMobileMoney = parsed.data.paymentMethod === "mobile_money";

    if (!isZeroCostOffer && wantsPaypal) {
      if (isPaypalConfigured()) {
        const paypalQuote = resolvePaypalChargeQuote({
          currency: parsed.data.currency,
          amountEur: quote.amountEur,
          chargeAmount: quote.chargeAmount,
        });

        const baseUrl = await resolveCheckoutReturnOrigin(request);

        const returnUrlObj = new URL(returnPath, baseUrl);
        returnUrlObj.searchParams.set("payment_ref", referenceCode);

        const cancelUrlObj = new URL(returnPath, baseUrl);
        cancelUrlObj.searchParams.set("payment_ref", referenceCode);
        cancelUrlObj.searchParams.set("payment_cancelled", "1");

        const paypalOrder = await createPaypalOrder({
          amount: paypalQuote.amount,
          currency: paypalQuote.currency,
          description: `${quote.label} (${referenceCode})`,
          referenceCode,
          returnUrl: returnUrlObj.toString(),
          cancelUrl: cancelUrlObj.toString(),
          locale: checkoutLocale,
        });

        const order: OrderRecord = {
          id: orderId,
          userId: session?.userId ?? null,
          email: normalizedEmail,
          productType: parsed.data.productType,
          productRef: parsed.data.productRef,
          amountEur: quote.amountEur,
          amountXaf: quote.amountXaf,
          currency: paypalQuote.currency,
          paymentMethod: parsed.data.paymentMethod === "card" ? "card" : "paypal",
          provider: "paypal",
          status: "pending",
          referenceCode,
          externalSessionId: paypalOrder.id,
          checkoutUrl: paypalOrder.approveUrl,
          checkoutNonceHash,
          draftCvSnapshot,
          createdAt: nowIso,
        };

        await createOrder(order);
        await appendPendingCheckoutCookie(order.referenceCode);
        await appendGuestTokenCookie(guestToken);

        await recordServerAnalyticsEvent({
          request,
          eventName: "checkout_started",
          category: "commerce",
          userId: session?.userId ?? null,
          metadata: {
            productType: order.productType,
            productRef: order.productRef,
            amountXaf: order.amountXaf,
            amountEur: order.amountEur,
            currency: paypalQuote.currency,
            provider: "paypal",
          },
        });

        return apiSuccess(
          {
            order,
            unlocked: false,
            requiresLoginToSync: !session,
            provider: "paypal",
            checkoutUrl: paypalOrder.approveUrl,
            sessionId: paypalOrder.id,
            chargedCurrency: paypalQuote.currency,
            chargedAmount: paypalQuote.amount,
          },
          checkoutLocale === "en"
            ? "Redirecting to secure PayPal / Card checkout..."
            : "Redirection vers la page de paiement sécurisée PayPal / Carte...",
          201
        );
      }

      if (paymentMode !== "simulation" || !isPaymentSimulationAllowed()) {
        return apiError(
          "PAYMENT_GATEWAY_NOT_CONFIGURED",
          "Passerelle PayPal non configurée sur le serveur.",
          503
        );
      }
    }

    if (!isZeroCostOffer && wantsMobileMoney) {
      if (paymentMode === "saspay") {
        if (!getSaspayApiKey()) {
          return apiError(
            "PAYMENT_GATEWAY_NOT_CONFIGURED",
            "Passerelle SasPay non configurée sur le serveur.",
            503
          );
        }

        const baseUrl = await resolveCheckoutReturnOrigin(request);

        const returnUrlObj = new URL(returnPath, baseUrl);
        returnUrlObj.searchParams.set("payment_ref", referenceCode);

        const customerName =
          sessionUser?.fullName?.trim() ||
          normalizedEmail.split("@")[0] ||
          "Client Nichot";

        const MOBILE_MONEY_AFRICA_ISOS = new Set([
          "CM",
          "GA",
          "CG",
          "TD",
          "CF",
          "GQ",
          "CI",
          "SN",
          "BJ",
          "TG",
          "BF",
          "ML",
          "NE",
          "CD",
          "GN",
          "NG",
          "GH",
          "KE",
          "UG",
          "TZ",
          "RW",
          "ZM",
          "ZW",
        ]);
        const detectedGeo = await detectVisitorCountryFromServer().catch(() => null);
        const detectedIso =
          detectedGeo && detectedGeo.source !== "default"
            ? getVisitorCountryOption(detectedGeo.slug).isoCode.toUpperCase()
            : null;
        const countryIso2 =
          detectedIso && MOBILE_MONEY_AFRICA_ISOS.has(detectedIso) ? detectedIso : "CM";

        const saspaySession = await createSaspayCheckoutSession({
          amount: quote.chargeAmount,
          currency: parsed.data.currency,
          description: `${quote.label} (${referenceCode})`,
          customerEmail: normalizedEmail,
          customerName,
          countryIso2,
          returnUrl: returnUrlObj.toString(),
          metadata: {
            orderId,
            referenceCode,
            productType: parsed.data.productType,
            productRef: parsed.data.productRef,
          },
        });

        const order: OrderRecord = {
          id: orderId,
          userId: session?.userId ?? null,
          email: normalizedEmail,
          productType: parsed.data.productType,
          productRef: parsed.data.productRef,
          amountEur: quote.amountEur,
          amountXaf: quote.amountXaf,
          currency: parsed.data.currency,
          paymentMethod: parsed.data.paymentMethod,
          provider: "saspay",
          status: "pending",
          referenceCode,
          externalSessionId: saspaySession.id,
          checkoutUrl: saspaySession.checkoutUrl,
          checkoutNonceHash,
          draftCvSnapshot,
          createdAt: nowIso,
        };

        await createOrder(order);
        await appendPendingCheckoutCookie(order.referenceCode);
        await appendGuestTokenCookie(guestToken);

        await recordServerAnalyticsEvent({
          request,
          eventName: "checkout_started",
          category: "commerce",
          userId: session?.userId ?? null,
          metadata: {
            productType: order.productType,
            productRef: order.productRef,
            amountXaf: order.amountXaf,
            amountEur: order.amountEur,
            currency: order.currency,
            provider: "saspay",
          },
        });

        return apiSuccess(
          {
            order,
            unlocked: false,
            requiresLoginToSync: !session,
            provider: "saspay",
            checkoutUrl: saspaySession.checkoutUrl,
            sessionId: saspaySession.id,
          },
          "Redirection vers la page de paiement sécurisée SasPay...",
          201
        );
      }

      if (paymentMode === "paypal") {
        return apiError(
          "PAYMENT_GATEWAY_NOT_CONFIGURED",
          "Paiement Mobile Money non activé sur le serveur. Utilisez PayPal / Carte Bancaire.",
          503
        );
      }
    }

    if (
      !isZeroCostOffer &&
      (paymentMode !== "simulation" || !isPaymentSimulationAllowed())
    ) {
      if (parsed.data.paymentMethod === "simulation") {
        return apiError(
          "FORBIDDEN",
          "Le mode simulation n'est pas autorisé lorsque les paiements réels sont activés.",
          403
        );
      }
      return apiError(
        "PAYMENT_GATEWAY_NOT_CONFIGURED",
        "Passerelle de paiement non configurée sur le serveur.",
        503
      );
    }

    const order: OrderRecord = {
      id: orderId,
      userId: session?.userId ?? null,
      email: normalizedEmail,
      productType: parsed.data.productType,
      productRef: parsed.data.productRef,
      amountEur: quote.amountEur,
      amountXaf: quote.amountXaf,
      currency: parsed.data.currency,
      paymentMethod: parsed.data.paymentMethod,
      provider: "simulation",
      status: "paid",
      referenceCode,
      checkoutNonceHash,
      draftCvSnapshot,
      paidAt: nowIso,
      createdAt: nowIso,
    };

    await createOrder(order);
    await appendPendingCheckoutCookie(order.referenceCode);
    await appendGuestTokenCookie(guestToken);
    const grantedToAccount = await grantOrderEntitlements(order);
    if (!grantedToAccount || !session) {
      await appendGuestEntitlementCookie(order.referenceCode);
    }
    const boundCvProfile = await materializeOrderCvDraftIfNeeded(order);
    if (boundCvProfile?.fingerprint) {
      await appendUnlockedCvFingerprintCookie(boundCvProfile.fingerprint);
    }
    const receiptToken = boundCvProfile
      ? await signReceiptAccessToken({
          referenceCode: order.referenceCode,
          guestToken,
          cvId: boundCvProfile.id,
        })
      : null;

    await recordServerAnalyticsEvent({
      request,
      eventName: "checkout_started",
      category: "commerce",
      userId: session?.userId ?? null,
      metadata: {
        productType: order.productType,
        productRef: order.productRef,
        amountXaf: order.amountXaf,
        amountEur: order.amountEur,
        currency: order.currency,
        provider: "simulation",
      },
    });
    await recordServerAnalyticsEvent({
      request,
      eventName: "checkout_paid",
      category: "commerce",
      userId: session?.userId ?? null,
      metadata: {
        productType: order.productType,
        productRef: order.productRef,
        amountXaf: order.amountXaf,
        amountEur: order.amountEur,
        currency: order.currency,
        provider: "simulation",
      },
    });

    return apiSuccess(
      {
        order,
        unlocked: true,
        requiresLoginToSync: !session,
        provider: "simulation",
        boundCvProfile,
        receiptToken,
      },
      "Paiement confirmé ! Votre accès est activé.",
      201
    );
  } catch (err) {
    const message =
      err instanceof Error && err.message
        ? err.message
        : "Erreur lors de la validation de la commande.";
    return apiError("INTERNAL_ERROR", message, 500);
  }
}
