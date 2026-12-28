// @vitest-environment node
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { generateCvPdfBuffer } from "@/lib/cv-pdf";
import type { CvProfileRecord } from "@/types/domain";

function makeSampleProfile(overrides: Partial<CvProfileRecord> = {}): CvProfileRecord {
  const now = new Date().toISOString();
  return {
    id: "cv-pdf-test-1",
    userId: null,
    orderId: "ord-pdf-1",
    title: "CV CANADA - Ingénieur Cloud",
    standardCountry: "canada",
    mode: "free",
    templateId: "canadien-ats",
    accentColor: "navy",
    cvLanguage: "fr",
    targetPages: 1,
    targetJobId: null,
    targetJobTitle: "Ingénieur DevOps / Cloud",
    targetProgramSlug: null,
    atsScore: 92,
    fullName: "Amina Diallo-Ndiaye",
    email: "amina.ndiaye@exemple.com",
    phone: "+237 677 00 11 22",
    location: "Douala, Cameroun",
    headline: "Architecte Cloud & DevOps Senior",
    summary:
      "Chef de projet DevOps avec 6 ans d'expérience \u2014 maîtrise CI/CD, Kubernetes et sécurité Cloud (œuvres majeures).",
    experiences: [
      {
        role: "Lead Cloud Engineer",
        company: "Tech Littoral",
        location: "Douala",
        period: "2022 - Présent",
        achievements: [
          "Réduction de 40 % des coûts Kubernetes et automatisation complète des pipelines.",
          "Déploiement haute disponibilité sans interruption de service (99,98 %).",
        ],
      },
    ],
    education: [
      {
        degree: "Master Ingénierie Informatique",
        school: "ENSPY Yaoundé",
        year: "2020",
      },
    ],
    skills: ["Kubernetes", "Terraform", "AWS", "Docker", "PostgreSQL"],
    certifications: ["AWS Solutions Architect", "CKA Kubernetes"],
    languages: [
      { name: "Français", level: "C2 (Natif)" },
      { name: "Anglais", level: "C1 (Courant)" },
    ],
    programMeta: {
      nocCode: "21232",
      languageTestScore: "TEF Canada NCLC 9",
    },
    showReferencesFooter: true,
    coverLetter:
      "Madame, Monsieur,\n\nJe soumets ma candidature pour le poste d'Architecte Cloud.\n\nCordialement,\nAmina Diallo-Ndiaye",
    isPaidExport: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("Moteur PDF Serveur (pdf-lib)", () => {
  it("génère un PDF binaire valide en format US Letter (Canada) et inclut la lettre de motivation", async () => {
    const bytes = await generateCvPdfBuffer(makeSampleProfile(), {
      includeCoverLetter: true,
    });
    expect(Buffer.from(bytes.slice(0, 5)).toString("ascii")).toBe("%PDF-");

    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPageCount()).toBeGreaterThanOrEqual(2);
    const firstPage = parsed.getPage(0);
    expect(firstPage.getWidth()).toBe(612);
    expect(firstPage.getHeight()).toBe(792);
  });

  it("génère un PDF A4 avec colonne latérale (moderne-colonne) et nettoie les caractères spéciaux (œ, cadratin, apostrophe courbe)", async () => {
    const bytes = await generateCvPdfBuffer(
      makeSampleProfile({
        standardCountry: "france",
        templateId: "moderne-colonne",
        accentColor: "emerald",
        summary: "Mise en œuvre d’outils critiques \u2014 coordination d’équipe & résultat garanti.",
      }),
      { includeCoverLetter: false }
    );
    expect(Buffer.from(bytes.slice(0, 5)).toString("ascii")).toBe("%PDF-");

    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPageCount()).toBe(1);
    const firstPage = parsed.getPage(0);
    expect(Math.round(firstPage.getWidth())).toBe(595);
    expect(Math.round(firstPage.getHeight())).toBe(842);
  });

  it("génère un PDF valide en anglais pour les modèles bannière (executif-prestige)", async () => {
    const bytes = await generateCvPdfBuffer(
      makeSampleProfile({
        standardCountry: "royaume-uni",
        templateId: "executif-prestige",
        accentColor: "burgundy",
        cvLanguage: "en",
      }),
      { includeCoverLetter: true }
    );
    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPageCount()).toBeGreaterThanOrEqual(2);
  });
});
