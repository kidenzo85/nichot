export interface CheckoutVerifyResult {
  status: "paid" | "pending" | "failed" | "cancelled";
  unlocked: boolean;
  referenceCode: string;
  message: string;
}

/**
 * Vérifie une référence de commande après retour depuis SasPay,
 * avec quelques tentatives espacées si la confirmation réseau est encore en cours.
 */
export async function verifyCheckoutWithRetry(
  referenceCode: string,
  maxAttempts = 4,
  delayMs = 2000
): Promise<CheckoutVerifyResult | null> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await fetch(
        `/api/v1/checkout/verify?ref=${encodeURIComponent(referenceCode)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!json?.success || !json?.data) {
        return null;
      }

      const status = json.data.status as CheckoutVerifyResult["status"];
      const unlocked = Boolean(json.data.unlocked);
      const result: CheckoutVerifyResult = {
        status,
        unlocked,
        referenceCode: json.data.order?.referenceCode || referenceCode,
        message: json.message || "",
      };

      if (status !== "pending" || attempt === maxAttempts - 1) {
        return result;
      }
    } catch {
      if (attempt === maxAttempts - 1) {
        return null;
      }
    }

    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  return null;
}
