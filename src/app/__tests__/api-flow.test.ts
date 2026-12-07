// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn(() => undefined),
    set: vi.fn(),
    delete: vi.fn(),
  })),
}));
import { resetMemorySnapshotForTests } from "@/db/local-store";
import { getSyncSettings, listSyncLogs, updateSyncSettings } from "@/db/repository";
import { runScheduledSync } from "@/lib/sync-engine";
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from "@/lib/auth";
import { POST as checkoutPost } from "@/app/api/v1/checkout/route";
import { POST as cvGeneratePost } from "@/app/api/v1/cv/generate/route";

describe("Moteur de synchronisation configurable (toutes les X minutes)", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    vi.restoreAllMocks();
  });

  it("ignore la synchro non forcée avant l'échéance puis l'exécute quand l'intervalle X minutes est écoulé", async () => {
    const updatedSettings = await updateSyncSettings({
      intervalMinutes: 10,
      autoSyncEnabled: true,
      lastSyncAt: new Date().toISOString(),
      nextSyncAt: new Date(Date.now() + 10 * 60_000).toISOString(),
    });
    expect(updatedSettings.intervalMinutes).toBe(10);

    // Trop tôt -> ignoré
    const earlyRun = await runScheduledSync({ triggerType: "cron", force: false });
    expect(earlyRun.executed).toBe(false);
    expect(earlyRun.reason).toBe("interval_not_elapsed");

    // Simule l'échéance dépassée (nextSyncAt dans le passé)
    await updateSyncSettings({
      nextSyncAt: new Date(Date.now() - 5_000).toISOString(),
    });

    vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [
            {
              slug: "test-job-berlin",
              title: "Cloud Engineer (Visa Sponsorship)",
              company_name: "Berlin Cloud GmbH",
              location: "Berlin, Germany",
              remote: true,
              tags: ["TypeScript", "Visa"],
              url: "https://example.com/job",
            },
          ],
        }),
        { status: 200 }
      )
    );

    const dueRun = await runScheduledSync({ triggerType: "cron", force: false });
    expect(dueRun.executed).toBe(true);
    expect(dueRun.log?.itemsAdded).toBe(1);

    const latestSettings = await getSyncSettings();
    const diffMinutes = Math.round(
      (new Date(latestSettings.nextSyncAt).getTime() -
        new Date(latestSettings.lastSyncAt).getTime()) /
        60_000
    );
    expect(diffMinutes).toBe(10);

    const logs = await listSyncLogs(5);
    expect(logs[0]?.triggerType).toBe("cron");
  });
});

describe("Sécurité Auth JWT & Checkout Monétisation", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
  });

  it("hache et vérifie les mots de passe et les jetons JWT", async () => {
    const hash = await hashPassword("SuperSecret2026!");
    expect(await verifyPassword("SuperSecret2026!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);

    const token = await signSessionToken({
      userId: "user-1",
      email: "test@nichot.com",
      fullName: "Test User",
      role: "admin",
    });
    const decoded = await verifySessionToken(token);
    expect(decoded?.role).toBe("admin");
    expect(decoded?.email).toBe("test@nichot.com");
  });

  it("valide et enregistre une commande Pack Procédure via /api/v1/checkout", async () => {
    const req = new Request("http://localhost/api/v1/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productType: "program_pack",
        productRef: "canada-entree-express",
        email: "acheteur@nichot.com",
        currency: "XAF",
        paymentMethod: "mobile_money",
      }),
    });

    const res = await checkoutPost(req);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.order.amountXaf).toBe(14900);
    expect(json.data.unlocked).toBe(true);
  });
});

