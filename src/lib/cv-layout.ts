import type {
  CvEducationItem,
  CvExperienceItem,
  CvLanguageItem,
  CvPageCountTarget,
  CvTemplateId,
} from "@/types/domain";

export type CvPaperFormat = "Lettre US" | "US Letter" | "A4";
export type CvSkillsPresentation = "inline" | "pills" | "grid";

export interface PaperMetrics {
  formatKey: "a4" | "letter";
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
  printMinHeight1PageMm: number;
  printMaxHeight1PageMm: number;
  printMinHeight2PagesMm: number;
}

export interface CvContentMeasureInput {
  templateId: CvTemplateId;
  pageSize: CvPaperFormat;
  targetPages: CvPageCountTarget;
  headline: string;
  summary: string;
  skills: string[];
  certifications: string[];
  experiences: CvExperienceItem[];
  education: CvEducationItem[];
  languages: CvLanguageItem[];
  metaBadgesCount: number;
  hasPhoto: boolean;
  showReferencesFooter: boolean;
}

export interface CvLayoutPlan {
  targetPages: CvPageCountTarget;
  expansionFactor: number;
  bodyFontSizePx: number;
  smallFontSizePx: number;
  sectionTitleSizePx: number;
  nameSizePx: number;
  headlineSizePx: number;
  lineHeight: number;
  padXPx: number;
  padYPx: number;
  headerPadYPx: number;
  sectionGapPx: number;
  expGapPx: number;
  bulletGapPx: number;
  sidebarGapPx: number;
  sectionInnerPadYPx: number;
  extraPadYPx: number;
  extraSectionGapPx: number;
  extraExpGapPx: number;
  extraSectionInnerPadYPx: number;
  chipPyPx: number;
  chipPxPx: number;
  photoSizePx: number;
  stackBottomGrid: boolean;
  skillsPresentation: CvSkillsPresentation;
  estimatedContentHeightPx: number;
  estimatedOccupancyPct: number;
}

export interface CvPaginationStats {
  targetPages: CvPageCountTarget;
  page1OccupancyPct: number;
  page2OccupancyPct: number | null;
  overallOccupancyPct: number;
  meetsMinimumOccupancy: boolean;
  exceedsTargetPages: boolean;
}

const PAPER_A4: PaperMetrics = {
  formatKey: "a4",
  widthMm: 210,
  heightMm: 297,
  widthPx: 794,
  heightPx: 1123,
  printMinHeight1PageMm: 295,
  printMaxHeight1PageMm: 296.5,
  printMinHeight2PagesMm: 590,
};

const PAPER_LETTER: PaperMetrics = {
  formatKey: "letter",
  widthMm: 215.9,
  heightMm: 279.4,
  widthPx: 816,
  heightPx: 1056,
  printMinHeight1PageMm: 277,
  printMaxHeight1PageMm: 278.5,
  printMinHeight2PagesMm: 554,
};

