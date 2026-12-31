// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookieStore, sendMailMock } = vi.hoisted(() => ({
  cookieStore: new Map<string, string>(),
  sendMailMock: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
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

vi.mock("nodemailer", () => ({
  default: {
    createTransport: vi.fn(() => ({ sendMail: sendMailMock })),
  },
}));

import { resetMemorySnapshotForTests } from "@/db/local-store";
import {
  createUser,
  getUserById,
  listOpportunities,
  listPrograms,
} from "@/db/repository";
import { INITIAL_JOBS } from "@/db/seed-jobs";
import { SESSION_COOKIE_NAME, hashPassword, signSessionToken } from "@/lib/auth";
import {
  GUEST_TOKENS_COOKIE_NAME,
  hasJobApplyAccess,
  hasSimulatorAccess,
  resolveViewerEntitlements,
} from "@/lib/entitlements";
import {
  PREMIUM_ACTION_KEYS,
  normalizePremiumActions,
} from "@/lib/premium-actions";
import {
  cloneDefaultPlatformPricing,
  getStartingPriceEur,
  normalizePricingConfig,
} from "@/lib/pricing-defaults";
import { resetRateLimitsForTests } from "@/lib/anti-spam";
import { GET as pricingGet, PATCH as pricingPatch } from "@/app/api/v1/admin/pricing/route";
import { POST as checkoutPost } from "@/app/api/v1/checkout/route";
import { POST as cvGeneratePost } from "@/app/api/v1/cv/generate/route";
import { GET as cvPdfGet } from "@/app/api/v1/cv/pdf/route";
import { POST as jobApplyPost } from "@/app/api/v1/jobs/apply/route";
import {
  GET as opportunityProgressGet,
  POST as opportunityProgressPost,
} from "@/app/api/v1/opportunities/progress/route";
import {
  GET as procedureProgressGet,
  POST as procedureProgressPost,
} from "@/app/api/v1/procedures/progress/route";
import { GET as getPricingMd } from "@/app/pricing.md/route";

