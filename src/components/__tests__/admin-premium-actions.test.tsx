// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { AdminPricingManager } from "@/components/admin-pricing-manager";
import { CurrencyProvider } from "@/components/currency-provider";
import { LocaleProvider } from "@/components/locale-provider";
import { cloneDefaultPlatformPricing } from "@/lib/pricing-defaults";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("AdminPricingManager - onglet Accès Premium", () => {
  it("permet de basculer cv_export en gratuit après confirmation inline et met à jour la carte", async () => {
    const initialPricing = cloneDefaultPlatformPricing();
    const updatedPricing = cloneDefaultPlatformPricing();
    updatedPricing.premiumActions.cv_export = {
      key: "cv_export",
      isPremium: false,
      updatedAt: "2026-12-31T12:00:00.000Z",
      updatedBy: "admin@nichot.com",
    };

    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        success: true,
        message: "Accès premium mis à jour et appliqué immédiatement.",
        data: { pricing: updatedPricing },
      }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    const { getByTestId } = render(
      <LocaleProvider locale="fr">
        <CurrencyProvider>
          <AdminPricingManager
            initialPricing={initialPricing}
            initialPrograms={[]}
            initialOpportunities={[]}
          />
        </CurrencyProvider>
      </LocaleProvider>
    );

    fireEvent.click(getByTestId("pricing-tab-access"));

    const card = getByTestId("premium-action-card-cv_export");
    expect(within(card).getByText("Premium (payant)")).toBeInTheDocument();

    fireEvent.click(getByTestId("premium-action-toggle-cv_export"));
    fireEvent.click(getByTestId("premium-action-confirm-cv_export"));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/v1/admin/pricing");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({
      action: "update_premium_actions",
      actions: { cv_export: false },
    });

    await waitFor(() => {
      expect(within(getByTestId("premium-action-card-cv_export")).getByText("Gratuit")).toBeInTheDocument();
    });
  });
});