export function getPaperMetrics(pageSize: CvPaperFormat): PaperMetrics {
  return pageSize === "A4" ? PAPER_A4 : PAPER_LETTER;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function isSidebarTemplate(templateId: CvTemplateId): boolean {
  return templateId === "moderne-colonne" || templateId === "creatif-impact";
}

function isTabularTimelineTemplate(templateId: CvTemplateId): boolean {
  return templateId === "allemagne-lebenslauf" || templateId === "europass-ue";
}

function templateSupportsPills(templateId: CvTemplateId): boolean {
  return (
    templateId === "executif-prestige" ||
    templateId === "epure-suisse" ||
    templateId === "creatif-impact"
  );
}

/**
 * Construit les jetons CSS typographiques et spatiaux à partir d'un facteur d'expansion [-1, 1]
 * et d'éventuels ajustements fins en pixels issus de l'estimation ou de la calibration DOM.
 */
export function buildCvLayoutPlan(params: {
  templateId: CvTemplateId;
  targetPages: CvPageCountTarget;
  expansionFactor: number;
  extraPadYPx?: number;
  extraSectionGapPx?: number;
  extraExpGapPx?: number;
  extraSectionInnerPadYPx?: number;
  estimatedContentHeightPx?: number;
  estimatedOccupancyPct?: number;
}): CvLayoutPlan {
  const e = clamp(params.expansionFactor, -1, 1);
  const extraPadY = Math.max(0, Math.round(params.extraPadYPx ?? 0));
  const extraSectionGap = Math.max(0, Math.round(params.extraSectionGapPx ?? 0));
  const extraExpGap = Math.max(0, Math.round(params.extraExpGapPx ?? 0));
  const extraInnerPad = Math.max(0, Math.round(params.extraSectionInnerPadYPx ?? 0));

  // Interpolation par morceaux : [-1..0] pour la compression dense, [0..1] pour l'aération élégante
  const tNeg = e < 0 ? 1 + e : 1; // 0 à e=-1, 1 à e=0
  const tPos = e > 0 ? e : 0; // 0 à e=0, 1 à e=1

  const bodyFontSizePx = round1(
    e < 0 ? lerp(9.4, 11.5, tNeg) : lerp(11.5, 13.7, tPos)
  );
  const smallFontSizePx = round1(
    e < 0 ? lerp(8.7, 10.5, tNeg) : lerp(10.5, 12.1, tPos)
  );
  const sectionTitleSizePx = round1(
    e < 0 ? lerp(10.2, 12.0, tNeg) : lerp(12.0, 13.8, tPos)
  );
  const nameSizePx = round1(
    e < 0 ? lerp(19.5, 24.0, tNeg) : lerp(24.0, 29.0, tPos)
  );
  const headlineSizePx = round1(
    e < 0 ? lerp(11.8, 14.0, tNeg) : lerp(14.0, 16.4, tPos)
  );
  const lineHeight =
    Math.round((e < 0 ? lerp(1.26, 1.46, tNeg) : lerp(1.46, 1.75, tPos)) * 100) / 100;

  const padXPx = Math.round(e < 0 ? lerp(22, 32, tNeg) : lerp(32, 42, tPos));
  const basePadY = Math.round(e < 0 ? lerp(16, 26, tNeg) : lerp(26, 44, tPos));
  const headerPadYPx = Math.round(e < 0 ? lerp(14, 22, tNeg) : lerp(22, 36, tPos));
  const baseSectionGap = Math.round(e < 0 ? lerp(8, 16, tNeg) : lerp(16, 32, tPos));
  const baseExpGap = Math.round(e < 0 ? lerp(7, 12, tNeg) : lerp(12, 24, tPos));
  const bulletGapPx = Math.round(e < 0 ? lerp(2, 4, tNeg) : lerp(4, 9, tPos));
  const baseSidebarGap = Math.round(e < 0 ? lerp(10, 16, tNeg) : lerp(16, 28, tPos));
  const chipPyPx = Math.round(e < 0 ? lerp(2, 3, tNeg) : lerp(3, 6, tPos));
  const chipPxPx = Math.round(e < 0 ? lerp(7, 10, tNeg) : lerp(10, 13, tPos));
  const photoSizePx = Math.round(e < 0 ? lerp(66, 80, tNeg) : lerp(80, 96, tPos));

  // Adaptations structurelles respectueuses du modèle
  const stackBottomGrid =
    !isSidebarTemplate(params.templateId) &&
    (params.targetPages === 2 ? e >= 0.05 : e >= 0.4);

  let skillsPresentation: CvSkillsPresentation = "inline";
  if (templateSupportsPills(params.templateId)) {
    skillsPresentation = "pills";
  } else if (!isSidebarTemplate(params.templateId)) {
    if (params.targetPages === 2 ? e >= 0.0 : e >= 0.35) {
      skillsPresentation = "grid";
    }
  }

  return {
    targetPages: params.targetPages,
    expansionFactor: Math.round(e * 100) / 100,
    bodyFontSizePx,
    smallFontSizePx,
    sectionTitleSizePx,
    nameSizePx,
    headlineSizePx,
    lineHeight,
    padXPx,
    padYPx: basePadY + extraPadY,
    headerPadYPx,
    sectionGapPx: baseSectionGap + extraSectionGap,
    expGapPx: baseExpGap + extraExpGap,
    bulletGapPx,
    sidebarGapPx: baseSidebarGap + Math.round(extraSectionGap * 0.65),
    sectionInnerPadYPx: extraInnerPad,
    extraPadYPx: extraPadY,
    extraSectionGapPx: extraSectionGap,
    extraExpGapPx: extraExpGap,
    extraSectionInnerPadYPx: extraInnerPad,
    chipPyPx,
    chipPxPx,
    photoSizePx,
    stackBottomGrid,
    skillsPresentation,
    estimatedContentHeightPx: params.estimatedContentHeightPx ?? 0,
    estimatedOccupancyPct: params.estimatedOccupancyPct ?? 94,
  };
}

function distributeVerticalDeficit(params: {
  deficitPx: number;
  targetPages: CvPageCountTarget;
  sectionCount: number;
  expCount: number;
  baseExtraPadY?: number;
  baseExtraSectionGap?: number;
  baseExtraExpGap?: number;
  baseExtraInnerPad?: number;
}): {
  extraPadYPx: number;
  extraSectionGapPx: number;
  extraExpGapPx: number;
  extraSectionInnerPadYPx: number;
} {
  const { deficitPx, targetPages, sectionCount, expCount } = params;
  const slots = Math.max(3, sectionCount);
  const expSlots = Math.max(1, expCount - 1);

  const maxPadY = targetPages === 2 ? 48 : 28;
  const maxSectionExtra = targetPages === 2 ? 340 : 150;
  const maxExpExtra = targetPages === 2 ? 130 : 52;
  const maxInnerExtra = targetPages === 2 ? 72 : 28;

  const extraPadYPx = clamp(
    (params.baseExtraPadY ?? 0) + Math.ceil((deficitPx * 0.1) / 2),
    0,
    maxPadY
  );
  const extraSectionGapPx = clamp(
    (params.baseExtraSectionGap ?? 0) + Math.ceil((deficitPx * 0.52) / slots),
    0,
    maxSectionExtra
  );
  const extraExpGapPx = clamp(
    (params.baseExtraExpGap ?? 0) + Math.ceil((deficitPx * 0.16) / expSlots),
    0,
    maxExpExtra
  );
  const extraSectionInnerPadYPx = clamp(
    (params.baseExtraInnerPad ?? 0) + Math.ceil((deficitPx * 0.22) / (slots * 2)),
    0,
    maxInnerExtra
  );

  return {
    extraPadYPx,
    extraSectionGapPx,
    extraExpGapPx,
    extraSectionInnerPadYPx,
  };
}

/**
 * Estime la hauteur rendue du contenu principal (en px A4/Letter) pour un plan donné.
 * Sert à initialiser instantanément le rendu sans flash visuel et à fonctionner de manière déterministe en SSR/tests.
 */
export function estimateRenderedContentHeightPx(
  input: CvContentMeasureInput,
  plan: CvLayoutPlan
): number {
  const sidebar = isSidebarTemplate(input.templateId);
  const tabular = isTabularTimelineTemplate(input.templateId);
  const paper = getPaperMetrics(input.pageSize);

  const usableWidthPx = sidebar
    ? paper.widthPx * (8 / 12) - plan.padXPx * 2
    : paper.widthPx - plan.padXPx * 2;
  const textColumnWidthPx = tabular ? usableWidthPx * 0.72 : usableWidthPx;

  const avgCharWidthPx = plan.bodyFontSizePx * 0.51;
  const charsPerLine = Math.max(28, Math.floor(textColumnWidthPx / avgCharWidthPx));
  const linePx = plan.bodyFontSizePx * plan.lineHeight;

  let height = plan.padYPx * 2;

  // En-tête (dans 8 modèles sur 10, le header participe au flex gap des sections)
  const hasTopBanner =
    input.templateId === "executif-prestige" || input.templateId === "europass-ue";
  const headerLines =
    1 +
    Math.max(1, Math.ceil((input.headline.trim().length || 20) / (charsPerLine * 0.75))) +
    (sidebar ? 0 : 1);
  const headerBase =
    plan.headerPadYPx * (hasTopBanner ? 2 : 1.15) +
    plan.nameSizePx * 1.25 +
    plan.headlineSizePx * 1.35 * Math.max(1, headerLines - 1) +
    (sidebar ? 0 : 22);
  height += Math.max(headerBase, input.hasPhoto && !sidebar ? plan.photoSizePx + 24 : 0);

  let sectionCount = hasTopBanner ? 0 : 1;

  // Badges visa/programme (hors sidebar)
  if (
    !sidebar &&
    input.metaBadgesCount > 0 &&
    input.templateId !== "usa-ats" &&
    input.templateId !== "epure-suisse"
  ) {
    sectionCount += 1;
    height += 34 + Math.ceil(input.metaBadgesCount / 3) * 20 + plan.sectionInnerPadYPx * 2;
  }

  // Résumé professionnel
  const summaryLines = Math.max(1, Math.ceil((input.summary.trim().length || 60) / charsPerLine));
  sectionCount += 1;
  height += plan.sectionTitleSizePx * 1.7 + summaryLines * linePx + plan.sectionInnerPadYPx * 2;

  // Compétences (si dans la colonne principale)
  if (!sidebar && input.skills.length > 0) {
    sectionCount += 1;
    let skillsHeight = plan.sectionTitleSizePx * 1.7 + plan.sectionInnerPadYPx * 2;
    if (plan.skillsPresentation === "grid") {
      const rows = Math.ceil(input.skills.length / 2);
      skillsHeight += rows * (linePx + 5);
    } else if (plan.skillsPresentation === "pills") {
      const pillsPerRow = Math.max(3, Math.floor(usableWidthPx / 135));
      const rows = Math.ceil(input.skills.length / pillsPerRow);
      skillsHeight += rows * (plan.smallFontSizePx + plan.chipPyPx * 2 + 10);
    } else {
      const totalChars = input.skills.join(" | ").length;
      const lines = Math.max(1, Math.ceil(totalChars / charsPerLine));
      skillsHeight += lines * linePx;
    }
    height += skillsHeight;
  }

  // Expériences professionnelles
  if (input.experiences.length > 0) {
    sectionCount += 1;
    height += plan.sectionTitleSizePx * 1.8 + plan.sectionInnerPadYPx * 2;
    input.experiences.forEach((exp, idx) => {
      const bullets = exp.achievements.filter((a) => a.trim().length > 0);
      const headerHeight = linePx * 1.45;
      const bulletsHeight = bullets.reduce((sum, b) => {
        const bLines = Math.max(1, Math.ceil(b.length / (charsPerLine - 4)));
        return sum + bLines * linePx + plan.bulletGapPx;
      }, 0);
      height += headerHeight + bulletsHeight + (idx > 0 ? plan.expGapPx : 0);
    });
  }

  // Formation + Langues + Certifications
  const eduHeight =
    input.education.length > 0
      ? plan.sectionTitleSizePx * 1.7 +
        input.education.reduce((sum, edu) => {
          const txt = `${edu.degree} - ${edu.school} (${edu.year})`;
          return sum + Math.max(1, Math.ceil(txt.length / (charsPerLine * 0.75))) * linePx + 4;
        }, 0)
      : 0;

  const langHeight =
    input.languages.length > 0
      ? input.templateId === "europass-ue"
        ? plan.sectionTitleSizePx * 1.7 + 30 + input.languages.length * (linePx + 12)
        : plan.sectionTitleSizePx * 1.7 + input.languages.length * (linePx + 4)
      : 0;

  if (sidebar) {
    if (eduHeight > 0) {
      sectionCount += 1;
      height += eduHeight + plan.sectionInnerPadYPx * 2;
    }
  } else if (input.templateId === "europass-ue" || input.templateId === "allemagne-lebenslauf") {
    if (eduHeight > 0) {
      sectionCount += 1;
      height += eduHeight + plan.sectionInnerPadYPx * 2;
    }
    if (langHeight > 0 || input.certifications.length > 0) {
      sectionCount += 1;
      height +=
        Math.max(langHeight, 44) +
        (input.certifications.length > 0 ? linePx * 1.5 : 0) +
        plan.sectionInnerPadYPx * 2;
    }
  } else if (plan.stackBottomGrid) {
    if (eduHeight > 0) {
      sectionCount += 1;
      height += eduHeight + plan.sectionInnerPadYPx * 2;
    }
    if (langHeight > 0 || input.certifications.length > 0) {
      sectionCount += 1;
      height +=
        langHeight +
        (input.certifications.length > 0 ? linePx * 1.6 : 0) +
        plan.sectionInnerPadYPx * 2;
    }
  } else if (eduHeight > 0 || langHeight > 0 || input.certifications.length > 0) {
    sectionCount += 1;
    height +=
      Math.max(
        eduHeight,
        langHeight + (input.certifications.length > 0 ? linePx * 1.6 : 0)
      ) +
      plan.sectionInnerPadYPx * 2;
  }

  // Pied de page références / signature Allemagne
  if (input.showReferencesFooter || input.templateId === "allemagne-lebenslauf") {
    sectionCount += 1;
    height += 28;
  }

  height += Math.max(0, sectionCount - 1) * plan.sectionGapPx;

  // En mode 2 pages, la tolérance de saut .cv-avoid-break près de pageHeight ajoute un léger décalage naturel
  if (input.targetPages === 2 && height > paper.heightPx * 0.92) {
    height += 48;
  }

  return Math.round(height);
}

/**
 * Calcule un plan de mise en page initial déterministe qui vise ~94% de remplissage
 * sur 1 page ou sur chacune des 2 pages (selon `targetPages`).
 */
export function computeInitialCvLayoutPlan(input: CvContentMeasureInput): CvLayoutPlan {
  const paper = getPaperMetrics(input.pageSize);
  const targetTotalHeightPx =
    input.targetPages === 2 ? paper.heightPx * 1.94 : paper.heightPx * 0.94;

  // Recherche binaire rapide sur e ∈ [-1, 1]
  let low = -1;
  let high = 1;
  let bestE = 0;
  let bestHeight = 0;
  let bestDiff = Number.POSITIVE_INFINITY;

  for (let i = 0; i < 8; i += 1) {
    const mid = (low + high) / 2;
    const candidate = buildCvLayoutPlan({
      templateId: input.templateId,
      targetPages: input.targetPages,
      expansionFactor: mid,
    });
    const estH = estimateRenderedContentHeightPx(input, candidate);
    const diff = Math.abs(estH - targetTotalHeightPx);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestE = mid;
      bestHeight = estH;
    }
    if (estH < targetTotalHeightPx) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const minRequiredTotalPx =
    input.targetPages === 2 ? paper.heightPx * 1.915 : paper.heightPx * 0.915;
  const maxAllowedTotalPx =
    input.targetPages === 2 ? paper.heightPx * 1.985 : paper.heightPx * 0.985;

  let extraPadYPx = 0;
  let extraSectionGapPx = 0;
  let extraExpGapPx = 0;
  let extraSectionInnerPadYPx = 0;

  if (bestHeight < minRequiredTotalPx) {
    const maxPadY = input.targetPages === 2 ? 48 : 28;
    const maxSectionExtra = input.targetPages === 2 ? 340 : 150;
    const maxExpExtra = input.targetPages === 2 ? 130 : 52;
    const maxInnerExtra = input.targetPages === 2 ? 72 : 28;

    let aLow = 0;
    let aHigh = 1;
    let bestAlpha = 0;
    let bestAlphaDiff = Number.POSITIVE_INFINITY;

    for (let step = 0; step < 12; step += 1) {
      const alpha = (aLow + aHigh) / 2;
      const probe = buildCvLayoutPlan({
        templateId: input.templateId,
        targetPages: input.targetPages,
        expansionFactor: bestE,
        extraPadYPx: maxPadY * alpha,
        extraSectionGapPx: maxSectionExtra * alpha,
        extraExpGapPx: maxExpExtra * alpha,
        extraSectionInnerPadYPx: maxInnerExtra * alpha,
      });
      const h = estimateRenderedContentHeightPx(input, probe);
      const diff = Math.abs(h - targetTotalHeightPx);
      if (h <= maxAllowedTotalPx && diff < bestAlphaDiff) {
        bestAlphaDiff = diff;
        bestAlpha = alpha;
      }
      if (h < targetTotalHeightPx) {
        aLow = alpha;
      } else {
        aHigh = alpha;
      }
    }

    extraPadYPx = Math.round(maxPadY * bestAlpha);
    extraSectionGapPx = Math.round(maxSectionExtra * bestAlpha);
    extraExpGapPx = Math.round(maxExpExtra * bestAlpha);
    extraSectionInnerPadYPx = Math.round(maxInnerExtra * bestAlpha);
  }

  const finalPlan = buildCvLayoutPlan({
    templateId: input.templateId,
    targetPages: input.targetPages,
    expansionFactor: bestE,
    extraPadYPx,
    extraSectionGapPx,
    extraExpGapPx,
    extraSectionInnerPadYPx,
  });

  const finalHeight = estimateRenderedContentHeightPx(input, finalPlan);
  const stats = computePaginationStats({
    contentHeightPx: finalHeight,
    pageHeightPx: paper.heightPx,
    targetPages: input.targetPages,
  });

  return {
    ...finalPlan,
    estimatedContentHeightPx: finalHeight,
    estimatedOccupancyPct:
      input.targetPages === 2 && stats.page2OccupancyPct !== null
        ? stats.page2OccupancyPct
        : stats.page1OccupancyPct,
  };
}

/**
 * Calcule les statistiques exactes d'occupation de page (Page 1, Page 2, Global).
 */
export function computePaginationStats(params: {
  contentHeightPx: number;
  pageHeightPx: number;
  targetPages: CvPageCountTarget;
}): CvPaginationStats {
  const { contentHeightPx, pageHeightPx, targetPages } = params;
  if (pageHeightPx <= 0) {
    return {
      targetPages,
      page1OccupancyPct: 0,
      page2OccupancyPct: targetPages === 2 ? 0 : null,
      overallOccupancyPct: 0,
      meetsMinimumOccupancy: false,
      exceedsTargetPages: false,
    };
  }

  if (targetPages === 1) {
    const pct = Math.round((contentHeightPx / pageHeightPx) * 100);
    return {
      targetPages: 1,
      page1OccupancyPct: Math.min(100, pct),
      page2OccupancyPct: null,
      overallOccupancyPct: pct,
      meetsMinimumOccupancy: pct >= 90,
      exceedsTargetPages: contentHeightPx > pageHeightPx * 1.005,
    };
  }

  // En mode 2 pages : Page 1 doit être remplie et Page 2 >= 90%
  const page1Pct = Math.min(100, Math.round((contentHeightPx / pageHeightPx) * 100));
  const page2Raw = ((contentHeightPx - pageHeightPx) / pageHeightPx) * 100;
  const page2Pct = Math.max(0, Math.round(page2Raw));
  const overallPct = Math.round((contentHeightPx / (pageHeightPx * 2)) * 100);

  return {
    targetPages: 2,
    page1OccupancyPct: page1Pct,
    page2OccupancyPct: Math.min(100, page2Pct),
    overallOccupancyPct: overallPct,
    meetsMinimumOccupancy: page1Pct >= 90 && page2Pct >= 90,
    exceedsTargetPages: contentHeightPx > pageHeightPx * 2.005,
  };
}

/**
 * Calibre le plan à partir d'une mesure DOM réelle (boucle fermée navigateur)
 * pour converger vers 92%-97% d'occupation sans jamais dépasser la limite de pages.
 */
export function calibrateCvLayoutFromDomMeasurement(params: {
  templateId: CvTemplateId;
  currentPlan: CvLayoutPlan;
  measuredContentHeightPx: number;
  pageHeightPx: number;
  sectionCount: number;
  expGapCount: number;
}): { nextPlan: CvLayoutPlan; converged: boolean } {
  const {
    templateId,
    currentPlan,
    measuredContentHeightPx,
    pageHeightPx,
    sectionCount,
    expGapCount,
  } = params;
  if (measuredContentHeightPx <= 0 || pageHeightPx <= 0) {
    return { nextPlan: currentPlan, converged: true };
  }

  const targetMinPx =
    currentPlan.targetPages === 2 ? pageHeightPx * 1.905 : pageHeightPx * 0.905;
  const targetIdealPx =
    currentPlan.targetPages === 2 ? pageHeightPx * 1.94 : pageHeightPx * 0.94;
  const targetMaxPx =
    currentPlan.targetPages === 2 ? pageHeightPx * 1.985 : pageHeightPx * 0.985;

  if (measuredContentHeightPx >= targetMinPx && measuredContentHeightPx <= targetMaxPx) {
    return { nextPlan: currentPlan, converged: true };
  }

  const deltaPx = targetIdealPx - measuredContentHeightPx;
  const ratioDelta = deltaPx / pageHeightPx;

  // Si on dépasse la page cible (deltaPx < 0), retirer d'abord les extras, puis compacter e
  if (deltaPx < 0) {
    if (
      currentPlan.extraPadYPx > 0 ||
      currentPlan.extraSectionGapPx > 0 ||
      currentPlan.extraExpGapPx > 0 ||
      currentPlan.extraSectionInnerPadYPx > 0
    ) {
      const shrinkFactor = Math.min(1, Math.abs(deltaPx) / Math.max(80, Math.abs(deltaPx) + 40));
      const keep = 1 - shrinkFactor;
      const nextPlan = buildCvLayoutPlan({
        templateId,
        targetPages: currentPlan.targetPages,
        expansionFactor: currentPlan.expansionFactor,
        extraPadYPx: currentPlan.extraPadYPx * keep,
        extraSectionGapPx: currentPlan.extraSectionGapPx * keep,
        extraExpGapPx: currentPlan.extraExpGapPx * keep,
        extraSectionInnerPadYPx: currentPlan.extraSectionInnerPadYPx * keep,
      });
      return { nextPlan, converged: false };
    }

    const stepE = clamp(ratioDelta * 1.35, -0.45, -0.04);
    const nextE = clamp(currentPlan.expansionFactor + stepE, -1, 1);
    if (Math.abs(nextE - currentPlan.expansionFactor) < 0.01) {
      return { nextPlan: currentPlan, converged: true };
    }
    return {
      nextPlan: buildCvLayoutPlan({
        templateId,
        targetPages: currentPlan.targetPages,
        expansionFactor: nextE,
      }),
      converged: false,
    };
  }

  // Si on est en dessous de 90% (deltaPx > 0) : monter d'abord expansionFactor jusqu'à 1.0
  if (currentPlan.expansionFactor < 0.98) {
    const stepE = clamp(ratioDelta * 1.45, 0.04, 0.55);
    const nextE = clamp(currentPlan.expansionFactor + stepE, -1, 1);
    return {
      nextPlan: buildCvLayoutPlan({
        templateId,
        targetPages: currentPlan.targetPages,
        expansionFactor: nextE,
      }),
      converged: false,
    };
  }

  // e est déjà au maximum (1.0) : distribuer proprement le déficit restant dans les rythmes verticaux
  const dist = distributeVerticalDeficit({
    deficitPx: deltaPx,
    targetPages: currentPlan.targetPages,
    sectionCount,
    expCount: expGapCount + 1,
    baseExtraPadY: currentPlan.extraPadYPx,
    baseExtraSectionGap: currentPlan.extraSectionGapPx,
    baseExtraExpGap: currentPlan.extraExpGapPx,
    baseExtraInnerPad: currentPlan.extraSectionInnerPadYPx,
  });

  const nextPlan = buildCvLayoutPlan({
    templateId,
    targetPages: currentPlan.targetPages,
    expansionFactor: 1,
    ...dist,
  });

  const unchanged =
    nextPlan.extraPadYPx === currentPlan.extraPadYPx &&
    nextPlan.extraSectionGapPx === currentPlan.extraSectionGapPx &&
    nextPlan.extraExpGapPx === currentPlan.extraExpGapPx &&
    nextPlan.extraSectionInnerPadYPx === currentPlan.extraSectionInnerPadYPx;

  return { nextPlan, converged: unchanged };
}