async function seedUser(params: {
  id: string;
  email: string;
  role: "user" | "admin" | "super_admin";
  cvCredits?: number;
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
    cvCredits: params.cvCredits ?? 0,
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

async function loginAs(user: {
  id: string;
  email: string;
  fullName: string;
  role: "user" | "admin" | "super_admin";
}) {
  const token = await signSessionToken({
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });
  cookieStore.set(SESSION_COOKIE_NAME, token);
}

function patchPricing(body: Record<string, unknown>) {
  return pricingPatch(
    new Request("http://www.nichot.com/api/v1/admin/pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

function buildCvBody(overrides: Record<string, unknown> = {}) {
  return {
    standardCountry: "france",
    mode: "free",
    templateId: "europass-ue",
    cvLanguage: "fr",
    autoOptimize: false,
    fullName: "Nadia Kamga",
    email: "nadia.kamga@exemple.com",
    phone: "+237 699112233",
    location: "Douala, Cameroun",
    headline: "Ingénieure Qualité Industrielle",
    summary: "Ingénieure qualité avec 5 ans d'expérience en production certifiée.",
    experiences: [
      {
        role: "Ingénieure Qualité",
        company: "Industrie Cameroun",
        location: "Douala",
        period: "2021 - 2026",
        achievements: ["Réduction des défauts de 22%"],
      },
    ],
    education: [
      {
        degree: "Master Qualité",
        school: "Université de Douala",
        year: "2021",
      },
    ],
    skills: ["ISO 9001", "Audit"],
    languages: [{ name: "Français", level: "C2" }],
    saveAndUnlockExport: true,
    ...overrides,
  };
}

describe("Activation / Désactivation des actions premium", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    resetRateLimitsForTests();
    cookieStore.clear();
    sendMailMock.mockReset();
    sendMailMock.mockResolvedValue({ messageId: "msg-test-1" });
  });

  it("normalise les actions premium par défaut à true et tolère les entrées invalides", () => {
    const defaults = normalizePremiumActions(undefined);
    for (const key of PREMIUM_ACTION_KEYS) {
      expect(defaults[key]).toEqual({
        key,
        isPremium: true,
        updatedAt: null,
        updatedBy: null,
      });
    }

    const fromGarbage = normalizePremiumActions({
      cv_export: { isPremium: "not-bool", updatedAt: 123, updatedBy: "" },
      job_apply: { isPremium: false, updatedAt: "2026-12-31T10:00:00Z", updatedBy: "admin@nichot.com" },
      unknown_key: { isPremium: false },
    });
    expect(fromGarbage.cv_export.isPremium).toBe(true);
    expect(fromGarbage.cv_export.updatedAt).toBeNull();
    expect(fromGarbage.cv_export.updatedBy).toBeNull();
    expect(fromGarbage.job_apply).toEqual({
      key: "job_apply",
      isPremium: false,
      updatedAt: "2026-12-31T10:00:00Z",
      updatedBy: "admin@nichot.com",
    });

    const fromNullPricing = normalizePricingConfig(null);
    for (const key of PREMIUM_ACTION_KEYS) {
      expect(fromNullPricing.premiumActions[key].isPremium).toBe(true);
    }
  });

  it("protège PATCH update_premium_actions (401/403/400) et autorise admin et super_admin avec audit préservé", async () => {
    const unauth = await patchPricing({
      action: "update_premium_actions",
      actions: { cv_export: false },
    });
    expect(unauth.status).toBe(401);

    const member = await seedUser({
      id: "pa-member",
      email: "member@nichot.com",
      role: "user",
    });
    await loginAs(member);
    const forbidden = await patchPricing({
      action: "update_premium_actions",
      actions: { cv_export: false },
    });
    expect(forbidden.status).toBe(403);

    const admin = await seedUser({
      id: "pa-admin",
      email: "admin@nichot.com",
      role: "admin",
    });
    await loginAs(admin);

    const emptyRes = await patchPricing({
      action: "update_premium_actions",
      actions: {},
    });
    expect(emptyRes.status).toBe(400);

    const adminRes = await patchPricing({
      action: "update_premium_actions",
      actions: { cv_export: false },
    });
    expect(adminRes.status).toBe(200);
    const adminJson = await adminRes.json();
    expect(adminJson.data.pricing.premiumActions.cv_export.isPremium).toBe(false);
    expect(adminJson.data.pricing.premiumActions.cv_export.updatedBy).toBe("admin@nichot.com");
    expect(adminJson.data.pricing.premiumActions.cv_export.updatedAt).toBeTruthy();
    expect(adminJson.data.pricing.premiumActions.job_apply.updatedAt).toBeNull();
    expect(adminJson.data.pricing.premiumActions.job_apply.updatedBy).toBeNull();

    const superAdmin = await seedUser({
      id: "pa-super",
      email: "super@nichot.com",
      role: "super_admin",
    });
    await loginAs(superAdmin);

    const superRes = await patchPricing({
      action: "update_premium_actions",
      actions: { job_apply: false },
    });
    expect(superRes.status).toBe(200);

    const getRes = await pricingGet();
    expect(getRes.status).toBe(200);
    const getJson = await getRes.json();
    expect(getJson.data.pricing.premiumActions.cv_export.isPremium).toBe(false);
    expect(getJson.data.pricing.premiumActions.cv_export.updatedBy).toBe("admin@nichot.com");
    expect(getJson.data.pricing.premiumActions.job_apply.isPremium).toBe(false);
    expect(getJson.data.pricing.premiumActions.job_apply.updatedBy).toBe("super@nichot.com");

    // update_platform et reset_defaults ne doivent pas écraser premiumActions
    const platRes = await patchPricing({
      action: "update_platform",
      products: { cv_pro: { eur: 9 } },
    });
    expect(platRes.status).toBe(200);
    const platJson = await platRes.json();
    expect(platJson.data.pricing.premiumActions.cv_export.isPremium).toBe(false);
    expect(platJson.data.pricing.premiumActions.job_apply.isPremium).toBe(false);

    const resetRes = await patchPricing({ action: "reset_defaults" });
    expect(resetRes.status).toBe(200);
    const resetJson = await resetRes.json();
    expect(resetJson.data.pricing.products.cv_pro.eur).toBe(8);
    expect(resetJson.data.pricing.premiumActions.cv_export.isPremium).toBe(false);
    expect(resetJson.data.pricing.premiumActions.job_apply.isPremium).toBe(false);
  });

  it("débloque globalement les procédures et opportunités payantes puis reverrouille au retour en premium", async () => {
    const admin = await seedUser({
      id: "pa-admin-guides",
      email: "guides-admin@nichot.com",
      role: "admin",
    });
    const member = await seedUser({
      id: "pa-member-guides",
      email: "guides-member@nichot.com",
      role: "user",
    });

    const programs = await listPrograms();
    const paidProgram = programs.find((p) => p.isPaidGuide && p.guidePriceEur > 0);
    expect(paidProgram).toBeDefined();

    const opportunities = await listOpportunities();
    const paidOpp = opportunities.find((o) => (o.isPaidGuide ?? true) && (o.guidePriceEur ?? 15) > 0);
    expect(paidOpp).toBeDefined();

    // Activer mode gratuit sur les deux
    await loginAs(admin);
    expect(
      (
        await patchPricing({
          action: "update_premium_actions",
          actions: { program_guides: false, opportunity_guides: false },
        })
      ).status
    ).toBe(200);

    // Utilisateur connecté non payant peut enregistrer la progression
    await loginAs(member);
    const progGetFree = await procedureProgressGet(
      new Request(
        `http://www.nichot.com/api/v1/procedures/progress?programSlug=${paidProgram!.slug}`
      )
    );
    expect((await progGetFree.json()).data.unlocked).toBe(true);

    const progSaveFree = await procedureProgressPost(
      new Request("http://www.nichot.com/api/v1/procedures/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programSlug: paidProgram!.slug,
          completedSteps: [1],
          notes: "Note test",
        }),
      })
    );
    expect(progSaveFree.status).toBe(200);

    const oppGetFree = await opportunityProgressGet(
      new Request(
        `http://www.nichot.com/api/v1/opportunities/progress?opportunitySlug=${paidOpp!.slug}`
      )
    );
    expect((await oppGetFree.json()).data.unlocked).toBe(true);

    const oppSaveFree = await opportunityProgressPost(
      new Request("http://www.nichot.com/api/v1/opportunities/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunitySlug: paidOpp!.slug,
          completedSteps: [1],
          notes: "Note opp",
        }),
      })
    );
    expect(oppSaveFree.status).toBe(200);

    // Repasser en premium -> reverrouillé pour membre connecté (403) et invité (402)
    await loginAs(admin);
    await patchPricing({
      action: "update_premium_actions",
      actions: { program_guides: true, opportunity_guides: true },
    });

    await loginAs(member);
    const progRelocked = await procedureProgressPost(
      new Request("http://www.nichot.com/api/v1/procedures/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programSlug: paidProgram!.slug,
          completedSteps: [1, 2],
          notes: "Tentative",
        }),
      })
    );
    expect(progRelocked.status).toBe(403);

    const oppRelocked = await opportunityProgressPost(
      new Request("http://www.nichot.com/api/v1/opportunities/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunitySlug: paidOpp!.slug,
          completedSteps: [1, 2],
          notes: "Tentative",
        }),
      })
    );
    expect(oppRelocked.status).toBe(403);

    cookieStore.clear();
    const guestLocked = await procedureProgressPost(
      new Request("http://www.nichot.com/api/v1/procedures/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programSlug: paidProgram!.slug,
          completedSteps: [1],
          notes: "",
        }),
      })
    );
    expect(guestLocked.status).toBe(402);
  });

  it("bloque le checkout avec 409 ACTION_FREE uniquement pour les produits devenus redondants", async () => {
    const admin = await seedUser({
      id: "pa-admin-checkout",
      email: "checkout-admin@nichot.com",
      role: "admin",
    });
    const programs = await listPrograms();
    const paidProgram = programs.find((p) => p.isPaidGuide && p.guidePriceEur > 0)!;
    const opportunities = await listOpportunities();
    const paidOpp = opportunities.find((o) => (o.isPaidGuide ?? true) && (o.guidePriceEur ?? 15) > 0)!;

    await loginAs(admin);
    await patchPricing({
      action: "update_premium_actions",
      actions: {
        cv_export: false,
        simulator_breakdown: false,
        program_guides: false,
      },
    });
    cookieStore.clear();

    const makeCheckout = (productType: string, productRef = "general") =>
      checkoutPost(
        new Request("http://www.nichot.com/api/v1/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "buyer@exemple.com",
            productType,
            productRef,
            currency: "EUR",
            paymentMethod: "mobile_money",
          }),
        })
      );

    // cv_single, simulator_single, program_pack(program) sont bloqués
    const cvSingleRes = await makeCheckout("cv_single");
    expect(cvSingleRes.status).toBe(409);
    expect((await cvSingleRes.json()).error.code).toBe("ACTION_FREE");

    const simRes = await makeCheckout("simulator_single");
    expect(simRes.status).toBe(409);
    expect((await simRes.json()).error.code).toBe("ACTION_FREE");

    const progPackRes = await makeCheckout("program_pack", paidProgram.slug);
    expect(progPackRes.status).toBe(409);
    expect((await progPackRes.json()).error.code).toBe("ACTION_FREE");

    // cv_pro et opportunity_pack restent non-409 tant que job_apply / opportunity_guides sont payants
    const cvProAllowed = await makeCheckout("cv_pro");
    expect(cvProAllowed.status).not.toBe(409);

    const oppViaProgramPackAllowed = await makeCheckout("program_pack", paidOpp.slug);
    expect(oppViaProgramPackAllowed.status).not.toBe(409);

    // Passer job_apply et opportunity_guides en gratuit -> cv_pro, job_apply_single, opportunity_pack bloqués
    await loginAs(admin);
    await patchPricing({
      action: "update_premium_actions",
      actions: { job_apply: false, opportunity_guides: false },
    });
    cookieStore.clear();

    const jobSingleRes = await makeCheckout("job_apply_single");
    expect(jobSingleRes.status).toBe(409);
    expect((await jobSingleRes.json()).error.code).toBe("ACTION_FREE");

    const cvProBlocked = await makeCheckout("cv_pro");
    expect(cvProBlocked.status).toBe(409);
    expect((await cvProBlocked.json()).error.code).toBe("ACTION_FREE");

    const oppPackBlocked = await makeCheckout("program_pack", paidOpp.slug);
    expect(oppPackBlocked.status).toBe(409);
    expect((await oppPackBlocked.json()).error.code).toBe("ACTION_FREE");
  });

  it("permet l'export CV gratuit (invité + PDF + préservation des crédits) et conserve les CV déjà exportés après retour en premium", async () => {
    const admin = await seedUser({
      id: "pa-admin-cv",
      email: "cv-admin@nichot.com",
      role: "admin",
    });
    await loginAs(admin);
    await patchPricing({
      action: "update_premium_actions",
      actions: { cv_export: false },
    });

    // 1. Invité exporte un CV gratuitement
    cookieStore.clear();
    const guestGenRes = await cvGeneratePost(
      new Request("http://www.nichot.com/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody()),
      })
    );
    expect(guestGenRes.status).toBe(200);
    const guestGenJson = await guestGenRes.json();
    expect(guestGenJson.data.usedFreeAction).toBe(true);
    const guestCvId = guestGenJson.data.cvProfileId as string;
    expect(guestCvId).toBeTruthy();
    expect(cookieStore.get(GUEST_TOKENS_COOKIE_NAME)).toBeTruthy();

    // Téléchargement PDF immédiat pour cet invité
    const pdfResFree = await cvPdfGet(
      new Request(`http://www.nichot.com/api/v1/cv/pdf?cvId=${encodeURIComponent(guestCvId)}`)
    );
    expect(pdfResFree.status).toBe(200);
    expect(pdfResFree.headers.get("Content-Type")).toContain("application/pdf");

    // Sauvegarder le cookie invité avant de switcher
    const savedGuestTokenCookie = cookieStore.get(GUEST_TOKENS_COOKIE_NAME)!;

    // 2. Utilisateur connecté avec 3 crédits ne perd aucun crédit
    const creditedUser = await seedUser({
      id: "pa-credited",
      email: "credited@nichot.com",
      role: "user",
      cvCredits: 3,
    });
    cookieStore.clear();
    await loginAs(creditedUser);
    const userGenRes = await cvGeneratePost(
      new Request("http://www.nichot.com/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody({ email: "credited@nichot.com" })),
      })
    );
    expect(userGenRes.status).toBe(200);
    expect((await userGenRes.json()).data.usedFreeAction).toBe(true);
    const refreshedUser = await getUserById(creditedUser.id, { bypassCache: true });
    expect(refreshedUser?.cvCredits).toBe(3);

    // 3. Retour en mode premium
    await loginAs(admin);
    await patchPricing({
      action: "update_premium_actions",
      actions: { cv_export: true },
    });

    // Le CV déjà exporté reste téléchargeable (grandfathered)
    cookieStore.clear();
    cookieStore.set(GUEST_TOKENS_COOKIE_NAME, savedGuestTokenCookie);
    const pdfResGrandfathered = await cvPdfGet(
      new Request(`http://www.nichot.com/api/v1/cv/pdf?cvId=${encodeURIComponent(guestCvId)}`)
    );
    expect(pdfResGrandfathered.status).toBe(200);

    // Un nouvel invité sans paiement reçoit 402
    cookieStore.clear();
    const blockedGenRes = await cvGeneratePost(
      new Request("http://www.nichot.com/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildCvBody({ fullName: "Autre Candidat" })),
      })
    );
    expect(blockedGenRes.status).toBe(402);
  });

  it("ouvre job_apply et simulator_breakdown pour les invités et met à jour getStartingPriceEur et pricing.md", async () => {
    const admin = await seedUser({
      id: "pa-admin-misc",
      email: "misc-admin@nichot.com",
      role: "admin",
    });
    await loginAs(admin);
    await patchPricing({
      action: "update_premium_actions",
      actions: {
        job_apply: false,
        simulator_breakdown: false,
      },
    });
    cookieStore.clear();

    const ent = await resolveViewerEntitlements();
    expect(hasJobApplyAccess(ent, "any-job-id")).toBe(true);
    expect(hasSimulatorAccess(ent, "any-program-slug")).toBe(true);

    // POST /api/v1/jobs/apply ne renvoie pas 402
    const targetJob = INITIAL_JOBS[0];
    const applyRes = await jobApplyPost(
      new Request("http://www.nichot.com/api/v1/jobs/apply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.55",
        },
        body: JSON.stringify({
          jobId: targetJob.id,
          candidateName: "Paul Mbarga",
          candidateEmail: "paul.mbarga@exemple.com",
          message: "Je souhaite candidater directement pour ce poste avec mon parcours.",
          customCvSummary: "5 ans d'expérience en développement logiciel et gestion de projets.",
          locale: "fr",
        }),
      })
    );
    expect(applyRes.status).not.toBe(402);

    // getStartingPriceEur ignore job_apply_single (2 EUR) et simulator_single (2 EUR)
    const pricing = cloneDefaultPlatformPricing();
    pricing.premiumActions.job_apply.isPremium = false;
    pricing.premiumActions.simulator_breakdown.isPremium = false;
    expect(getStartingPriceEur(pricing).eur).toBe(pricing.products.cv_single.eur);

    // pricing.md inclut la section et la mention gratuite
    const mdRes = await getPricingMd();
    expect(mdRes.status).toBe(200);
    const mdBody = await mdRes.text();
    expect(mdBody).toContain("## Currently Free Actions (Actions Actuellement Gratuites)");
    expect(mdBody).toContain("Gratuit actuellement");
  });
});
