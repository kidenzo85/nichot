// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  buildCvLayoutPlan,
  calibrateCvLayoutFromDomMeasurement,
  computeInitialCvLayoutPlan,
  computePaginationStats,
  getPaperMetrics,
  type CvContentMeasureInput,
} from "@/lib/cv-layout";
import { CV_TEMPLATES } from "@/lib/cv-standards";
import type { CvTemplateId } from "@/types/domain";

const ALL_TEMPLATE_IDS = Object.keys(CV_TEMPLATES) as CvTemplateId[];

const sparseProfileBase: Omit<CvContentMeasureInput, "templateId" | "pageSize" | "targetPages"> = {
  headline: "Assistant Administratif",
  summary:
    "Professionnel organisé avec 2 ans d'expérience en gestion administrative et accueil client.",
  skills: ["Bureautique", "Accueil client", "Classement", "Facturation"],
  certifications: [],
  experiences: [
    {
      role: "Assistant Administratif",
      company: "Cabinet Horizon",
      location: "Douala",
      period: "2024 - 2026",
      achievements: [
        "Gestion du courrier entrant et suivi des dossiers clients quotidiens.",
        "Préparation des factures et classement numérique des pièces comptables.",
      ],
    },
  ],
  education: [
    {
      degree: "BTS Gestion Administrative",
      school: "IUT de Douala",
      year: "2023",
    },
  ],
  languages: [
    { name: "Français", level: "Courant (C1)" },
    { name: "Anglais", level: "Intermédiaire (B1)" },
  ],
  metaBadgesCount: 1,
  hasPhoto: false,
  showReferencesFooter: false,
};

const denseProfileBase: Omit<CvContentMeasureInput, "templateId" | "pageSize" | "targetPages"> = {
  headline: "Directeur Financier & Audit Interne Senior | SYSCOHADA & IFRS",
  summary:
    "Cadre financier dirigeant fort de 14 ans d'expérience en pilotage financier multi-filiales, consolidation IFRS/SYSCOHADA, restructuration de trésorerie, audit interne, conformité fiscale et conduite du changement ERP.",
  skills: [
    "Consolidation IFRS",
    "Normes SYSCOHADA révisé",
    "Audit interne & Contrôle",
    "Gestion de trésorerie groupe",
    "Fiscalité & DSF",
    "SAP S/4HANA & Sage X3",
    "Contrôle budgétaire",
    "Management d'équipes (25+)",
    "Reporting Conseil d'Administration",
    "Due Diligence M&A",
    "Négociation bancaire",
    "Modélisation financière",
  ],
  certifications: ["Expert-Comptable Mémorialiste", "Certification IFRS", "PMP"],
  experiences: Array.from({ length: 5 }, (_, idx) => ({
    role: `Responsable Audit & Finance #${idx + 1}`,
    company: `Groupe Industriel Atlantique ${idx + 1}`,
    location: idx % 2 === 0 ? "Douala" : "Paris",
    period: `${2025 - idx * 3} - ${2026 - idx * 3}`,
    achievements: [
      "Pilotage de la clôture mensuelle et annuelle des comptes consolidés pour 6 entités.",
      "Réduction des délais d'encaissement clients de 28 % grâce à l'automatisation des relances.",
      "Négociation de lignes de crédit de 4,5 M€ et sécurisation des flux de trésorerie.",
      "Supervision des audits légaux et fiscaux sans aucun redressement majeur sur la période.",
    ],
  })),
  education: [
    { degree: "Master 2 Finance d'Entreprise & Audit", school: "Université Paris-Dauphine", year: "2012" },
    { degree: "DSCG Diplôme Supérieur de Comptabilité", school: "CNAM INTEC", year: "2014" },
  ],
  languages: [
    { name: "Français", level: "Natif (C2)" },
    { name: "Anglais", level: "Courant des affaires (C1)" },
    { name: "Espagnol", level: "Opérationnel (B1)" },
  ],
  metaBadgesCount: 3,
  hasPhoto: true,
  showReferencesFooter: true,
};

