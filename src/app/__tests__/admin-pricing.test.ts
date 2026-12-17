// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookieStore } = vi.hoisted(() => ({
  cookieStore: new Map<string, string>(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn((name: string) => {
      const value = cookieStore.get(name);
      return value ? { name, value } : undefined;
    }),
    set: vi.fn((name: string, value: string) => {
      cookieStore.set(name, value);
    }),
    delete: vi.fn((name: string) => {
      cookieStore.delete(name);
    }),
  })),
  headers: vi.fn(async () => new Headers({ host: "www.nichot.com" })),
}));

import { resetMemorySnapshotForTests } from "@/db/local-store";
import { createUser, getUserByEmail } from "@/db/repository";
import { SESSION_COOKIE_NAME, hashPassword, signSessionToken } from "@/lib/auth";
import { resolveProductQuote } from "@/lib/checkout-fulfillment";
import { GET as pricingGet, PATCH as pricingPatch } from "@/app/api/v1/admin/pricing/route";
import { POST as checkoutPost } from "@/app/api/v1/checkout/route";
import { POST as procedureProgressPost } from "@/app/api/v1/procedures/progress/route";
import { POST as opportunityProgressPost } from "@/app/api/v1/opportunities/progress/route";
import { GET as getPricingMd } from "@/app/pricing.md/route";
import { GET as getLlmsTxt } from "@/app/llms.txt/route";

