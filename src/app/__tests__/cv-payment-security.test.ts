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

describe("Persistance visiteur sans compte, PDF serveur binaire et verrouillage strict 1 paiement = 1 CV", () => {
  const clearJar = () => {
    for (const key of Array.from(activeJar.keys())) {
      activeJar.delete(key);
    }
  };

  const syncResCookies = (res: Response) => {
    const cookieStore = (
      res as unknown as {
        cookies?: { getAll?: () => Array<{ name: string; value: string }> };
      }
    ).cookies;
    for (const item of cookieStore?.getAll?.() ?? []) {
      activeJar.set(item.name, item.value);
    }
  };

  const makeGuestDraft = (overrides: Record<string, unknown> = {}) => ({
    fullName: "Nadia Fomba",
    email: "nadia.fomba.guest@exemple.com",
    phone: "+237691234567",
    location: "Yaounde, Cameroun",
    headline: "Comptable Senior SYSCOHADA",
    summary: "8 ans d'experience en audit financier et fiscalite CEMAC.",
    mode: "free",
    standardCountry: "cameroun",
    targetCountry: "Canada",
    targetJobTitle: "Analyste financier",
    targetJobId: null,
    targetProgramSlug: null,
    templateId: "epure-suisse",
    accentColor: "navy",
    cvLanguage: "fr",
    targetPages: 1,
    skills: ["SYSCOHADA", "Audit", "Excel"],
    languages: [{ name: "Francais", level: "Courant" }],
    experiences: [
      {
        role: "Comptable Senior",
        company: "Cabinet Horizon",
        location: "Yaounde",
        period: "2020 - 2026",
        achievements: ["Cloture annuelle de 25 PME CEMAC"],
      },
    ],
    education: [
      {
        degree: "Master Comptabilite Controle Audit",
        school: "Universite de Yaounde II",
        year: "2019",
      },
    ],
    certifications: ["DECF"],
    programMeta: {},
    showReferencesFooter: false,
    ...overrides,
  });

  it("permet a un visiteur non connecte d'acheter un CV, le restaure apres rafraichissement via resolveViewerSavedCvs, sert le PDF serveur au payeur / lien ?receipt= et bloque un tiers (402)", async () => {
    clearJar();
    const { NextRequest } = await import("next/server");
    const { POST: checkoutPost } = await import("@/app/api/v1/checkout/route");
    const { GET: verifyGet } = await import("@/app/api/v1/checkout/verify/route");
    const { GET: cvPdfGet, POST: cvPdfPost } = await import("@/app/api/v1/cv/pdf/route");
    const { resolveViewerSavedCvs, GUEST_TOKENS_COOKIE_NAME } = await import(
      "@/lib/entitlements"
    );
    const { getOrderByReferenceCode, getCvProfileByOrderId } = await import(
      "@/db/repository"
    );

    const draft = makeGuestDraft();
    const checkoutReq = new NextRequest("http://localhost/api/v1/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: draft.email,
        productType: "cv_single",
        paymentMethod: "mobile_money",
        currency: "EUR",
        returnUrl: "/cv-studio",
        locale: "fr",
        cvDraft: draft,
      }),
    });
    const checkoutRes = await checkoutPost(checkoutReq);
    syncResCookies(checkoutRes);
    const checkoutJson = await checkoutRes.json();
    expect(checkoutRes.status).toBe(201);
    expect(checkoutJson.success).toBe(true);

    const referenceCode = checkoutJson.data.order?.referenceCode as string;
    expect(referenceCode).toBeTruthy();

    const verifyReq = new NextRequest(
      `http://localhost/api/v1/checkout/verify?ref=${encodeURIComponent(referenceCode)}`,
      { method: "GET" }
    );
    const verifyRes = await verifyGet(verifyReq);
    syncResCookies(verifyRes);
    const verifyJson = await verifyRes.json();
    expect(verifyRes.status).toBe(200);
    expect(verifyJson.data.browserUnlocked).toBe(true);
    expect(verifyJson.data.receiptToken).toBeTruthy();
    expect(verifyJson.data.boundCvProfile?.id).toBeTruthy();
    expect(activeJar.get(GUEST_TOKENS_COOKIE_NAME)).toBeTruthy();

    const receiptToken = verifyJson.data.receiptToken as string;
    const cvId = verifyJson.data.boundCvProfile.id as string;
    const order = await getOrderByReferenceCode(referenceCode);
    expect(order).not.toBeNull();
    expect(order?.userId).toBeNull();
    expect(order?.boundCvProfileId).toBe(cvId);
    const boundProfile = await getCvProfileByOrderId(order!.id);
    expect(boundProfile?.id).toBe(cvId);
    expect(boundProfile?.isPaidExport).toBe(true);

    // Simule un rafraichissement complet F5 : SSR relit les cookies HttpOnly navigateur
    const savedResult = await resolveViewerSavedCvs();
    expect(savedResult.cvs.some((cv) => cv.id === cvId)).toBe(true);

    // Telechargement binaire PDF autorise pour le navigateur payeur
    const pdfGetRes = await cvPdfGet(
      new NextRequest(`http://localhost/api/v1/cv/pdf?cvId=${encodeURIComponent(cvId)}`)
    );
    expect(pdfGetRes.status).toBe(200);
    expect(pdfGetRes.headers.get("content-type")).toContain("application/pdf");
    const pdfBytes = new Uint8Array(await pdfGetRes.arrayBuffer());
    expect(Buffer.from(pdfBytes.slice(0, 5)).toString("ascii")).toBe("%PDF-");

    // Un navigateur tiers sans cookie recoit HTTP 402 s'il tente de telecharger ce CV ou d'exporter le brouillon
    const savedCookies = Array.from(activeJar.entries());
    clearJar();
    const unauthorizedRes = await cvPdfGet(
      new NextRequest(`http://localhost/api/v1/cv/pdf?cvId=${encodeURIComponent(cvId)}`)
    );
    expect(unauthorizedRes.status).toBe(402);

    const unauthorizedPostRes = await cvPdfPost(
      new NextRequest("http://localhost/api/v1/cv/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvId }),
      })
    );
    if (unauthorizedPostRes.status !== 402) {
      throw new Error(
        `Unexpected unauthorizedPostRes status=${unauthorizedPostRes.status}: ${JSON.stringify(
          await unauthorizedPostRes.json()
        )}`
      );
    }
    expect(unauthorizedPostRes.status).toBe(402);

    // Par contre, un nouvel appareil avec le lien magique ?receipt= recupere le PDF + synchronise son cookie via /verify?receipt=
    const receiptPdfRes = await cvPdfGet(
      new NextRequest(
        `http://localhost/api/v1/cv/pdf?cvId=${encodeURIComponent(cvId)}&receipt=${encodeURIComponent(receiptToken)}`
      )
    );
    expect(receiptPdfRes.status).toBe(200);
    const receiptBytes = new Uint8Array(await receiptPdfRes.arrayBuffer());
    expect(Buffer.from(receiptBytes.slice(0, 5)).toString("ascii")).toBe("%PDF-");

    const receiptVerifyRes = await verifyGet(
      new NextRequest(
        `http://localhost/api/v1/checkout/verify?receipt=${encodeURIComponent(receiptToken)}`,
        { method: "GET" }
      )
    );
    syncResCookies(receiptVerifyRes);
    expect(receiptVerifyRes.status).toBe(200);
    expect(activeJar.get(GUEST_TOKENS_COOKIE_NAME)).toBeTruthy();

    clearJar();
    for (const [k, v] of savedCookies) {
      activeJar.set(k, v);
    }
  });

  it("verrouille cv_single sur un seul individu : re-export illimite, max 2 retouches de fautes sous 30 min, blocage au 3e edit et blocage si changement d'identite (402)", async () => {
    clearJar();
    const { NextRequest } = await import("next/server");
    const { POST: checkoutPost } = await import("@/app/api/v1/checkout/route");
    const { GET: verifyGet } = await import("@/app/api/v1/checkout/verify/route");
    const { POST: generatePost } = await import("@/app/api/v1/cv/generate/route");

    const draft = makeGuestDraft({
      fullName: "Pauline Ekambi",
      email: "pauline.ekambi.lock@exemple.com",
      phone: "+237670112233",
    });

    const checkoutRes = await checkoutPost(
      new NextRequest("http://localhost/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: draft.email,
          productType: "cv_single",
          paymentMethod: "mobile_money",
          currency: "EUR",
          returnUrl: "/cv-studio",
          locale: "fr",
          cvDraft: draft,
        }),
      })
    );
    syncResCookies(checkoutRes);
    const checkoutJson = await checkoutRes.json();
    const referenceCode = checkoutJson.data.order?.referenceCode as string;

    const verifyRes = await verifyGet(
      new NextRequest(
        `http://localhost/api/v1/checkout/verify?ref=${encodeURIComponent(referenceCode)}`,
        { method: "GET" }
      )
    );
    syncResCookies(verifyRes);
    const verifyJson = await verifyRes.json();
    expect(verifyRes.status).toBe(200);
    const cvProfileId = verifyJson.data.boundCvProfile?.id as string;

    // 1. Re-export du meme CV sans changement -> autorise gratuitement
    const sameRes = await generatePost(
      new NextRequest("http://localhost/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, cvProfileId }),
      })
    );
    syncResCookies(sameRes);
    expect(sameRes.status).toBe(200);

    // 2. Retouche mineure #1 (meme nom/email/tel/pays) -> autorisee (revisionsUsed = 1)
    const edit1Res = await generatePost(
      new NextRequest("http://localhost/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          cvProfileId,
          headline: "Comptable Senior SYSCOHADA & Audit",
        }),
      })
    );
    syncResCookies(edit1Res);
    if (edit1Res.status !== 200) {
      throw new Error(`edit1 failed (${edit1Res.status}): ${JSON.stringify(await edit1Res.json())}`);
    }
    expect(edit1Res.status).toBe(200);

    // 3. Retouche mineure #2 (meme nom/email/tel/pays) -> autorisee (revisionsUsed = 2)
    const edit2Res = await generatePost(
      new NextRequest("http://localhost/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          cvProfileId,
          headline: "Comptable Senior SYSCOHADA, Audit & Fiscalite",
        }),
      })
    );
    syncResCookies(edit2Res);
    expect(edit2Res.status).toBe(200);

    // 4. Retouche #3 -> bloquee 402 PAYMENT_REQUIRED
    const edit3Res = await generatePost(
      new NextRequest("http://localhost/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          cvProfileId,
          headline: "Directrice Financiere",
        }),
      })
    );
    expect(edit3Res.status).toBe(402);

    // 5. Changement d'identite -> bloque immediatement 402 PAYMENT_REQUIRED (sur un nouveau paiement cv_single)
    clearJar();
    const draftIdentityLock = makeGuestDraft({
      fullName: "Marc Biyiha",
      email: "marc.biyiha@exemple.com",
      phone: "+237699887766",
    });
    const c2Res = await checkoutPost(
      new NextRequest("http://localhost/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: draftIdentityLock.email,
          productType: "cv_single",
          paymentMethod: "mobile_money",
          currency: "EUR",
          returnUrl: "/cv-studio",
          locale: "fr",
          cvDraft: draftIdentityLock,
        }),
      })
    );
    syncResCookies(c2Res);
    const c2Json = await c2Res.json();
    const c2Ref = c2Json.data.order?.referenceCode as string;
    const v2Res = await verifyGet(
      new NextRequest(
        `http://localhost/api/v1/checkout/verify?ref=${encodeURIComponent(c2Ref)}`,
        { method: "GET" }
      )
    );
    syncResCookies(v2Res);
    const v2Json = await v2Res.json();

    const switchedIdentityRes = await generatePost(
      new NextRequest("http://localhost/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draftIdentityLock,
          cvProfileId: v2Json.data.boundCvProfile?.id,
          fullName: "Autre Candidat Complet",
          email: "autre.candidat@exemple.com",
        }),
      })
    );
    expect(switchedIdentityRes.status).toBe(402);
  });

  it("rattache automatiquement les commandes et cv_profiles visiteur d'un autre email au compte lors de claimPaidOrdersForUser", async () => {
    clearJar();
    const { NextRequest } = await import("next/server");
    const { POST: checkoutPost } = await import("@/app/api/v1/checkout/route");
    const { GET: verifyGet } = await import("@/app/api/v1/checkout/verify/route");
    const { getGuestAccessHashesFromCookie } = await import("@/lib/entitlements");
    const { claimPaidOrdersForUser } = await import("@/lib/checkout-fulfillment");
    const {
      createUser,
      getOrderByReferenceCode,
      getCvProfileByOrderId,
    } = await import("@/db/repository");

    const draft = makeGuestDraft({
      fullName: "Clarisse Tchinda",
      email: "clarisse.achat.guest@exemple.com",
      phone: "+237655443322",
    });

    const checkoutRes = await checkoutPost(
      new NextRequest("http://localhost/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: draft.email,
          productType: "cv_single",
          paymentMethod: "mobile_money",
          currency: "EUR",
          returnUrl: "/cv-studio",
          locale: "fr",
          cvDraft: draft,
        }),
      })
    );
    syncResCookies(checkoutRes);
    const checkoutJson = await checkoutRes.json();
    const referenceCode = checkoutJson.data.order?.referenceCode as string;

    const verifyRes = await verifyGet(
      new NextRequest(
        `http://localhost/api/v1/checkout/verify?ref=${encodeURIComponent(referenceCode)}`,
        { method: "GET" }
      )
    );
    syncResCookies(verifyRes);

    const guestAccessHashes = await getGuestAccessHashesFromCookie();
    expect(guestAccessHashes.length).toBeGreaterThan(0);

    const accountUser = await createUser(
      makeUserRecord({
        id: `user-claim-${Date.now()}`,
        email: `clarisse.compte.${Date.now()}@exemple.com`,
        fullName: "Clarisse Tchinda",
      })
    );

    const claimResult = await claimPaidOrdersForUser(accountUser, {
      refs: [referenceCode],
      guestHashes: guestAccessHashes,
    });
    expect(claimResult).toBeTruthy();

    const updatedOrder = await getOrderByReferenceCode(referenceCode);
    expect(updatedOrder?.userId).toBe(accountUser.id);
    const updatedProfile = await getCvProfileByOrderId(updatedOrder!.id);
    expect(updatedProfile?.userId).toBe(accountUser.id);

    const { listCvProfilesByOrderIds } = await import("@/db/repository");
    const claimedList = await listCvProfilesByOrderIds([updatedOrder!.id]);
    expect(claimedList.some((cv) => cv.id === updatedProfile!.id && cv.userId === accountUser.id)).toBe(true);
  });

  it("autorise le re-export d'un CV materialise avec ses champs optimises sans consommer de retouche", async () => {
    clearJar();
    const { NextRequest } = await import("next/server");
    const { POST: checkoutPost } = await import("@/app/api/v1/checkout/route");
    const { GET: verifyGet } = await import("@/app/api/v1/checkout/verify/route");
    const { POST: generatePost } = await import("@/app/api/v1/cv/generate/route");

    const draft = makeGuestDraft({
      headline: "comptable",
      summary: "comptable experimente",
      skills: ["sage saari", "bilan"],
    });

    const checkoutRes = await checkoutPost(
      new Request("http://localhost/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: draft.email,
          productType: "cv_single",
          paymentMethod: "mobile_money",
          currency: "XAF",
          returnPath: "/cv-studio",
          locale: "fr",
          cvDraft: draft,
        }),
      })
    );
    syncResCookies(checkoutRes);
    const checkoutJson = await checkoutRes.json();
    const referenceCode = checkoutJson.data.order?.referenceCode as string;

    const verifyRes = await verifyGet(
      new NextRequest(
        `http://localhost/api/v1/checkout/verify?ref=${encodeURIComponent(referenceCode)}`,
        { method: "GET" }
      )
    );
    syncResCookies(verifyRes);
    const verifyJson = await verifyRes.json();
    const profile = verifyJson.data.boundCvProfile;
    expect(profile).toBeTruthy();

    // Re-export avec les champs optimises restaures dans le formulaire
    const exportOptimizedRes = await generatePost(
      new NextRequest("http://localhost/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          standardCountry: profile.standardCountry,
          mode: profile.mode,
          templateId: profile.templateId,
          cvLanguage: profile.cvLanguage,
          autoOptimize: true,
          fullName: profile.fullName,
          email: profile.email,
          phone: profile.phone,
          location: profile.location,
          headline: profile.headline,
          summary: profile.summary,
          experiences: profile.experiences,
          education: profile.education,
          skills: profile.skills,
          certifications: profile.certifications,
          languages: profile.languages,
          programMeta: profile.programMeta,
          cvProfileId: profile.id,
          saveAndUnlockExport: true,
        }),
      })
    );
    expect(exportOptimizedRes.status).toBe(200);
    const exportJson = await exportOptimizedRes.json();
    expect(exportJson.data.revisionsUsed).toBe(0);
  });
});
