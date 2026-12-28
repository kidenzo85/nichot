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
import {
  createOrUpdateJob,
  getSyncSettings,
  listJobs,
  listSyncLogs,
  updateSyncSettings,
} from "@/db/repository";
import { runScheduledSync } from "@/lib/sync-engine";
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from "@/lib/auth";
import { POST as checkoutPost } from "@/app/api/v1/checkout/route";
import { POST as cvGeneratePost } from "@/app/api/v1/cv/generate/route";
import { POST as oppProgressPost } from "@/app/api/v1/opportunities/progress/route";
import { POST as procProgressPost } from "@/app/api/v1/procedures/progress/route";
import {
  GET as countryPrefGet,
  POST as countryPrefPost,
} from "@/app/api/v1/preferences/country/route";
import * as entitlementsModule from "@/lib/entitlements";

describe("Moteur de synchronisation configurable (toutes les X minutes)", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    vi.restoreAllMocks();
  });

  it("ignore la synchro non forcée avant l'échéance puis exécute les flux multi-pays quand X minutes sont écoulées", async () => {
    const updatedSettings = await updateSyncSettings({
      intervalMinutes: 10,
      autoSyncEnabled: true,
      lastSyncAt: new Date().toISOString(),
      nextSyncAt: new Date(Date.now() + 10 * 60_000).toISOString(),
    });
    expect(updatedSettings.intervalMinutes).toBe(10);

    // Ajoute une vieille offre étudiante externe pour vérifier le nettoyage automatique
    await createOrUpdateJob({
      id: "ext-an-werkstudent-test",
      slug: "ext-werkstudent-test",
      externalId: "arbeitnow:werkstudent-test",
      title: "Werkstudent Recruiting (m/w/d)",
      company: "Test GmbH",
      countrySlug: "allemagne",
      city: "Berlin",
      jobScope: "international",
      visaSponsorship: false,
      remoteAllowed: false,
      sector: "Commerce & Support",
      contractType: "Temps partiel",
      salaryLabel: "Selon profil",
      experienceLevel: "Étudiant",
      languages: ["Allemand"],
      description: "Ancien poste étudiant.",
      requirements: [],
      keywords: [],
      applyUrl: "https://example.com/old",
      contactEmail: "careers@test-gmbh.de",
      sourceName: "Arbeitnow Live Feed",
      isFeatured: false,
      isActive: true,
      publishedAt: new Date().toISOString(),
      syncedAt: new Date().toISOString(),
    });

    // Trop tôt -> ignoré
    const earlyRun = await runScheduledSync({ triggerType: "cron", force: false });
    expect(earlyRun.executed).toBe(false);
    expect(earlyRun.reason).toBe("interval_not_elapsed");

    // Simule l'échéance dépassée (nextSyncAt dans le passé)
    await updateSyncSettings({
      nextSyncAt: new Date(Date.now() - 5_000).toISOString(),
    });

    vi.spyOn(global, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

      if (url.includes("arbeitnow.com")) {
        return new Response(
          JSON.stringify({
            data: [
              {
                slug: "test-job-berlin",
                title: "Cloud Engineer (Visa Sponsorship)",
                company_name: "Berlin Cloud GmbH",
                location: "Berlin, Germany",
                remote: true,
                tags: ["TypeScript", "Visa"],
                url: "https://example.com/berlin-job",
              },
            ],
          }),
          { status: 200 }
        );
      }

      if (url.includes("jobicy.com") && url.includes("geo=canada")) {
        return new Response(
          JSON.stringify({
            jobs: [
              {
                id: 991001,
                url: "https://jobicy.com/jobs/991001",
                jobTitle: "Senior Backend Engineer",
                companyName: "MapleTech Inc",
                jobIndustry: ["Software Engineering"],
                jobType: ["Full-Time"],
                jobGeo: "Canada",
                jobExcerpt: "Remote role open across Canada.",
                salaryMin: 110000,
                salaryMax: 135000,
                salaryCurrency: "CAD",
                salaryPeriod: "yearly",
              },
            ],
          }),
          { status: 200 }
        );
      }

      if (url.includes("jobs.nhs.uk")) {
        return new Response(
          `<?xml version='1.0' encoding='UTF-8'?><nhsJobs><vacancyDetails><id>778899</id><title>Registered Nurse Band 5</title><description>Hospital nursing role eligible for Health and Care Visa.</description><employer>Manchester NHS Trust</employer><type>Permanent</type><salary>£30000 to £36000</salary><postDate>${new Date().toISOString()}</postDate><url>https://beta.jobs.nhs.uk/candidate/jobadvert/778899</url><locations><location>Manchester, M13 9WL</location></locations></vacancyDetails></nhsJobs>`,
          { status: 200 }
        );
      }

      if (url.includes("boards-api.greenhouse.io/v1/boards/transfergo")) {
        return new Response(
          JSON.stringify({
            jobs: [
              {
                id: 554433,
                title: "Platform Engineer",
                location: { name: "Vilnius, Lithuania" },
                absolute_url: "https://job-boards.greenhouse.io/transfergo/jobs/554433",
                content: "&lt;p&gt;Relocation support and MIGRIS visa assistance.&lt;/p&gt;",
              },
            ],
          }),
          { status: 200 }
        );
      }

      if (url.includes("smartrecruiters.com/v1/companies/Accor")) {
        return new Response(
          JSON.stringify({
            content: [
              {
                id: "900112233",
                name: "Responsable Réception Hôtel 4* (H/F)",
                location: { city: "Paris", region: "Île-de-France", country: "fr" },
                industry: { label: "Hospitality" },
                typeOfEmployment: { label: "Full-time" },
              },
            ],
          }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({ jobs: [], content: [] }), { status: 200 });
    });

    const dueRun = await runScheduledSync({ triggerType: "cron", force: false });
    expect(dueRun.executed).toBe(true);
    expect(dueRun.log?.itemsAdded).toBe(5);
    expect(dueRun.log?.details.deactivatedStaleJobs).toBe(1);
    expect(dueRun.log?.details.countries).toMatchObject({
      allemagne: 1,
      canada: 1,
      "royaume-uni": 1,
      lituanie: 1,
      france: 1,
    });

    const activeJobs = await listJobs();
    expect(activeJobs.some((j) => j.id === "ext-an-werkstudent-test")).toBe(false);
    expect(activeJobs.some((j) => j.countrySlug === "canada" && j.sourceName === "Jobicy")).toBe(
      true
    );
    expect(activeJobs.some((j) => j.countrySlug === "lituanie" && j.company === "TransferGo")).toBe(
      true
    );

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

  it("accepte tous les pays du monde via /api/v1/preferences/country et rejette les slugs inconnus", async () => {
    for (const slug of ["maroc", "belgique", "japon", "usa", "bresil"]) {
      const res = await countryPrefPost(
        new Request("http://localhost/api/v1/preferences/country", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ countrySlug: slug }),
        })
      );
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.visitorCountry).toBe(slug);
    }

    const unknownRes = await countryPrefPost(
      new Request("http://localhost/api/v1/preferences/country", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countrySlug: "pays-inexistant" }),
      })
    );
    expect(unknownRes.status).toBe(404);
  });

  it("détecte le pays via GET /api/v1/preferences/country (Vercel et Cloudflare) et accepte source='auto' en POST", async () => {
    const vercelRes = await countryPrefGet(
      new Request("http://localhost/api/v1/preferences/country", {
        headers: { "x-vercel-ip-country": "CM" },
      })
    );
    expect(vercelRes.status).toBe(200);
    expect(vercelRes.headers.get("cache-control")).toBe("no-store");
    const vercelJson = await vercelRes.json();
    expect(vercelJson.data.visitorCountry).toBe("cameroun");
    expect(vercelJson.data.source).toBe("vercel-header");

    const cfRes = await countryPrefGet(
      new Request("http://localhost/api/v1/preferences/country", {
        headers: { "cf-ipcountry": "SN" },
      })
    );
    expect(cfRes.status).toBe(200);
    const cfJson = await cfRes.json();
    expect(cfJson.data.visitorCountry).toBe("senegal");
    expect(cfJson.data.source).toBe("geo-header");

    const autoPostRes = await countryPrefPost(
      new Request("http://localhost/api/v1/preferences/country", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countrySlug: "cameroun", source: "auto" }),
      })
    );
    expect(autoPostRes.status).toBe(200);
    const autoJson = await autoPostRes.json();
    expect(autoJson.data.visitorCountry).toBe("cameroun");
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
        saveAndUnlockExport: false,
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
        saveAndUnlockExport: false,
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
        saveAndUnlockExport: false,
      }),
    });

    const caRes = await cvGeneratePost(caReq);
    expect(caRes.status).toBe(200);
    const caJson = await caRes.json();
    expect(caJson.data.analysis.appliedTemplateId).toBe("canadien-ats");
  });

  it("bloque l'export final CV (402) et l'auto-suivi sans paiement, puis débloque avec crédit", async () => {
    const blockedCvRes = await cvGeneratePost(
      new Request("http://localhost/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          standardCountry: "canada",
          mode: "free",
          fullName: "Marc Obiang",
          email: "marc.obiang@exemple.com",
          phone: "+241 06 12 34 56",
          location: "Libreville, Gabon",
          headline: "Coordinateur Logistique",
          summary: "Professionnel avec 4 ans d'expérience dans la gestion de flux.",
          experiences: [],
          education: [],
          skills: ["Logistique"],
          languages: [{ name: "Français", level: "Courant" }],
          saveAndUnlockExport: true,
        }),
      })
    );
    expect(blockedCvRes.status).toBe(402);
    const blockedCvJson = await blockedCvRes.json();
    expect(blockedCvJson.error?.code).toBe("PAYMENT_REQUIRED");

    const blockedProcRes = await procProgressPost(
      new Request("http://localhost/api/v1/procedures/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programSlug: "canada-entree-express",
          completedSteps: [1, 2],
        }),
      })
    );
    expect(blockedProcRes.status).toBe(402);

    const blockedOppRes = await oppProgressPost(
      new Request("http://localhost/api/v1/opportunities/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opportunitySlug: "visa-visiteur-dubai-emirats-30-60-jours",
          completedSteps: [1, 2],
        }),
      })
    );
    expect(blockedOppRes.status).toBe(402);

    vi.spyOn(entitlementsModule, "consumeCvExportEntitlement").mockResolvedValueOnce({
      allowed: true,
      remainingCredits: 9,
      userId: "user-demo-1",
    });

    const paidCvRes = await cvGeneratePost(
      new Request("http://localhost/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          standardCountry: "canada",
          mode: "free",
          fullName: "Marc Obiang",
          email: "marc.obiang@exemple.com",
          phone: "+241 06 12 34 56",
          location: "Libreville, Gabon",
          headline: "Coordinateur Logistique",
          summary: "Professionnel avec 4 ans d'expérience dans la gestion de flux.",
          experiences: [],
          education: [],
          skills: ["Logistique"],
          languages: [{ name: "Français", level: "Courant" }],
          saveAndUnlockExport: true,
        }),
      })
    );
    expect(paidCvRes.status).toBe(200);
    const paidCvJson = await paidCvRes.json();
    expect(paidCvJson.data.profile.isPaidExport).toBe(true);
    expect(paidCvJson.data.remainingCredits).toBe(9);
  });
});