async function seedUser(params: {
  id: string;
  email: string;
  role: "user" | "admin" | "super_admin";
}) {
  const nowIso = new Date().toISOString();
  const passwordHash = await hashPassword("SecretPass2026!");
  return createUser({
    id: params.id,
    email: params.email,
    passwordHash,
    fullName: params.role === "user" ? "Membre Test" : "Admin Test",
    role: params.role,
    originCountry: "cameroun",
    targetCountry: "canada",
    profession: "Ingénieur",
    experienceYears: 4,
    languages: ["Français"],
    cvCredits: 0,
    hasAllAccessPass: false,
    unlockedProgramSlugs: [],
    emailVerified: true,
    emailVerifiedAt: nowIso,
    verificationTokenHash: null,
    verificationTokenExpiresAt: null,
    verificationSentAt: null,
    verificationAttempts: 0,
    verificationResendCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
}

describe("Administration Centralisée des Tarifs (/api/v1/admin/pricing)", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    cookieStore.clear();
  });

  it("rejette les requêtes non authentifiées (401) et les utilisateurs simples (403)", async () => {
    const unauthRes = await pricingGet();
    expect(unauthRes.status).toBe(401);

    const member = await seedUser({
      id: "user-normal-pricing",
      email: "membre-tarif@exemple.com",
      role: "user",
    });
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: member.id,
        email: member.email,
        fullName: member.fullName,
        role: "user",
      })
    );

    const forbiddenGet = await pricingGet();
    expect(forbiddenGet.status).toBe(403);

    const forbiddenPatch = await pricingPatch(
      new Request("http://localhost/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_defaults" }),
      })
    );
    expect(forbiddenPatch.status).toBe(403);
  });

  it("permet à l'admin de modifier les packs globaux, crédits et taux de change avec effet immédiat sur checkout, pricing.md et llms.txt", async () => {
    const admin = await seedUser({
      id: "admin-pricing-1",
      email: "admin-tarif@nichot.com",
      role: "admin",
    });
    const buyer = await seedUser({
      id: "buyer-pricing-1",
      email: "acheteur-tarif@exemple.com",
      role: "user",
    });

    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: "admin",
      })
    );

    const initGet = await pricingGet();
    expect(initGet.status).toBe(200);
    const initJson = await initGet.json();
    expect(initJson.data.pricing.products.cv_pro.eur).toBe(8);
    expect(initJson.data.programs.length).toBeGreaterThan(5);
    expect(initJson.data.opportunities.length).toBeGreaterThan(5);

    // Mise à jour des tarifs globaux + taux de change
    const patchRes = await pricingPatch(
      new Request("http://localhost/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_platform",
          products: {
            cv_pro: {
              eur: 12,
              xaf: 7500,
              creditsGranted: 15,
            },
            horizon_pass: {
              eur: 49,
              xaf: 31500,
              creditsGranted: 30,
              durationMonths: 6,
            },
          },
          exchangeRates: {
            CAD: 1.55,
            USD: 1.12,
          },
        }),
      })
    );
    expect(patchRes.status).toBe(200);
    const patchJson = await patchRes.json();
    expect(patchJson.data.pricing.products.cv_pro.eur).toBe(12);
    expect(patchJson.data.pricing.products.cv_pro.xaf).toBe(7500);
    expect(patchJson.data.pricing.products.cv_pro.creditsGranted).toBe(15);
    expect(patchJson.data.pricing.exchangeRates.CAD).toBe(1.55);

    // Vérifier le devis CAD mis à jour
    const cadQuote = await resolveProductQuote({
      productType: "cv_pro",
      productRef: "cv_pro",
      currency: "CAD",
    });
    expect(cadQuote?.amountEur).toBe(12);
    expect(cadQuote?.amountXaf).toBe(7500);
    expect(cadQuote?.chargeAmount).toBe(Math.round(12 * 1.55));

    // Vérifier un checkout réel en XAF qui accorde les 15 crédits configurés
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: buyer.id,
        email: buyer.email,
        fullName: buyer.fullName,
        role: "user",
      })
    );

    const checkoutRes = await checkoutPost(
      new Request("http://localhost/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_pro",
          productRef: "cv_pro",
          email: buyer.email,
          currency: "XAF",
          paymentMethod: "mobile_money",
        }),
      })
    );
    expect(checkoutRes.status).toBe(201);
    const checkoutJson = await checkoutRes.json();
    expect(checkoutJson.data.order.amountEur).toBe(12);
    expect(checkoutJson.data.order.amountXaf).toBe(7500);

    const refreshedBuyer = await getUserByEmail(buyer.email);
    expect(refreshedBuyer?.cvCredits).toBe(15);

    // Vérifier pricing.md et llms.txt dynamiques
    const pricingMdText = await (await getPricingMd()).text();
    expect(pricingMdText).toContain("€12");
    expect(pricingMdText).toContain("7,500 FCFA");
    expect(pricingMdText).toContain("15 multi-country ATS resume generations");
    expect(pricingMdText).toContain("€49");
    expect(pricingMdText).toContain("6 months");

    const llmsText = await (await getLlmsTxt()).text();
    expect(llmsText).toContain("€12");

    // Réinitialisation aux valeurs par défaut
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: "admin",
      })
    );
    const resetRes = await pricingPatch(
      new Request("http://localhost/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_defaults" }),
      })
    );
    expect(resetRes.status).toBe(200);
    const resetJson = await resetRes.json();
    expect(resetJson.data.pricing.products.cv_pro.eur).toBe(8);
    expect(resetJson.data.pricing.products.cv_pro.xaf).toBe(4900);
  });

  it("permet à l'admin de tarifer ou rendre gratuit chaque programme et opportunité individuellement ou en masse", async () => {
    const admin = await seedUser({
      id: "admin-pricing-2",
      email: "admin-prog@nichot.com",
      role: "admin",
    });
    const guestCookieReset = () => cookieStore.delete(SESSION_COOKIE_NAME);

    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: "admin",
      })
    );

    // 1. Modifier un programme précis (EUR + XAF)
    const progRes = await pricingPatch(
      new Request("http://localhost/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_program",
          slug: "canada-entree-express",
          isPaidGuide: true,
          guidePriceEur: 32,
          guidePriceXaf: 19500,
        }),
      })
    );
    expect(progRes.status).toBe(200);

    const progQuote = await resolveProductQuote({
      productType: "program_pack",
      productRef: "canada-entree-express",
      currency: "XAF",
    });
    expect(progQuote?.amountEur).toBe(32);
    expect(progQuote?.amountXaf).toBe(19500);
    expect(progQuote?.chargeAmount).toBe(19500);

    // 2. Rendre ce programme gratuit et vérifier que /api/v1/procedures/progress autorise l'accès sans paiement
    const freeProgRes = await pricingPatch(
      new Request("http://localhost/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_program",
          slug: "canada-entree-express",
          isPaidGuide: false,
          guidePriceEur: 0,
          guidePriceXaf: 0,
        }),
      })
    );
    expect(freeProgRes.status).toBe(200);

    guestCookieReset();
    const freeProgressRes = await procedureProgressPost(
      new Request("http://localhost/api/v1/procedures/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programSlug: "canada-entree-express",
          completedSteps: [1, 2],
        }),
      })
    );
    expect(freeProgressRes.status).toBe(200);

    // 3. Modifier une opportunité précise puis en gratuit
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: "admin",
      })
    );

    const oppRes = await pricingPatch(
      new Request("http://localhost/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_opportunity",
          slug: "visa-visiteur-dubai-emirats-30-60-jours",
          isPaidGuide: true,
          guidePriceEur: 19,
          guidePriceXaf: 12000,
        }),
      })
    );
    expect(oppRes.status).toBe(200);

    const oppQuote = await resolveProductQuote({
      productType: "program_pack",
      productRef: "visa-visiteur-dubai-emirats-30-60-jours",
      currency: "XAF",
    });
    expect(oppQuote?.amountEur).toBe(19);
    expect(oppQuote?.amountXaf).toBe(12000);

    const freeOppRes = await pricingPatch(
      new Request("http://localhost/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_opportunity",
          slug: "visa-visiteur-dubai-emirats-30-60-jours",
          isPaidGuide: false,
          guidePriceEur: 0,
          guidePriceXaf: 0,
        }),
      })
    );
    expect(freeOppRes.status).toBe(200);

    guestCookieReset();
    const freeOppProgress = await opportunityProgressPost(
      new Request("http://localhost/api/v1/opportunities/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunitySlug: "visa-visiteur-dubai-emirats-30-60-jours",
          completedSteps: [1],
        }),
      })
    );
    expect(freeOppProgress.status).toBe(200);

    // 4. Mise à jour groupée sur toutes les opportunités
    cookieStore.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: "admin",
      })
    );
    const bulkOppRes = await pricingPatch(
      new Request("http://localhost/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "apply_bulk_opportunities",
          isPaidGuide: true,
          guidePriceEur: 18,
          guidePriceXaf: 11500,
        }),
      })
    );
    expect(bulkOppRes.status).toBe(200);
    const bulkOppJson = await bulkOppRes.json();
    expect(bulkOppJson.data.opportunities.length).toBeGreaterThan(5);
    expect(bulkOppJson.data.opportunities[0].guidePriceEur).toBe(18);

    // 5. Paiement à l'acte (cv_single, simulator_single) & Abonnement Mensuel (monthly_pass)
    const singlePatch = await pricingPatch(
      new Request("http://localhost/api/v1/admin/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_platform",
          products: {
            cv_single: { eur: 4, xaf: 2500 },
            monthly_pass: { eur: 22, xaf: 14500 },
          },
        }),
      })
    );
    expect(singlePatch.status).toBe(200);
    const singlePatchJson = await singlePatch.json();
    expect(singlePatchJson.data.pricing.products.cv_single.eur).toBe(4);
    expect(singlePatchJson.data.pricing.products.monthly_pass.eur).toBe(22);

    const cvSingleCheckout = await checkoutPost(
      new Request("http://localhost/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_single",
          productRef: "cv_single",
          email: "single.cv@nichot.com",
          currency: "XAF",
          paymentMethod: "mobile_money",
        }),
      })
    );
    expect(cvSingleCheckout.status).toBe(201);
    const cvSingleJson = await cvSingleCheckout.json();
    expect(cvSingleJson.data.order.amountXaf).toBe(2500);
    expect(cvSingleJson.data.unlocked).toBe(true);
  });
});
