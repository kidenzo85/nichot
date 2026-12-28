// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const activeJar = new Map<string, string>();

vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) => {
      const value = activeJar.get(name);
      return value ? { name, value } : undefined;
    },
    set: (name: string, value: string) => {
      activeJar.set(name, value);
    },
    delete: (name: string) => {
      activeJar.delete(name);
    },
  })),
}));

import { resetMemorySnapshotForTests } from "@/db/local-store";
import {
  createOrder,
  createUser,
  getUserByEmail,
  getUserById,
  listOrders,
} from "@/db/repository";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";
import {
  CV_UNLOCKS_COOKIE_NAME,
  ENTITLEMENTS_COOKIE_NAME,
  PENDING_CHECKOUT_COOKIE_NAME,
  consumeCvExportEntitlement,
  resolveViewerEntitlements,
  signGuestEntitlementRefs,
} from "@/lib/entitlements";
import { POST as checkoutPost } from "@/app/api/v1/checkout/route";
import { GET as checkoutVerifyGet } from "@/app/api/v1/checkout/verify/route";
import { POST as cvGeneratePost } from "@/app/api/v1/cv/generate/route";

function buildCvBody(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    standardCountry: "france",
    mode: "free",
    templateId: "europass-ue",
    cvLanguage: "fr",
    autoOptimize: true,
    fullName: "Amina Diallo",
    email: "amina.diallo@exemple.com",
    phone: "+237 677000111",
    location: "Douala, Cameroun",
    headline: "Technicienne Qualite Industrielle",
    summary: "Technicienne qualite avec 5 ans d'experience en controle production.",
    experiences: [
      {
        role: "Technicienne Qualite",
        company: "Industrie Littoral",
        location: "Douala",
        period: "2021 - Present",
        achievements: ["Reduction des non-conformites de 18%"],
      },
    ],
    education: [
      {
        degree: "Licence Pro Qualite",
        school: "Universite de Douala",
        year: "2020",
      },
    ],
    skills: ["ISO 9001", "Audit interne"],
    languages: [{ name: "Francais", level: "C2" }],
    saveAndUnlockExport: true,
    ...overrides,
  };
}

function makeUserRecord(overrides: {
  id: string;
  email: string;
  fullName: string;
  cvCredits?: number;
  hasAllAccessPass?: boolean;
}) {
  const now = new Date().toISOString();
  return {
    id: overrides.id,
    email: overrides.email,
    passwordHash: "hash",
    fullName: overrides.fullName,
    role: "user" as const,
    originCountry: "Cameroun",
    targetCountry: "France",
    profession: "Technicienne",
    experienceYears: 4,
    languages: ["Francais"],
    cvCredits: overrides.cvCredits ?? 0,
    hasAllAccessPass: overrides.hasAllAccessPass ?? false,
    unlockedProgramSlugs: [],
    emailVerified: true,
    emailVerifiedAt: now,
    verificationTokenHash: null,
    verificationTokenExpiresAt: null,
    verificationSentAt: null,
    verificationAttempts: 0,
    verificationResendCount: 0,
    createdAt: now,
    updatedAt: now,
  };
}

