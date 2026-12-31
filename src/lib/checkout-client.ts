import type { CvProfileRecord } from "@/types/domain";

export interface CheckoutVerifyResult {
  status: "paid" | "pending" | "failed" | "cancelled";
  unlocked: boolean;
  browserUnlocked?: boolean;
  referenceCode: string;
  message: string;
  productType?: string;
  productRef?: string;
  hasAllAccessPass?: boolean;
  cvCreditsRemaining?: number | null;
  unlockedProgramSlugs?: string[];
  boundCvProfile?: CvProfileRecord | null;
  receiptToken?: string | null;
}

/**
 * Vérifie une référence de commande après retour depuis SasPay ou PayPal,
 * avec quelques tentatives espacées si la confirmation réseau est encore en cours.
 */
export async function verifyCheckoutWithRetry(
  referenceCode: string,
  maxAttempts = 4,
  delayMs = 2000
): Promise<CheckoutVerifyResult | null> {
  const isCancelledRedirect =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("payment_cancelled") === "1";

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const verifyUrl = `/api/v1/checkout/verify?ref=${encodeURIComponent(
        referenceCode
      )}${isCancelledRedirect ? "&cancelled=1" : ""}`;
      const res = await fetch(verifyUrl, { cache: "no-store" });
      if (!res.ok && res.status >= 500 && attempt < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }

      const json = await res.json();
      if (!json?.success || !json?.data) {
        if (res.status >= 500 && attempt < maxAttempts - 1) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }
        return null;
      }

      const status = json.data.status as CheckoutVerifyResult["status"];
      const unlocked = Boolean(json.data.unlocked);
      const result: CheckoutVerifyResult = {
        status,
        unlocked,
        browserUnlocked:
          typeof json.data.browserUnlocked === "boolean"
            ? json.data.browserUnlocked
            : unlocked,
        referenceCode: json.data.order?.referenceCode || referenceCode,
        message: json.message || "",
        productType: json.data.order?.productType,
        productRef: json.data.order?.productRef,
        hasAllAccessPass:
          typeof json.data.hasAllAccessPass === "boolean"
            ? json.data.hasAllAccessPass
            : undefined,
        cvCreditsRemaining:
          typeof json.data.cvCreditsRemaining === "number"
            ? json.data.cvCreditsRemaining
            : null,
        unlockedProgramSlugs: Array.isArray(json.data.unlockedProgramSlugs)
          ? (json.data.unlockedProgramSlugs as string[])
          : undefined,
        boundCvProfile: json.data.boundCvProfile ?? null,
        receiptToken: json.data.receiptToken ?? null,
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