describe("API Génération CV Multi-Pays & Programmes (/api/v1/cv/generate)", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
  });

  it("génère un CV moderne libre pour le Gabon avec optimisation des tâches", async () => {
    const req = new Request("http://localhost/api/v1/cv/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        standardCountry: "gabon",
        mode: "free",
        templateId: "executif-prestige",
        fullName: "Marc Obiang",
        email: "marc.obiang@exemple.com",
        phone: "+241 06 12 34 56",
        location: "Libreville, Gabon",
        headline: "Coordinateur Logistique",
        summary: "Professionnel avec 4 ans d'expérience dans la gestio de flux portuaires.",
        experiences: [
          {
            role: "Agent Transit",
            company: "Port Owendo",
            location: "Owendo",
            period: "2022 - Présent",
            achievements: [
              "Suivi des conteneurs, préparation des dossiers douane, coordination transport routier, facturation client.",
            ],
          },
        ],
        education: [{ degree: "Licence Logistique", school: "UOB", year: "2021" }],
        skills: ["Logistique", "Douane", "SYDONIA", "bilan."],
        languages: [{ name: "Français", level: "Courant" }],
      }),
    });

    const res = await cvGeneratePost(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.profile.standardCountry).toBe("gabon");
    expect(json.data.analysis.appliedTemplateId).toBe("executif-prestige");
    expect(json.data.profile.experiences[0].achievements.length).toBeGreaterThanOrEqual(3);
    expect(json.data.profile.summary).toContain("gestion de flux portuaires");
    expect(json.data.profile.summary).not.toContain("gestio ");
    expect(json.data.profile.skills).not.toContain("bilan.");
  });

  it("impose le standard Nouvelle-Zélande AEWV et Canada Entrée Express via l'API", async () => {
    const nzReq = new Request("http://localhost/api/v1/cv/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        standardCountry: "nouvelle-zelande",
        mode: "program",
        targetProgramSlug: "nouvelle-zelande-aewv",
        templateId: "moderne-colonne",
        fullName: "Paul Mba",
        email: "paul.mba@example.com",
        phone: "+237 690000000",
        location: "Douala",
        headline: "Mécanicien Engins Lourds",
        summary: "Heavy diesel mechanic with 5 years of experience.",
        experiences: [
          {
            role: "Diesel Mechanic",
            company: "Heavy Fleet",
            location: "Douala",
            period: "2020 - 2025",
            achievements: ["Maintained hydraulic excavators and fleet trucks."],
          },
        ],
        education: [{ degree: "BTS Mécanique", school: "ENSET", year: "2019" }],
        skills: ["Diesel", "Hydraulique", "Diagnostic"],
        languages: [{ name: "English", level: "IELTS 6.0" }],
      }),
    });

    const nzRes = await cvGeneratePost(nzReq);
    expect(nzRes.status).toBe(200);
    const nzJson = await nzRes.json();
    expect(nzJson.data.analysis.appliedTemplateId).toBe("uk-anz-standard");
    expect(nzJson.data.analysis.language).toBe("en");

    const caReq = new Request("http://localhost/api/v1/cv/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        standardCountry: "canada",
        mode: "program",
        targetProgramSlug: "canada-entree-express",
        templateId: "moderne-colonne",
        fullName: "Paul Mba",
        email: "paul.mba@example.com",
        phone: "+237 690000000",
        location: "Douala",
        headline: "Développeur Full-Stack",
        summary: "Développeur avec 4 ans d'expérience en Next.js et PostgreSQL.",
        experiences: [
          {
            role: "Développeur",
            company: "Tech",
            location: "Douala",
            period: "2022 - Présent",
            achievements: ["Développement d'applications web SaaS."],
          },
        ],
        education: [{ degree: "Licence Informatique", school: "UD", year: "2020" }],
        skills: ["Next.js", "TypeScript", "PostgreSQL", "API REST"],
        languages: [{ name: "Français", level: "NCLC 8" }],
      }),
    });

    const caRes = await cvGeneratePost(caReq);
    expect(caRes.status).toBe(200);
    const caJson = await caRes.json();
    expect(caJson.data.analysis.appliedTemplateId).toBe("canadien-ats");
  });
});