describe("Sécurité paiements, sessions & consommation de crédits CV", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    activeJar.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    activeJar.clear();
  });

  it("refuse le mode simulation gratuit en production si aucune passerelle live n'est active", async () => {
    vi.stubEnv("VITEST", "");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PAYMENT_MODE", "simulation");
    vi.stubEnv("SASPAY_API_KEY", "");
    vi.stubEnv("PAYPAL_CLIENT_ID", "");
    vi.stubEnv("PAYPAL_CLIENT_SECRET", "");
    vi.stubEnv("ALLOW_PAYMENT_SIMULATION", "");

    const beforeOrders = (await listOrders()).length;

    const simRes = await checkoutPost(
      new Request("http://localhost:3000/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_single",
          productRef: "general",
          email: "fraude@exemple.com",
          currency: "XAF",
          paymentMethod: "simulation",
        }),
      })
    );
    expect(simRes.status).toBe(403);

    vi.stubEnv("PAYMENT_MODE", "");
    const unconfiguredRes = await checkoutPost(
      new Request("http://localhost:3000/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "cv_single",
          productRef: "general",
          email: "client@exemple.com",
          currency: "XAF",
          paymentMethod: "mobile_money",
        }),
      })
    );
    expect(unconfiguredRes.status).toBe(503);

    const afterOrders = (await listOrders()).length;
    expect(afterOrders).toBe(beforeOrders);
  });

  it("n'attribue jamais le cookie invité sur /api/v1/checkout/verify à un navigateur tiers non initiateur", async () => {
    const now = new Date().toISOString();
    await createOrder({
      id: "ord-paid-victim",
      userId: null,
      email: "acheteur.legitime@exemple.com",
      productType: "cv_single",
      productRef: "general",
      amountEur: 3,
      amountXaf: 2000,
      currency: "XAF",
      paymentMethod: "mobile_money",
      provider: "saspay",
      status: "paid",
      referenceCode: "NCH-2026-VICTIM",
      paidAt: now,
      createdAt: now,
    });

    // Navigateur tiers vide sans cookie nichot_checkout_pending
    const verifyRes = await checkoutVerifyGet(
      new Request("http://localhost:3000/api/v1/checkout/verify?ref=NCH-2026-VICTIM")
    );
    expect(verifyRes.status).toBe(200);
    expect(activeJar.get(ENTITLEMENTS_COOKIE_NAME)).toBeUndefined();

    const cvBlocked = await cvGeneratePost(
      new Request("http://localhost:3000/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody()),
      })
    );
    expect(cvBlocked.status).toBe(402);

    // Navigateur initiateur légitime portant nichot_checkout_pending
    activeJar.set(
      PENDING_CHECKOUT_COOKIE_NAME,
      await signGuestEntitlementRefs(["NCH-2026-VICTIM"])
    );
    await checkoutVerifyGet(
      new Request("http://localhost:3000/api/v1/checkout/verify?ref=NCH-2026-VICTIM")
    );
    expect(activeJar.get(ENTITLEMENTS_COOKIE_NAME)).toBeDefined();

    const cvUnlocked = await cvGeneratePost(
      new Request("http://localhost:3000/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody()),
      })
    );
    expect(cvUnlocked.status).toBe(200);
  });

  it("empêche un compte B d'hériter d'une commande appartenant au compte A", async () => {
    const now = new Date().toISOString();
    const userA = await createUser(
      makeUserRecord({
        id: "sec-user-a",
        email: "user.a@exemple.com",
        fullName: "Compte A",
        cvCredits: 0,
        hasAllAccessPass: true,
      })
    );
    const userB = await createUser(
      makeUserRecord({
        id: "sec-user-b",
        email: "user.b@exemple.com",
        fullName: "Compte B",
        cvCredits: 0,
        hasAllAccessPass: false,
      })
    );

    await createOrder({
      id: "ord-owner-a",
      userId: userA.id,
      email: userA.email,
      productType: "horizon_pass",
      productRef: "general",
      amountEur: 19,
      amountXaf: 12500,
      currency: "EUR",
      paymentMethod: "paypal",
      provider: "paypal",
      status: "paid",
      referenceCode: "NCH-2026-OWNERA",
      paidAt: now,
      createdAt: now,
    });

    activeJar.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: userB.id,
        email: userB.email,
        fullName: userB.fullName,
        role: userB.role,
      })
    );
    activeJar.set(
      ENTITLEMENTS_COOKIE_NAME,
      await signGuestEntitlementRefs(["NCH-2026-OWNERA"])
    );
    activeJar.set(
      PENDING_CHECKOUT_COOKIE_NAME,
      await signGuestEntitlementRefs(["NCH-2026-OWNERA"])
    );

    const entB = await resolveViewerEntitlements();
    expect(entB.hasAllAccessPass).toBe(false);
    expect(entB.cvCreditsRemaining).toBe(0);
    expect(entB.canExportCv).toBe(false);
    expect(entB.guestPaidOrders).toHaveLength(0);
  });

  it("déduit atomiquement 1 crédit CV sur appels concurrents puis lie le déblocage à l'empreinte du CV", async () => {
    const userC = await createUser(
      makeUserRecord({
        id: "sec-user-c",
        email: "user.c@exemple.com",
        fullName: "Compte Concurrence",
        cvCredits: 1,
        hasAllAccessPass: false,
      })
    );

    activeJar.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: userC.id,
        email: userC.email,
        fullName: userC.fullName,
        role: userC.role,
      })
    );

    const concurrent = await Promise.all([
      consumeCvExportEntitlement(),
      consumeCvExportEntitlement(),
      consumeCvExportEntitlement(),
    ]);
    expect(concurrent.filter((r) => r.allowed)).toHaveLength(1);
    expect(concurrent.filter((r) => !r.allowed)).toHaveLength(2);
    expect((await getUserById(userC.id))?.cvCredits).toBe(0);

    // Nouveau test sur un compte avec 1 crédit : même CV réutilisable, CV modifié bloqué à 402
    const userD = await createUser(
      makeUserRecord({
        id: "sec-user-d",
        email: "user.d@exemple.com",
        fullName: "Compte Empreinte",
        cvCredits: 1,
        hasAllAccessPass: false,
      })
    );
    activeJar.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: userD.id,
        email: userD.email,
        fullName: userD.fullName,
        role: userD.role,
      })
    );

    const firstRes = await cvGeneratePost(
      new Request("http://localhost:3000/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody()),
      })
    );
    expect(firstRes.status).toBe(200);
    const firstJson = await firstRes.json();
    expect(firstJson.data.unlockedFingerprint).toMatch(/^cvfp_/);
    expect(firstJson.data.remainingCredits).toBe(0);
    expect(activeJar.get(CV_UNLOCKS_COOKIE_NAME)).toBeDefined();

    // Ré-export du même CV permis sans deuxième crédit grâce à l'empreinte signée
    const repeatSameRes = await cvGeneratePost(
      new Request("http://localhost:3000/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody()),
      })
    );
    expect(repeatSameRes.status).toBe(200);

    // Modification d'identité sur le CV : crédit épuisé -> 402
    const modifiedCvRes = await cvGeneratePost(
      new Request("http://localhost:3000/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody({ fullName: "Autre Candidat" })),
      })
    );
    expect(modifiedCvRes.status).toBe(402);
  });

  it("supprime les crédits gratuits initiaux admin/démo et bloque l'admin par défaut sans adminBypass explicite", async () => {
    const seededAdmin = await getUserByEmail("admin@nichot.com");
    const seededDemo = await getUserByEmail("candidat@nichot.com");
    expect(seededAdmin?.cvCredits).toBe(0);
    expect(seededAdmin?.hasAllAccessPass).toBe(false);
    expect(seededDemo?.cvCredits).toBe(0);
    expect(seededDemo?.hasAllAccessPass).toBe(false);

    const now = new Date().toISOString();
    const superAdmin = await createUser({
      ...makeUserRecord({
        id: "sec-super-admin",
        email: "fabricewilliam73@gmail.com",
        fullName: "Administrateur Nichot",
        cvCredits: 0,
        hasAllAccessPass: false,
      }),
      role: "super_admin",
      createdAt: now,
      updatedAt: now,
    });
    const ordinaryUser = await createUser(
      makeUserRecord({
        id: "sec-regular-user",
        email: "regular.user@exemple.com",
        fullName: "Utilisateur Simple",
        cvCredits: 0,
        hasAllAccessPass: false,
      })
    );

    // 1. Un utilisateur simple qui forge adminBypass: true reste bloqué à 402
    activeJar.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: ordinaryUser.id,
        email: ordinaryUser.email,
        fullName: ordinaryUser.fullName,
        role: ordinaryUser.role,
      })
    );
    const forgedRes = await cvGeneratePost(
      new Request("http://localhost:3000/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody({ adminBypass: true })),
      })
    );
    expect(forgedRes.status).toBe(402);

    // 2. Le Super Admin connecté reste bloqué à 402 par défaut sans adminBypass
    activeJar.set(
      SESSION_COOKIE_NAME,
      await signSessionToken({
        userId: superAdmin.id,
        email: superAdmin.email,
        fullName: superAdmin.fullName,
        role: superAdmin.role,
      })
    );
    const defaultAdminRes = await cvGeneratePost(
      new Request("http://localhost:3000/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody()),
      })
    );
    expect(defaultAdminRes.status).toBe(402);

    // 3. Avec adminBypass: true côté Super Admin authentifié, l'export réussit sans écrire de cookie d'empreinte
    const explicitAdminRes = await cvGeneratePost(
      new Request("http://localhost:3000/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody({ adminBypass: true })),
      })
    );
    expect(explicitAdminRes.status).toBe(200);
    const explicitAdminJson = await explicitAdminRes.json();
    expect(explicitAdminJson.data.usedAdminBypass).toBe(true);
    expect(explicitAdminJson.data.unlockedFingerprint).toBeNull();
    expect(activeJar.get(CV_UNLOCKS_COOKIE_NAME)).toBeUndefined();
  });
});