describe("Moteur de mise en page adaptative A4 / Lettre US", () => {
  it("garantit au moins 90 % d'occupation A4 sur 1 page pour un profil très court sur les 10 modèles", () => {
    for (const templateId of ALL_TEMPLATE_IDS) {
      const plan = computeInitialCvLayoutPlan({
        ...sparseProfileBase,
        templateId,
        pageSize: "A4",
        targetPages: 1,
      });

      expect(plan.expansionFactor, `Modèle ${templateId} doit agrandir un profil court`).toBeGreaterThan(0.5);
      expect(plan.bodyFontSizePx).toBeGreaterThan(12);
      expect(plan.lineHeight).toBeGreaterThan(1.55);
      expect(
        plan.estimatedOccupancyPct,
        `Modèle ${templateId} doit occuper >= 90% A4`
      ).toBeGreaterThanOrEqual(90);
      expect(plan.estimatedOccupancyPct).toBeLessThanOrEqual(100);
    }
  });

  it("garantit au moins 90 % d'occupation sur Page 1 et Page 2 quand le client choisit 2 pages avec peu de contenu", () => {
    const paper = getPaperMetrics("A4");
    for (const templateId of ALL_TEMPLATE_IDS) {
      const plan1 = computeInitialCvLayoutPlan({
        ...sparseProfileBase,
        templateId,
        pageSize: "A4",
        targetPages: 1,
      });
      const plan2 = computeInitialCvLayoutPlan({
        ...sparseProfileBase,
        templateId,
        pageSize: "A4",
        targetPages: 2,
      });

      const stats = computePaginationStats({
        contentHeightPx: plan2.estimatedContentHeightPx,
        pageHeightPx: paper.heightPx,
        targetPages: 2,
      });

      expect(stats.page1OccupancyPct, `Page 1 ${templateId}`).toBeGreaterThanOrEqual(90);
      expect(stats.page2OccupancyPct, `Page 2 ${templateId}`).toBeGreaterThanOrEqual(90);
      expect(stats.meetsMinimumOccupancy, `Conformité 2 pages ${templateId}`).toBe(true);
      expect(stats.exceedsTargetPages, `Pas de 3e page ${templateId}`).toBe(false);
      expect(plan2.sectionGapPx).toBeGreaterThan(plan1.sectionGapPx);
    }
  });

  it("adapte intelligemment un CV très dense sur 1 page puis l'aère proprement sur 2 pages", () => {
    const paper = getPaperMetrics("A4");
    const plan1 = computeInitialCvLayoutPlan({
      ...denseProfileBase,
      templateId: "canadien-ats",
      pageSize: "A4",
      targetPages: 1,
    });
    const plan2 = computeInitialCvLayoutPlan({
      ...denseProfileBase,
      templateId: "canadien-ats",
      pageSize: "A4",
      targetPages: 2,
    });

    expect(plan1.expansionFactor).toBeLessThan(0);
    expect(plan1.bodyFontSizePx).toBeLessThan(11.5);
    expect(plan1.estimatedOccupancyPct).toBeGreaterThanOrEqual(90);

    const stats2 = computePaginationStats({
      contentHeightPx: plan2.estimatedContentHeightPx,
      pageHeightPx: paper.heightPx,
      targetPages: 2,
    });
    expect(plan2.bodyFontSizePx).toBeGreaterThan(plan1.bodyFontSizePx);
    expect(plan2.sectionGapPx).toBeGreaterThan(plan1.sectionGapPx);
    expect(stats2.page1OccupancyPct).toBeGreaterThanOrEqual(90);
    expect(stats2.page2OccupancyPct).toBeGreaterThanOrEqual(90);
    expect(stats2.exceedsTargetPages).toBe(false);
  });

  it("applique une restructuration intelligente (grille compétences & pile basse) pour les modèles ATS aérés", () => {
    const compactPlan = buildCvLayoutPlan({
      templateId: "canadien-ats",
      targetPages: 1,
      expansionFactor: -0.5,
    });
    const airyPlan = buildCvLayoutPlan({
      templateId: "canadien-ats",
      targetPages: 1,
      expansionFactor: 0.75,
    });

    expect(compactPlan.skillsPresentation).toBe("inline");
    expect(compactPlan.stackBottomGrid).toBe(false);
    expect(airyPlan.skillsPresentation).toBe("grid");
    expect(airyPlan.stackBottomGrid).toBe(true);
  });

  it("calibre en boucle fermée à partir de mesures DOM réelles (sous-rempli et débordant)", () => {
    const paper = getPaperMetrics("A4");
    const underfilledStart = buildCvLayoutPlan({
      templateId: "executif-prestige",
      targetPages: 1,
      expansionFactor: 0,
    });
    const expanded = calibrateCvLayoutFromDomMeasurement({
      templateId: "executif-prestige",
      currentPlan: underfilledStart,
      measuredContentHeightPx: 720,
      pageHeightPx: paper.heightPx,
      sectionCount: 5,
      expGapCount: 1,
    });
    expect(expanded.converged).toBe(false);
    expect(expanded.nextPlan.expansionFactor).toBeGreaterThan(0);
    expect(expanded.nextPlan.bodyFontSizePx).toBeGreaterThan(underfilledStart.bodyFontSizePx);

    const overflowingStart = buildCvLayoutPlan({
      templateId: "executif-prestige",
      targetPages: 1,
      expansionFactor: 0.6,
      extraSectionGapPx: 20,
    });
    const compacted = calibrateCvLayoutFromDomMeasurement({
      templateId: "executif-prestige",
      currentPlan: overflowingStart,
      measuredContentHeightPx: 1260,
      pageHeightPx: paper.heightPx,
      sectionCount: 5,
      expGapCount: 2,
    });
    expect(compacted.converged).toBe(false);
    expect(compacted.nextPlan.extraSectionGapPx).toBeLessThan(20);
  });
});
