"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";
import type {
  CvAccentColorId,
  CvCountryStandard,
  CvDensityMode,
  CvEducationItem,
  CvExperienceItem,
  CvLanguageCode,
  CvLanguageItem,
  CvPageCountTarget,
  CvProgramMeta,
  CvTemplateId,
} from "@/types/domain";
import { CV_ACCENT_COLORS, type CvProgramSpec } from "@/lib/cv-standards";
import {
  calibrateCvLayoutFromDomMeasurement,
  computeInitialCvLayoutPlan,
  computePaginationStats,
  getPaperMetrics,
  type CvLayoutPlan,
  type CvPaginationStats,
  type CvSkillsPresentation,
} from "@/lib/cv-layout";

export interface CvSheetRendererProps {
  templateId: CvTemplateId;
  standardCountry: CvCountryStandard;
  pageSize: "Lettre US" | "US Letter" | "A4";
  language: CvLanguageCode;
  accentColor: CvAccentColorId;
  density?: CvDensityMode;
  targetPages?: CvPageCountTarget;
  onLayoutStatsChange?: (stats: CvPaginationStats) => void;
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skills: string[];
  certifications: string[];
  experiences: CvExperienceItem[];
  education: CvEducationItem[];
  languages: CvLanguageItem[];
  effectivePhotoAllowed: boolean;
  photoDataUrl: string | null;
  programMeta?: CvProgramMeta;
  programSpec?: CvProgramSpec;
  showReferencesFooter: boolean;
  isVisible?: boolean;
  isWatermarked?: boolean;
  onWatermarkTamper?: () => void;
}

interface SheetLabels {
  profile: string;
  skills: string;
  experiences: string;
  education: string;
  languages: string;
  certifications: string;
  eligibility: string;
  references: string;
  languageCol: string;
  levelCol: string;
  availableLabel: string;
  nationalityLabel: string;
  licenseLabel: string;
  pageBreakLabel: string;
}

function getLabels(lang: CvLanguageCode): SheetLabels {
  if (lang === "en") {
    return {
      profile: "Professional Summary",
      skills: "Core Skills",
      experiences: "Work Experience",
      education: "Education",
      languages: "Languages",
      certifications: "Certifications & Tools",
      eligibility: "Visa & Qualification Profile",
      references: "References available upon request.",
      languageCol: "Language",
      levelCol: "Proficiency / Standard",
      availableLabel: "Availability",
      nationalityLabel: "Nationality",
      licenseLabel: "Licence",
      pageBreakLabel: "Page 1 / Page 2",
    };
  }
  return {
    profile: "Profil Professionnel",
    skills: "Compétences Clés",
    experiences: "Expériences Professionnelles",
    education: "Formation",
    languages: "Langues",
    certifications: "Certifications & Outils",
    eligibility: "Éligibilité & Informations Dossier",
    references: "Références professionnelles disponibles sur demande.",
    languageCol: "Langue",
    levelCol: "Niveau",
    availableLabel: "Disponibilité",
    nationalityLabel: "Nationalité",
    licenseLabel: "Permis / Habilitation",
    pageBreakLabel: "Page 1 / Page 2",
  };
}

function buildMetaBadges(
  programMeta: CvProgramMeta | undefined,
  programSpec: CvProgramSpec | undefined,
  labels: SheetLabels
): string[] {
  const badges: string[] = [];
  if (programMeta?.workAuthStatus?.trim()) {
    badges.push(programMeta.workAuthStatus.trim());
  } else if (programSpec?.defaultWorkAuthLabel) {
    badges.push(programSpec.defaultWorkAuthLabel);
  }
  if (programMeta?.nocCode?.trim()) {
    const prefix =
      programSpec?.countryStandard === "australie" ||
      programSpec?.countryStandard === "nouvelle-zelande"
        ? "ANZSCO"
        : "CNP / FEER";
    badges.push(`${prefix}: ${programMeta.nocCode.trim()}`);
  }
  if (programMeta?.languageTestScore?.trim()) {
    badges.push(programMeta.languageTestScore.trim());
  }
  if (programMeta?.diplomaEquivalence?.trim()) {
    badges.push(programMeta.diplomaEquivalence.trim());
  }
  if (programMeta?.nationality?.trim()) {
    badges.push(`${labels.nationalityLabel}: ${programMeta.nationality.trim()}`);
  }
  if (programMeta?.availability?.trim()) {
    badges.push(`${labels.availableLabel}: ${programMeta.availability.trim()}`);
  }
  if (programMeta?.drivingLicense?.trim()) {
    badges.push(`${labels.licenseLabel}: ${programMeta.drivingLicense.trim()}`);
  }
  return badges;
}

function buildCssVarEntries(plan: CvLayoutPlan): Record<string, string> {
  return {
    "--cv-body-size": `${plan.bodyFontSizePx}px`,
    "--cv-small-size": `${plan.smallFontSizePx}px`,
    "--cv-section-title-size": `${plan.sectionTitleSizePx}px`,
    "--cv-name-size": `${plan.nameSizePx}px`,
    "--cv-headline-size": `${plan.headlineSizePx}px`,
    "--cv-body-lh": `${plan.lineHeight}`,
    "--cv-pad-x": `${plan.padXPx}px`,
    "--cv-pad-y": `${plan.padYPx}px`,
    "--cv-pad-x-side": `${Math.max(18, Math.round(plan.padXPx * 0.7))}px`,
    "--cv-header-pad-y": `${plan.headerPadYPx}px`,
    "--cv-section-gap": `${plan.sectionGapPx}px`,
    "--cv-exp-gap": `${plan.expGapPx}px`,
    "--cv-bullet-gap": `${plan.bulletGapPx}px`,
    "--cv-sidebar-gap": `${plan.sidebarGapPx}px`,
    "--cv-section-inner-py": `${plan.sectionInnerPadYPx}px`,
    "--cv-chip-py": `${plan.chipPyPx}px`,
    "--cv-chip-px": `${plan.chipPxPx}px`,
    "--cv-photo-size": `${plan.photoSizePx}px`,
  };
}

function applyPlanVarsToElement(el: HTMLElement, plan: CvLayoutPlan): void {
  const entries = buildCssVarEntries(plan);
  for (const [key, val] of Object.entries(entries)) {
    el.style.setProperty(key, val);
  }
}

const bodyTextStyle: CSSProperties = {
  fontSize: "var(--cv-body-size)",
  lineHeight: "var(--cv-body-lh)",
};

const smallTextStyle: CSSProperties = {
  fontSize: "var(--cv-small-size)",
  lineHeight: "var(--cv-body-lh)",
};

const sectionTitleStyle: CSSProperties = {
  fontSize: "var(--cv-section-title-size)",
};

const sectionInnerPadStyle: CSSProperties = {
  paddingTop: "var(--cv-section-inner-py)",
  paddingBottom: "var(--cv-section-inner-py)",
};

function SkillsListBlock({
  skills,
  presentation,
  inlineSeparator = " · ",
  textColorClass = "text-slate-700",
  dotColor,
  pillStyle,
  pillClassName,
}: {
  skills: string[];
  presentation: CvSkillsPresentation;
  inlineSeparator?: string;
  textColorClass?: string;
  dotColor?: string;
  pillStyle?: CSSProperties;
  pillClassName?: string;
}) {
  if (skills.length === 0) return null;

  if (presentation === "pills") {
    return (
      <div className="mt-2 flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <span
            key={skill}
            className={pillClassName || "rounded-md border font-semibold"}
            style={{
              padding: "var(--cv-chip-py) var(--cv-chip-px)",
              fontSize: "var(--cv-small-size)",
              ...pillStyle,
            }}
          >
            {skill}
          </span>
        ))}
      </div>
    );
  }

  if (presentation === "grid") {
    return (
      <ul
        className={`mt-2 grid grid-cols-2 gap-x-5 gap-y-1.5 font-medium ${textColorClass}`}
        style={bodyTextStyle}
      >
        {skills.map((skill) => (
          <li key={skill} className="flex items-start gap-2">
            <span
              className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: dotColor || "#0F2A4A" }}
            />
            <span>{skill}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <p className={`mt-2 font-medium ${textColorClass}`} style={bodyTextStyle}>
      {skills.join(inlineSeparator)}
    </p>
  );
}

function ExperienceListBlock({
  experiences,
  variant,
  primaryColor,
  accentLabelColor,
  showWeeklyHours = false,
  fallbackWeeklyHours,
  tabularPeriodColorClass = "text-slate-500",
  bodyColorClass = "text-slate-700",
  headingColorClass = "text-slate-900",
}: {
  experiences: CvExperienceItem[];
  variant: "standard" | "ats" | "tabular" | "timeline";
  primaryColor: string;
  accentLabelColor?: string;
  showWeeklyHours?: boolean;
  fallbackWeeklyHours?: string;
  tabularPeriodColorClass?: string;
  bodyColorClass?: string;
  headingColorClass?: string;
}) {
  return (
    <div
      className={
        variant === "standard"
          ? "mt-2.5 flex flex-col"
          : variant === "ats"
            ? "mt-2 flex flex-col"
            : "mt-2.5 flex flex-col"
      }
      style={{ gap: "var(--cv-exp-gap)" }}
    >
      {experiences.map((exp, idx) => {
        const bullets = exp.achievements.filter(Boolean);

        if (variant === "tabular") {
          return (
            <div key={idx} className="cv-avoid-break grid grid-cols-12 gap-3">
              <div
                className={`col-span-3 font-bold ${tabularPeriodColorClass}`}
                style={smallTextStyle}
              >
                {exp.period}
                <span className="block font-normal text-slate-500">{exp.location}</span>
              </div>
              <div className="col-span-9">
                <strong className={headingColorClass} style={bodyTextStyle}>
                  {exp.role} | {exp.company}
                </strong>
                <ul
                  className={`mt-1 flex list-disc flex-col pl-4 ${bodyColorClass}`}
                  style={{ ...bodyTextStyle, gap: "var(--cv-bullet-gap)" }}
                >
                  {bullets.map((a, aIdx) => (
                    <li key={aIdx}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>
          );
        }

        return (
          <div
            key={idx}
            className={`cv-avoid-break ${variant === "timeline" ? "relative pl-4" : ""}`}
          >
            {variant === "timeline" && (
              <span
                className="absolute top-[0.45em] left-0 h-2 w-2 rounded-full"
                style={{ backgroundColor: primaryColor }}
              />
            )}
            <div className="flex flex-wrap items-baseline justify-between gap-1">
              <strong
                className={headingColorClass}
                style={{
                  ...bodyTextStyle,
                  ...(accentLabelColor ? { color: accentLabelColor } : {}),
                }}
              >
                {variant === "ats" ? `${exp.role}, ${exp.company}` : `${exp.role} - ${exp.company}`}
              </strong>
              <span
                className="font-semibold text-slate-500"
                style={{
                  ...smallTextStyle,
                  ...(accentLabelColor && variant === "standard" && !headingColorClass.includes("900")
                    ? { color: accentLabelColor }
                    : {}),
                }}
              >
                {exp.location} | {exp.period}
                {showWeeklyHours && (exp.weeklyHours || fallbackWeeklyHours)
                  ? ` (${exp.weeklyHours || fallbackWeeklyHours})`
                  : ""}
              </span>
            </div>
            <ul
              className={`mt-1 flex list-disc flex-col pl-4 ${bodyColorClass}`}
              style={{ ...bodyTextStyle, gap: "var(--cv-bullet-gap)" }}
            >
              {bullets.map((a, aIdx) => (
                <li key={aIdx}>{a}</li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function measureEffectivePaginatedHeight(
  sheetEl: HTMLElement,
  contentEls: Array<HTMLElement | null>,
  pageHeightPx: number,
  targetPages: CvPageCountTarget,
  scale: number,
  padYPx: number
): number {
  const validEls = contentEls.filter((el): el is HTMLElement => Boolean(el));
  if (validEls.length === 0) return 0;

  const sheetRect = sheetEl.getBoundingClientRect();
  const safeScale = scale > 0.05 ? scale : 1;

  let maxBottom = 0;
  for (const el of validEls) {
    const rect = el.getBoundingClientRect();
    const unscaledBottom = (rect.bottom - sheetRect.top) / safeScale;
    const scrollBottom = el.scrollHeight + el.offsetTop;
    maxBottom = Math.max(maxBottom, unscaledBottom, scrollBottom);
  }

  // En mode 2 pages, intégrer le saut de page réel des blocs `.cv-avoid-break` qui chevauchent la ligne de Page 1
  if (targetPages === 2) {
    const breakBlocks = sheetEl.querySelectorAll<HTMLElement>(".cv-avoid-break");
    let maxShift = 0;
    const boundaryY = pageHeightPx - 10;
    breakBlocks.forEach((block) => {
      const r = block.getBoundingClientRect();
      const top = (r.top - sheetRect.top) / safeScale;
      const bottom = (r.bottom - sheetRect.top) / safeScale;
      if (top < boundaryY && bottom > boundaryY && bottom - top < pageHeightPx * 0.45) {
        const shift = pageHeightPx + Math.round(padYPx * 0.65) - top;
        if (shift > maxShift) maxShift = shift;
      }
    });
    maxBottom += maxShift;
  }

  return Math.round(maxBottom + padYPx * 0.85);
}

export function CvSheetRenderer(props: CvSheetRendererProps) {
  const {
    templateId,
    standardCountry,
    pageSize,
    language,
    accentColor,
    density,
    targetPages: explicitTargetPages,
    onLayoutStatsChange,
    fullName,
    headline,
    email,
    phone,
    location,
    summary,
    skills,
    certifications,
    experiences,
    education,
    languages,
    effectivePhotoAllowed,
    photoDataUrl,
    programMeta,
    programSpec,
    showReferencesFooter,
    isVisible = true,
    isWatermarked = true,
    onWatermarkTamper,
  } = props;

  const targetPages: CvPageCountTarget =
    explicitTargetPages ?? (density === "comfortable" ? 2 : 1);

  const palette = CV_ACCENT_COLORS[accentColor];
  const labels = getLabels(language);
  const showPhoto = effectivePhotoAllowed && Boolean(photoDataUrl);
  const metaBadges = useMemo(
    () => buildMetaBadges(programMeta, programSpec, labels),
    [programMeta, programSpec, labels]
  );

  const paper = getPaperMetrics(pageSize);
  const watermarkUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  const initialPlan = useMemo(
    () =>
      computeInitialCvLayoutPlan({
        templateId,
        pageSize,
        targetPages,
        headline,
        summary,
        skills,
        certifications,
        experiences,
        education,
        languages,
        metaBadgesCount: metaBadges.length,
        hasPhoto: showPhoto,
        showReferencesFooter,
      }),
    [
      templateId,
      pageSize,
      targetPages,
      headline,
      summary,
      skills,
      certifications,
      experiences,
      education,
      languages,
      metaBadges.length,
      showPhoto,
      showReferencesFooter,
    ]
  );

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const watermarkRef = useRef<HTMLDivElement | null>(null);
  const mainContentRef = useRef<HTMLDivElement | null>(null);
  const asideContentRef = useRef<HTMLDivElement | null>(null);
  const lastStatsJsonRef = useRef<string>("");
  const onTamperRef = useRef(onWatermarkTamper);
  useEffect(() => {
    onTamperRef.current = onWatermarkTamper;
  }, [onWatermarkTamper]);

  const sectionCount = useMemo(() => {
    let count = 2; // summary + experiences
    if (skills.length > 0) count += 1;
    if (education.length > 0) count += 1;
    if (languages.length > 0 || certifications.length > 0) count += 1;
    if (metaBadges.length > 0) count += 1;
    return count;
  }, [skills.length, education.length, languages.length, certifications.length, metaBadges.length]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const stage = stageRef.current;
    const sheet = sheetRef.current;
    if (!viewport || !stage || !sheet) return;

    let rafId = 0;

    const runCalibrationAndScale = () => {
      const containerWidth = Math.floor(
        viewport.getBoundingClientRect().width || viewport.clientWidth
      );
      if (containerWidth <= 40) {
        stage.style.position = "absolute";
        stage.style.top = "0";
        stage.style.left = "0";
        return;
      }

      const scale =
        containerWidth < paper.widthPx ? containerWidth / paper.widthPx : 1;

      stage.style.width = `${paper.widthPx}px`;
      if (scale < 0.999) {
        stage.style.position = "absolute";
        stage.style.top = "0";
        stage.style.left = "0";
        stage.style.transform = `scale(${scale})`;
      } else {
        stage.style.position = "";
        stage.style.top = "";
        stage.style.left = "";
        stage.style.transform = "none";
      }
      stage.style.transformOrigin = "top left";

      // Réinitialiser aux jetons calculés puis calibrer synchroniquement par mesure DOM
      let workingPlan = initialPlan;
      applyPlanVarsToElement(sheet, workingPlan);

      const hasMeasureTargets = Boolean(mainContentRef.current || asideContentRef.current);
      if (hasMeasureTargets && sheet.getBoundingClientRect().height > 40) {
        for (let iter = 0; iter < 6; iter += 1) {
          const measuredH = measureEffectivePaginatedHeight(
            sheet,
            [mainContentRef.current, asideContentRef.current],
            paper.heightPx,
            targetPages,
            scale,
            workingPlan.padYPx
          );
          if (measuredH <= 0) break;

          const { nextPlan, converged } = calibrateCvLayoutFromDomMeasurement({
            templateId,
            currentPlan: workingPlan,
            measuredContentHeightPx: measuredH,
            pageHeightPx: paper.heightPx,
            sectionCount,
            expGapCount: Math.max(1, experiences.length - 1),
          });
          workingPlan = {
            ...nextPlan,
            stackBottomGrid: initialPlan.stackBottomGrid,
            skillsPresentation: initialPlan.skillsPresentation,
          };
          applyPlanVarsToElement(sheet, workingPlan);
          if (converged) break;
        }
      }

      const finalMeasuredH =
        hasMeasureTargets && sheet.getBoundingClientRect().height > 40
          ? measureEffectivePaginatedHeight(
              sheet,
              [mainContentRef.current, asideContentRef.current],
              paper.heightPx,
              targetPages,
              scale,
              workingPlan.padYPx
            )
          : workingPlan.estimatedContentHeightPx;

      const sheetRenderedHeight = Math.max(
        targetPages * paper.heightPx,
        sheet.scrollHeight || targetPages * paper.heightPx
      );

      if (scale < 0.999) {
        viewport.style.height = `${Math.round(sheetRenderedHeight * scale)}px`;
      } else {
        viewport.style.height = "auto";
      }

      const stats = computePaginationStats({
        contentHeightPx: finalMeasuredH || workingPlan.estimatedContentHeightPx,
        pageHeightPx: paper.heightPx,
        targetPages,
      });

      const activePct =
        stats.targetPages === 2 && stats.page2OccupancyPct !== null
          ? stats.page2OccupancyPct
          : stats.page1OccupancyPct;
      sheet.setAttribute("data-occupancy-pct", String(activePct));

      if (onLayoutStatsChange) {
        const serialized = JSON.stringify(stats);
        if (serialized !== lastStatsJsonRef.current) {
          lastStatsJsonRef.current = serialized;
          rafId = window.requestAnimationFrame(() => {
            onLayoutStatsChange(stats);
          });
        }
      }
    };

    runCalibrationAndScale();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        runCalibrationAndScale();
      });
      observer.observe(viewport);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
    };
  }, [
    initialPlan,
    paper.widthPx,
    paper.heightPx,
    targetPages,
    templateId,
    sectionCount,
    experiences.length,
    onLayoutStatsChange,
    isVisible,
  ]);

  useLayoutEffect(() => {
    if (!isWatermarked || typeof window === "undefined") return;
    const sheet = sheetRef.current;
    if (!sheet) return;
    let active = true;

    const checkIntegrity = () => {
      if (!active) return;
      const wm = watermarkRef.current;
      if (!wm || !sheet.contains(wm)) {
        onTamperRef.current?.();
        return;
      }
      if (
        sheet.getAttribute("data-cv-sheet-locked") !== "true" ||
        sheet.getAttribute("data-cv-watermarked") !== "true" ||
        wm.hasAttribute("hidden")
      ) {
        onTamperRef.current?.();
        return;
      }
      const wmStyle = window.getComputedStyle(wm);
      const wmOpacity = wmStyle.opacity === "" ? 1 : Number.parseFloat(wmStyle.opacity);
      if (
        wmStyle.display === "none" ||
        wmStyle.visibility === "hidden" ||
        wmStyle.visibility === "collapse" ||
        (Number.isFinite(wmOpacity) && wmOpacity < 0.4)
      ) {
        onTamperRef.current?.();
        return;
      }
      const svg = wm.querySelector("svg");
      if (!svg) {
        onTamperRef.current?.();
        return;
      }
      const svgStyle = window.getComputedStyle(svg);
      const svgOpacity = svgStyle.opacity === "" ? 1 : Number.parseFloat(svgStyle.opacity);
      if (
        svgStyle.display === "none" ||
        svgStyle.visibility === "hidden" ||
        (Number.isFinite(svgOpacity) && svgOpacity < 0.4)
      ) {
        onTamperRef.current?.();
      }
    };

    const observer =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => {
            checkIntegrity();
          })
        : null;

    observer?.observe(sheet, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "style",
        "class",
        "hidden",
        "data-cv-sheet-locked",
        "data-cv-watermarked",
      ],
    });

    return () => {
      active = false;
      observer?.takeRecords();
      observer?.disconnect();
    };
  }, [isWatermarked, templateId]);

  const sheetMinHeightPx = targetPages * paper.heightPx;
  const cssVars = {
    ...buildCssVarEntries(initialPlan),
    ...(isWatermarked
      ? {
          userSelect: "none",
          WebkitUserSelect: "none",
          WebkitTouchCallout: "none",
        }
      : {}),
  } as unknown as CSSProperties;

  const sheetDataAttrs = {
    "data-page-size": pageSize,
    "data-single-page": targetPages === 1 ? "true" : "false",
    "data-target-pages": String(targetPages),
    "data-template": templateId,
    "data-occupancy-pct": String(initialPlan.estimatedOccupancyPct),
    "data-cv-watermarked": isWatermarked ? "true" : "false",
    "data-cv-sheet-locked": isWatermarked ? "true" : "false",
  };

  const renderPageBreakGuide = () =>
    targetPages === 2 ? (
      <div
        aria-hidden="true"
        className="no-print pointer-events-none absolute right-0 left-0 z-20 flex items-center justify-center border-t-2 border-dashed border-teal-600/45"
        style={{ top: `${paper.heightPx}px` }}
      >
        <span className="-translate-y-1/2 rounded-full border border-teal-300 bg-white/95 px-3 py-0.5 text-[10px] font-extrabold tracking-wider text-teal-800 uppercase shadow-2xs">
          {labels.pageBreakLabel}
        </span>
      </div>
    ) : null;

  const renderWatermarkLayer = () =>
    isWatermarked ? (
      <div
        ref={watermarkRef}
        data-cv-watermark="true"
        aria-hidden="true"
        className="cv-watermark-layer pointer-events-none absolute inset-0 z-30 overflow-hidden select-none"
        style={{
          userSelect: "none",
          WebkitUserSelect: "none",
          WebkitTouchCallout: "none",
        }}
      >
        <svg
          className="h-full w-full"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id={`cv-wm-${watermarkUid}`}
              width="240"
              height="155"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-28)"
            >
              <text
                x="120"
                y="54"
                textAnchor="middle"
                fill="rgba(255,255,255,0.45)"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="2.5"
                fontSize="13"
                fontWeight="800"
                letterSpacing="1.5"
                fontFamily="sans-serif"
              >
                {language === "en"
                  ? "NICHOT · UNPAID PREVIEW"
                  : "NICHOT · APERÇU NON PAYÉ"}
              </text>
              <text
                x="120"
                y="54"
                textAnchor="middle"
                fill="rgba(15,42,74,0.28)"
                fontSize="13"
                fontWeight="800"
                letterSpacing="1.5"
                fontFamily="sans-serif"
              >
                {language === "en"
                  ? "NICHOT · UNPAID PREVIEW"
                  : "NICHOT · APERÇU NON PAYÉ"}
              </text>
              <text
                x="120"
                y="110"
                textAnchor="middle"
                fill="rgba(255,255,255,0.4)"
                stroke="rgba(255,255,255,0.4)"
                strokeWidth="2"
                fontSize="10"
                fontWeight="700"
                letterSpacing="1.3"
                fontFamily="sans-serif"
              >
                {language === "en"
                  ? "PAY TO REMOVE WATERMARK"
                  : "PAYER POUR SUPPRIMER LE FILIGRANE"}
              </text>
              <text
                x="120"
                y="110"
                textAnchor="middle"
                fill="rgba(13,148,136,0.34)"
                fontSize="10"
                fontWeight="700"
                letterSpacing="1.3"
                fontFamily="sans-serif"
              >
                {language === "en"
                  ? "PAY TO REMOVE WATERMARK"
                  : "PAYER POUR SUPPRIMER LE FILIGRANE"}
              </text>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#cv-wm-${watermarkUid})`} />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-around py-10">
          {(targetPages === 2 ? [0, 1, 2, 3, 4] : [0, 1, 2]).map((band) => (
            <div
              key={band}
              className="max-w-[88%] rounded-xl border-2 border-[#0F2A4A]/35 bg-white/75 px-5 py-2 text-center shadow-sm"
              style={{ transform: "rotate(-18deg)" }}
            >
              <p className="text-[11px] font-extrabold tracking-[0.16em] text-[#0F2A4A] uppercase sm:text-xs">
                {language === "en"
                  ? "NICHOT WATERMARK · PAY TO UNLOCK CLEAN PDF"
                  : "FILIGRANE NICHOT · PAYER POUR DÉBLOQUER LE PDF"}
              </p>
            </div>
          ))}
        </div>
      </div>
    ) : null;

  const renderSheetOverlays = () => (
    <>
      {renderPageBreakGuide()}
      {renderWatermarkLayer()}
    </>
  );

  const wrapInResponsivePaperViewport = (sheetNode: React.ReactNode) => (
    <div
      ref={viewportRef}
      className="cv-sheet-viewport relative w-full max-w-full min-w-0 overflow-hidden"
    >
      <div
        ref={stageRef}
        className="cv-sheet-scale-stage mx-auto"
        style={{ width: `${paper.widthPx}px` }}
      >
        {sheetNode}
      </div>
    </div>
  );

  // 1. MODÈLE MODERNE BICOLONNE (Sidebar gauche colorée pleine hauteur)
  if (templateId === "moderne-colonne") {
    return wrapInResponsivePaperViewport(
      <div
        ref={sheetRef}
        {...sheetDataAttrs}
        style={{ ...cssVars, minHeight: `${sheetMinHeightPx}px` }}
        className="cv-print-sheet relative grid grid-cols-12 overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        {renderSheetOverlays()}

        {/* Colonne gauche teintée */}
        <aside
          className="col-span-4 flex flex-col justify-between text-white"
          style={{
            backgroundColor: palette.primary,
            padding: "var(--cv-pad-y) var(--cv-pad-x-side)",
          }}
        >
          <div
            ref={asideContentRef}
            className="flex flex-col"
            style={{ gap: "var(--cv-sidebar-gap)" }}
          >
            {showPhoto && photoDataUrl && (
              <div className="cv-avoid-break flex justify-center">
                <img
                  src={photoDataUrl}
                  alt={fullName}
                  className="rounded-full border-2 border-white/80 object-cover shadow-sm"
                  style={{
                    width: "var(--cv-photo-size)",
                    height: "var(--cv-photo-size)",
                  }}
                />
              </div>
            )}

            <div
              className="cv-avoid-break space-y-1.5 border-b border-white/20 pb-3"
              style={smallTextStyle}
            >
              <p className="font-bold uppercase tracking-wider text-white/80">Contact</p>
              <p className="break-words text-white">{location}</p>
              <p className="break-words text-white">{phone}</p>
              <p className="break-all text-white/95">{email}</p>
            </div>

            {skills.length > 0 && (
              <div className="cv-avoid-break">
                <h3
                  className="mb-2 font-extrabold uppercase tracking-wider text-white/90"
                  style={smallTextStyle}
                >
                  {labels.skills}
                </h3>
                <ul className="space-y-1.5 text-white/95" style={smallTextStyle}>
                  {skills.map((skill) => (
                    <li key={skill} className="flex items-start gap-1.5">
                      <span className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full bg-white/80" />
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {languages.length > 0 && (
              <div className="cv-avoid-break">
                <h3
                  className="mb-2 font-extrabold uppercase tracking-wider text-white/90"
                  style={smallTextStyle}
                >
                  {labels.languages}
                </h3>
                <ul className="space-y-1.5" style={smallTextStyle}>
                  {languages.map((langItem, idx) => (
                    <li key={idx}>
                      <span className="block font-bold text-white">{langItem.name}</span>
                      <span className="text-white/80">{langItem.level}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {certifications.length > 0 && (
              <div className="cv-avoid-break">
                <h3
                  className="mb-2 font-extrabold uppercase tracking-wider text-white/90"
                  style={smallTextStyle}
                >
                  {labels.certifications}
                </h3>
                <ul className="space-y-1 text-white/90" style={smallTextStyle}>
                  {certifications.map((cert) => (
                    <li key={cert}>• {cert}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {metaBadges.length > 0 && (
            <div
              className="cv-avoid-break mt-4 border-t border-white/20 pt-3 text-white/90"
              style={smallTextStyle}
            >
              {metaBadges.map((badge) => (
                <p key={badge} className="mt-1">
                  {badge}
                </p>
              ))}
            </div>
          )}
        </aside>

        {/* Colonne droite principale */}
        <div
          className="col-span-8 flex flex-col justify-between"
          style={{ padding: "var(--cv-pad-y) var(--cv-pad-x)" }}
        >
          <div
            ref={mainContentRef}
            className="flex flex-col"
            style={{ gap: "var(--cv-section-gap)" }}
          >
            <header
              className="border-b-2"
              style={{ borderColor: palette.primary, paddingBottom: "calc(var(--cv-header-pad-y) * 0.65)" }}
            >
              <h2
                className="font-display font-extrabold uppercase tracking-tight"
                style={{ color: palette.primary, fontSize: "var(--cv-name-size)", lineHeight: 1.15 }}
              >
                {fullName}
              </h2>
              <p
                className="mt-1 font-bold"
                style={{ color: palette.secondary, fontSize: "var(--cv-headline-size)" }}
              >
                {headline}
              </p>
            </header>

            <section style={sectionInnerPadStyle}>
              <h3
                className="mb-1.5 font-extrabold uppercase tracking-wider"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.profile}
              </h3>
              <p className="text-slate-700" style={bodyTextStyle}>
                {summary}
              </p>
            </section>

            <section style={sectionInnerPadStyle}>
              <h3
                className="mb-2.5 font-extrabold uppercase tracking-wider"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.experiences}
              </h3>
              <div
                className="flex flex-col border-l-2 pl-3.5"
                style={{ borderColor: palette.softBorder, gap: "var(--cv-exp-gap)" }}
              >
                {experiences.map((exp, idx) => (
                  <div key={idx} className="cv-avoid-break">
                    <div className="flex flex-wrap items-baseline justify-between gap-1">
                      <strong className="text-slate-900" style={bodyTextStyle}>
                        {exp.role} - {exp.company}
                      </strong>
                      <span className="font-semibold text-slate-500" style={smallTextStyle}>
                        {exp.location} | {exp.period}
                      </span>
                    </div>
                    <ul
                      className="mt-1 flex list-disc flex-col pl-4 text-slate-700"
                      style={{ ...bodyTextStyle, gap: "var(--cv-bullet-gap)" }}
                    >
                      {exp.achievements.filter(Boolean).map((a, aIdx) => (
                        <li key={aIdx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section className="cv-avoid-break" style={sectionInnerPadStyle}>
              <h3
                className="mb-2 font-extrabold uppercase tracking-wider"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.education}
              </h3>
              <ul className="space-y-1.5 text-slate-700" style={bodyTextStyle}>
                {education.map((edu, idx) => (
                  <li key={idx} className="cv-avoid-break">
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}{" "}
                    {edu.year ? `(${edu.year})` : ""}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {showReferencesFooter && (
            <p
              className="mt-4 border-t border-slate-100 pt-2 italic text-slate-500"
              style={smallTextStyle}
            >
              {labels.references}
            </p>
          )}
        </div>
      </div>
    );
  }

  // 2. MODÈLE EXÉCUTIF PRESTIGE (Grand bandeau supérieur coloré)
  if (templateId === "executif-prestige") {
    return wrapInResponsivePaperViewport(
      <div
        ref={sheetRef}
        {...sheetDataAttrs}
        style={{ ...cssVars, minHeight: `${sheetMinHeightPx}px` }}
        className="cv-print-sheet relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        {renderSheetOverlays()}

        <div ref={mainContentRef}>
          <header
            className="flex items-center justify-between gap-4 text-white"
            style={{
              backgroundColor: palette.primary,
              padding: "var(--cv-header-pad-y) var(--cv-pad-x)",
            }}
          >
            <div className="min-w-0 flex-1">
              <h2
                className="font-display font-extrabold uppercase tracking-tight text-white"
                style={{ fontSize: "var(--cv-name-size)", lineHeight: 1.15 }}
              >
                {fullName}
              </h2>
              <p
                className="mt-1 font-semibold text-white/90"
                style={{ fontSize: "var(--cv-headline-size)" }}
              >
                {headline}
              </p>
              <p className="mt-2.5 text-white/85" style={smallTextStyle}>
                {location} · {phone} · {email}
              </p>
            </div>
            {showPhoto && photoDataUrl && (
              <img
                src={photoDataUrl}
                alt={fullName}
                className="shrink-0 rounded-xl border-2 border-white/75 object-cover shadow-sm"
                style={{
                  width: "calc(var(--cv-photo-size) * 0.9)",
                  height: "var(--cv-photo-size)",
                }}
              />
            )}
          </header>

          <div
            className="flex flex-col"
            style={{ padding: "var(--cv-pad-y) var(--cv-pad-x)", gap: "var(--cv-section-gap)" }}
          >
            {metaBadges.length > 0 && (
              <div
                className="cv-avoid-break flex flex-wrap gap-2 rounded-xl border px-3.5 py-2 font-semibold"
                style={{
                  ...smallTextStyle,
                  backgroundColor: palette.softBg,
                  borderColor: palette.softBorder,
                  color: palette.primary,
                }}
              >
                {metaBadges.map((b) => (
                  <span key={b}>{b}</span>
                ))}
              </div>
            )}

            <section style={sectionInnerPadStyle}>
              <h3
                className="border-b pb-1 font-extrabold uppercase tracking-wider"
                style={{
                  ...sectionTitleStyle,
                  color: palette.primary,
                  borderColor: palette.softBorder,
                }}
              >
                {labels.profile}
              </h3>
              <p className="mt-2 text-slate-700" style={bodyTextStyle}>
                {summary}
              </p>
            </section>

            {skills.length > 0 && (
              <section className="cv-avoid-break" style={sectionInnerPadStyle}>
                <h3
                  className="border-b pb-1 font-extrabold uppercase tracking-wider"
                  style={{
                    ...sectionTitleStyle,
                    color: palette.primary,
                    borderColor: palette.softBorder,
                  }}
                >
                  {labels.skills}
                </h3>
                <SkillsListBlock
                  skills={skills}
                  presentation={initialPlan.skillsPresentation}
                  pillStyle={{
                    backgroundColor: palette.softBg,
                    borderColor: palette.softBorder,
                    color: palette.primary,
                  }}
                />
              </section>
            )}

            <section style={sectionInnerPadStyle}>
              <h3
                className="border-b pb-1 font-extrabold uppercase tracking-wider"
                style={{
                  ...sectionTitleStyle,
                  color: palette.primary,
                  borderColor: palette.softBorder,
                }}
              >
                {labels.experiences}
              </h3>
              <ExperienceListBlock
                experiences={experiences}
                variant="standard"
                primaryColor={palette.primary}
                accentLabelColor={palette.primary}
              />
            </section>

            <div
              className={`grid gap-5 ${initialPlan.stackBottomGrid ? "grid-cols-1" : "grid-cols-2"}`}
              style={initialPlan.stackBottomGrid ? { gap: "var(--cv-section-gap)" } : undefined}
            >
              <section className="cv-avoid-break" style={sectionInnerPadStyle}>
                <h3
                  className="border-b pb-1 font-extrabold uppercase tracking-wider"
                  style={{
                    ...sectionTitleStyle,
                    color: palette.primary,
                    borderColor: palette.softBorder,
                  }}
                >
                  {labels.education}
                </h3>
                <ul className="mt-2 space-y-1.5 text-slate-700" style={bodyTextStyle}>
                  {education.map((edu, idx) => (
                    <li key={idx}>
                      <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}{" "}
                      {edu.year ? `(${edu.year})` : ""}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="cv-avoid-break" style={sectionInnerPadStyle}>
                <h3
                  className="border-b pb-1 font-extrabold uppercase tracking-wider"
                  style={{
                    ...sectionTitleStyle,
                    color: palette.primary,
                    borderColor: palette.softBorder,
                  }}
                >
                  {labels.languages}
                </h3>
                <ul className="mt-2 space-y-1.5 text-slate-700" style={bodyTextStyle}>
                  {languages.map((langItem, idx) => (
                    <li key={idx}>
                      <strong className="text-slate-900">{langItem.name}</strong> :{" "}
                      {langItem.level}
                    </li>
                  ))}
                </ul>
                {certifications.length > 0 && (
                  <p className="mt-2 text-slate-600" style={smallTextStyle}>
                    <strong>{labels.certifications} :</strong> {certifications.join(" · ")}
                  </p>
                )}
              </section>
            </div>
          </div>
        </div>

        {showReferencesFooter && (
          <p
            className="border-t border-slate-100 pt-2 italic text-slate-500"
            style={{
              ...smallTextStyle,
              paddingLeft: "var(--cv-pad-x)",
              paddingRight: "var(--cv-pad-x)",
              paddingBottom: "calc(var(--cv-pad-y) * 0.65)",
            }}
          >
            {labels.references}
          </p>
        )}
      </div>
    );
  }

  // 3. MODÈLE IMPACT STRUCTURÉ (Panneau latéral doux à droite + jalons chronologiques)
  if (templateId === "creatif-impact") {
    return wrapInResponsivePaperViewport(
      <div
        ref={sheetRef}
        {...sheetDataAttrs}
        style={{ ...cssVars, minHeight: `${sheetMinHeightPx}px` }}
        className="cv-print-sheet relative grid grid-cols-12 overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        {renderSheetOverlays()}

        <div
          className="col-span-8 flex flex-col justify-between"
          style={{ padding: "var(--cv-pad-y) var(--cv-pad-x)" }}
        >
          <div
            ref={mainContentRef}
            className="flex flex-col"
            style={{ gap: "var(--cv-section-gap)" }}
          >
            <header
              className="border-b"
              style={{
                borderColor: palette.softBorder,
                paddingBottom: "calc(var(--cv-header-pad-y) * 0.65)",
              }}
            >
              <h2
                className="font-display font-extrabold tracking-tight"
                style={{ color: palette.primary, fontSize: "var(--cv-name-size)", lineHeight: 1.15 }}
              >
                {fullName}
              </h2>
              <p
                className="mt-1 font-bold"
                style={{ color: palette.secondary, fontSize: "var(--cv-headline-size)" }}
              >
                {headline}
              </p>
            </header>

            <section style={sectionInnerPadStyle}>
              <h3
                className="mb-1.5 font-extrabold uppercase tracking-wider"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.profile}
              </h3>
              <p className="text-slate-700" style={bodyTextStyle}>
                {summary}
              </p>
            </section>

            <section style={sectionInnerPadStyle}>
              <h3
                className="mb-2.5 font-extrabold uppercase tracking-wider"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.experiences}
              </h3>
              <ExperienceListBlock
                experiences={experiences}
                variant="timeline"
                primaryColor={palette.primary}
              />
            </section>

            <section className="cv-avoid-break" style={sectionInnerPadStyle}>
              <h3
                className="mb-1.5 font-extrabold uppercase tracking-wider"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.education}
              </h3>
              <ul className="space-y-1.5 text-slate-700" style={bodyTextStyle}>
                {education.map((edu, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}{" "}
                    {edu.year ? `(${edu.year})` : ""}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {showReferencesFooter && (
            <p
              className="mt-4 border-t border-slate-100 pt-2 italic text-slate-500"
              style={smallTextStyle}
            >
              {labels.references}
            </p>
          )}
        </div>

        <aside
          className="col-span-4 flex flex-col justify-between border-l"
          style={{
            backgroundColor: palette.softBg,
            borderColor: palette.softBorder,
            padding: "var(--cv-pad-y) var(--cv-pad-x-side)",
          }}
        >
          <div
            ref={asideContentRef}
            className="flex flex-col"
            style={{ gap: "var(--cv-sidebar-gap)" }}
          >
            {showPhoto && photoDataUrl && (
              <div className="cv-avoid-break flex justify-center">
                <img
                  src={photoDataUrl}
                  alt={fullName}
                  className="rounded-xl border-2 object-cover shadow-xs"
                  style={{
                    borderColor: palette.primary,
                    width: "calc(var(--cv-photo-size) * 0.88)",
                    height: "var(--cv-photo-size)",
                  }}
                />
              </div>
            )}

            <div className="cv-avoid-break space-y-1 text-slate-700" style={smallTextStyle}>
              <h3 className="font-extrabold uppercase tracking-wider" style={{ color: palette.primary }}>
                Contact
              </h3>
              <p className="font-medium">{location}</p>
              <p className="font-medium">{phone}</p>
              <p className="break-all font-medium">{email}</p>
            </div>

            {skills.length > 0 && (
              <div className="cv-avoid-break">
                <h3
                  className="mb-2 font-extrabold uppercase tracking-wider"
                  style={{ ...smallTextStyle, color: palette.primary }}
                >
                  {labels.skills}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border bg-white font-semibold text-slate-800"
                      style={{
                        borderColor: palette.softBorder,
                        padding: "var(--cv-chip-py) var(--cv-chip-px)",
                        fontSize: "var(--cv-small-size)",
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {languages.length > 0 && (
              <div className="cv-avoid-break">
                <h3
                  className="mb-1.5 font-extrabold uppercase tracking-wider"
                  style={{ ...smallTextStyle, color: palette.primary }}
                >
                  {labels.languages}
                </h3>
                <ul className="space-y-1 text-slate-700" style={smallTextStyle}>
                  {languages.map((l, idx) => (
                    <li key={idx}>
                      <strong className="text-slate-900">{l.name}</strong> : {l.level}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {certifications.length > 0 && (
              <div className="cv-avoid-break">
                <h3
                  className="mb-1.5 font-extrabold uppercase tracking-wider"
                  style={{ ...smallTextStyle, color: palette.primary }}
                >
                  {labels.certifications}
                </h3>
                <ul className="space-y-1 text-slate-700" style={smallTextStyle}>
                  {certifications.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {metaBadges.length > 0 && (
            <div
              className="cv-avoid-break mt-4 border-t pt-3 text-slate-700"
              style={{ ...smallTextStyle, borderColor: palette.softBorder }}
            >
              {metaBadges.map((badge) => (
                <p key={badge} className="mt-1 font-medium">
                  {badge}
                </p>
              ))}
            </div>
          )}
        </aside>
      </div>
    );
  }

  // 4. MODÈLE EUROPASS MODERNE UE (Lituanie / Portugal / Europe)
  if (templateId === "europass-ue") {
    return wrapInResponsivePaperViewport(
      <div
        ref={sheetRef}
        {...sheetDataAttrs}
        style={{ ...cssVars, minHeight: `${sheetMinHeightPx}px` }}
        className="cv-print-sheet relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        {renderSheetOverlays()}

        <div ref={mainContentRef}>
          <header
            className="flex items-center justify-between gap-4 bg-[#003399] text-white"
            style={{ padding: "var(--cv-header-pad-y) var(--cv-pad-x)" }}
          >
            <div className="min-w-0 flex-1">
              <span className="inline-block rounded bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-900">
                Europass · Curriculum Vitae
              </span>
              <h2
                className="mt-2 font-display font-extrabold uppercase tracking-tight text-white"
                style={{ fontSize: "var(--cv-name-size)", lineHeight: 1.15 }}
              >
                {fullName}
              </h2>
              <p
                className="mt-1 font-semibold text-blue-100"
                style={{ fontSize: "var(--cv-headline-size)" }}
              >
                {headline}
              </p>
              <p className="mt-2 text-blue-100" style={smallTextStyle}>
                {location} · {phone} · {email}
              </p>
            </div>
            {showPhoto && photoDataUrl && (
              <img
                src={photoDataUrl}
                alt={fullName}
                className="shrink-0 rounded-lg border-2 border-white/80 object-cover"
                style={{
                  width: "calc(var(--cv-photo-size) * 0.9)",
                  height: "var(--cv-photo-size)",
                }}
              />
            )}
          </header>

          <div
            className="flex flex-col"
            style={{ padding: "var(--cv-pad-y) var(--cv-pad-x)", gap: "var(--cv-section-gap)" }}
          >
            {metaBadges.length > 0 && (
              <div
                className="cv-avoid-break rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 font-semibold text-[#003399]"
                style={bodyTextStyle}
              >
                {metaBadges.join(" | ")}
              </div>
            )}

            <section style={sectionInnerPadStyle}>
              <h3
                className="border-b-2 border-[#003399] pb-1 font-extrabold uppercase tracking-wider text-[#003399]"
                style={sectionTitleStyle}
              >
                {labels.profile}
              </h3>
              <p className="mt-2 text-slate-700" style={bodyTextStyle}>
                {summary}
              </p>
            </section>

            <section style={sectionInnerPadStyle}>
              <h3
                className="border-b-2 border-[#003399] pb-1 font-extrabold uppercase tracking-wider text-[#003399]"
                style={sectionTitleStyle}
              >
                {labels.experiences}
              </h3>
              <ExperienceListBlock
                experiences={experiences}
                variant="tabular"
                primaryColor="#003399"
                tabularPeriodColorClass="text-[#003399]"
              />
            </section>

            <section className="cv-avoid-break" style={sectionInnerPadStyle}>
              <h3
                className="border-b-2 border-[#003399] pb-1 font-extrabold uppercase tracking-wider text-[#003399]"
                style={sectionTitleStyle}
              >
                {labels.education}
              </h3>
              <div className="mt-2 space-y-1.5" style={bodyTextStyle}>
                {education.map((edu, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <span className="col-span-3 font-bold text-[#003399]">{edu.year || "-"}</span>
                    <span className="col-span-9 text-slate-700">
                      <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Tableau officiel des langues CECRL / CEFR */}
            {languages.length > 0 && (
              <section className="cv-avoid-break" style={sectionInnerPadStyle}>
                <h3
                  className="border-b-2 border-[#003399] pb-1 font-extrabold uppercase tracking-wider text-[#003399]"
                  style={sectionTitleStyle}
                >
                  {labels.languages} (CECRL / CEFR)
                </h3>
                <table
                  className="mt-2 w-full border-collapse border border-slate-200 text-left"
                  style={bodyTextStyle}
                >
                  <thead>
                    <tr className="bg-blue-50 text-[#003399]">
                      <th className="border border-slate-200 px-3 py-1.5 font-bold">
                        {labels.languageCol}
                      </th>
                      <th className="border border-slate-200 px-3 py-1.5 font-bold">
                        {labels.levelCol}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {languages.map((l, idx) => (
                      <tr key={idx}>
                        <td className="border border-slate-200 px-3 py-1.5 font-bold text-slate-900">
                          {l.name}
                        </td>
                        <td className="border border-slate-200 px-3 py-1.5 text-slate-700">
                          {l.level}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {(skills.length > 0 || certifications.length > 0) && (
              <section className="cv-avoid-break" style={sectionInnerPadStyle}>
                <h3
                  className="border-b-2 border-[#003399] pb-1 font-extrabold uppercase tracking-wider text-[#003399]"
                  style={sectionTitleStyle}
                >
                  {labels.skills}
                  {certifications.length > 0 ? ` & ${labels.certifications}` : ""}
                </h3>
                <SkillsListBlock
                  skills={[...skills, ...certifications]}
                  presentation={
                    initialPlan.skillsPresentation === "pills"
                      ? "grid"
                      : initialPlan.skillsPresentation
                  }
                  dotColor="#003399"
                />
              </section>
            )}
          </div>
        </div>

        {showReferencesFooter && (
          <p
            className="border-t border-slate-100 pt-2 italic text-slate-500"
            style={{
              ...smallTextStyle,
              paddingLeft: "var(--cv-pad-x)",
              paddingRight: "var(--cv-pad-x)",
              paddingBottom: "calc(var(--cv-pad-y) * 0.65)",
            }}
          >
            {labels.references}
          </p>
        )}
      </div>
    );
  }

  // 5. MODÈLE ALLEMAGNE LEBENSLAUF TABULAIRE
  if (templateId === "allemagne-lebenslauf") {
    return wrapInResponsivePaperViewport(
      <div
        ref={sheetRef}
        {...sheetDataAttrs}
        style={{
          ...cssVars,
          minHeight: `${sheetMinHeightPx}px`,
          padding: "var(--cv-pad-y) var(--cv-pad-x)",
        }}
        className="cv-print-sheet relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        {renderSheetOverlays()}

        <div
          ref={mainContentRef}
          className="flex flex-col"
          style={{ gap: "var(--cv-section-gap)" }}
        >
          <header
            className="flex items-start justify-between gap-4 border-b-2"
            style={{
              borderColor: palette.primary,
              paddingBottom: "calc(var(--cv-header-pad-y) * 0.65)",
            }}
          >
            <div>
              <p
                className="text-[10px] font-extrabold uppercase tracking-widest"
                style={{ color: palette.secondary }}
              >
                Lebenslauf / Curriculum Vitae
              </p>
              <h2
                className="mt-1 font-display font-extrabold tracking-tight"
                style={{ color: palette.primary, fontSize: "var(--cv-name-size)", lineHeight: 1.15 }}
              >
                {fullName}
              </h2>
              <p
                className="mt-0.5 font-bold text-slate-700"
                style={{ fontSize: "var(--cv-headline-size)" }}
              >
                {headline}
              </p>
              <p className="mt-2 text-slate-600" style={smallTextStyle}>
                {location} · {phone} · {email}
              </p>
            </div>
            {showPhoto && photoDataUrl && (
              <img
                src={photoDataUrl}
                alt={fullName}
                className="shrink-0 rounded-md border border-slate-300 object-cover"
                style={{
                  width: "calc(var(--cv-photo-size) * 0.85)",
                  height: "var(--cv-photo-size)",
                }}
              />
            )}
          </header>

          {metaBadges.length > 0 && (
            <div
              className="cv-avoid-break rounded-lg border px-3.5 py-2 font-semibold"
              style={{
                ...bodyTextStyle,
                backgroundColor: palette.softBg,
                borderColor: palette.softBorder,
                color: palette.primary,
              }}
            >
              {metaBadges.join(" | ")}
            </div>
          )}

          <section style={sectionInnerPadStyle}>
            <h3
              className="border-b border-slate-200 pb-1 font-extrabold uppercase tracking-wider"
              style={{ ...sectionTitleStyle, color: palette.primary }}
            >
              {labels.profile}
            </h3>
            <p className="mt-2 text-slate-700" style={bodyTextStyle}>
              {summary}
            </p>
          </section>

          <section style={sectionInnerPadStyle}>
            <h3
              className="border-b border-slate-200 pb-1 font-extrabold uppercase tracking-wider"
              style={{ ...sectionTitleStyle, color: palette.primary }}
            >
              {labels.experiences}
            </h3>
            <ExperienceListBlock
              experiences={experiences}
              variant="tabular"
              primaryColor={palette.primary}
              tabularPeriodColorClass="text-slate-600"
            />
          </section>

          <section className="cv-avoid-break" style={sectionInnerPadStyle}>
            <h3
              className="border-b border-slate-200 pb-1 font-extrabold uppercase tracking-wider"
              style={{ ...sectionTitleStyle, color: palette.primary }}
            >
              {labels.education}
            </h3>
            <div className="mt-2 space-y-1.5" style={bodyTextStyle}>
              {education.map((edu, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-3">
                  <span className="col-span-3 font-bold text-slate-600">{edu.year || "-"}</span>
                  <span className="col-span-9 text-slate-700">
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="cv-avoid-break" style={sectionInnerPadStyle}>
            <h3
              className="border-b border-slate-200 pb-1 font-extrabold uppercase tracking-wider"
              style={{ ...sectionTitleStyle, color: palette.primary }}
            >
              {labels.skills} &amp; {labels.languages}
            </h3>
            <div className="mt-2 grid grid-cols-12 gap-3" style={bodyTextStyle}>
              <span className="col-span-3 font-bold text-slate-600">{labels.languages}</span>
              <span className="col-span-9 text-slate-700">
                {languages.map((l) => `${l.name} (${l.level})`).join(" · ")}
              </span>
              <span className="col-span-3 font-bold text-slate-600">{labels.skills}</span>
              <span className="col-span-9 text-slate-700">{skills.join(" · ")}</span>
              {certifications.length > 0 && (
                <>
                  <span className="col-span-3 font-bold text-slate-600">
                    {labels.certifications}
                  </span>
                  <span className="col-span-9 text-slate-700">{certifications.join(" · ")}</span>
                </>
              )}
            </div>
          </section>
        </div>

        <p
          suppressHydrationWarning
          className="mt-6 border-t border-slate-200 pt-2 text-slate-500"
          style={smallTextStyle}
        >
          {location.split(",")[0] || "Ort"},{" "}
          {new Date().toLocaleDateString(language === "en" ? "en-GB" : "fr-FR")}
        </p>
      </div>
    );
  }

  // 6. MODÈLE INTERNATIONAL VISA (Chine Visa Z / Russie HQS / Dubaï ÉAU)
  if (templateId === "international-visa") {
    return wrapInResponsivePaperViewport(
      <div
        ref={sheetRef}
        {...sheetDataAttrs}
        style={{
          ...cssVars,
          minHeight: `${sheetMinHeightPx}px`,
          padding: "var(--cv-pad-y) var(--cv-pad-x)",
        }}
        className="cv-print-sheet relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        {renderSheetOverlays()}

        <div
          ref={mainContentRef}
          className="flex flex-col"
          style={{ gap: "var(--cv-section-gap)" }}
        >
          <header
            className="flex items-start justify-between gap-4 border-b-2"
            style={{
              borderColor: palette.primary,
              paddingBottom: "calc(var(--cv-header-pad-y) * 0.65)",
            }}
          >
            <div className="min-w-0 flex-1">
              <h2
                className="font-display font-extrabold uppercase tracking-tight"
                style={{ color: palette.primary, fontSize: "var(--cv-name-size)", lineHeight: 1.15 }}
              >
                {fullName}
              </h2>
              <p
                className="mt-1 font-bold"
                style={{ color: palette.secondary, fontSize: "var(--cv-headline-size)" }}
              >
                {headline}
              </p>
              <p className="mt-2 text-slate-600" style={smallTextStyle}>
                {location} · {phone} · {email}
              </p>
            </div>
            {showPhoto && photoDataUrl && (
              <img
                src={photoDataUrl}
                alt={fullName}
                className="shrink-0 rounded-lg border border-slate-300 object-cover"
                style={{
                  width: "calc(var(--cv-photo-size) * 0.85)",
                  height: "var(--cv-photo-size)",
                }}
              />
            )}
          </header>

          {metaBadges.length > 0 && (
            <div
              className="cv-avoid-break rounded-xl border p-3"
              style={{
                ...bodyTextStyle,
                backgroundColor: palette.softBg,
                borderColor: palette.softBorder,
              }}
            >
              <p className="font-extrabold uppercase" style={{ color: palette.primary }}>
                {labels.eligibility}
              </p>
              <p className="mt-1 font-medium text-slate-800">{metaBadges.join(" | ")}</p>
            </div>
          )}

          <section style={sectionInnerPadStyle}>
            <h3
              className="border-b border-slate-200 pb-1 font-extrabold uppercase tracking-wider"
              style={{ ...sectionTitleStyle, color: palette.primary }}
            >
              {labels.profile}
            </h3>
            <p className="mt-2 text-slate-700" style={bodyTextStyle}>
              {summary}
            </p>
          </section>

          {skills.length > 0 && (
            <section className="cv-avoid-break" style={sectionInnerPadStyle}>
              <h3
                className="border-b border-slate-200 pb-1 font-extrabold uppercase tracking-wider"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.skills}
              </h3>
              <SkillsListBlock
                skills={skills}
                presentation={
                  initialPlan.skillsPresentation === "pills"
                    ? "grid"
                    : initialPlan.skillsPresentation
                }
                textColorClass="text-slate-800"
                dotColor={palette.primary}
              />
            </section>
          )}

          <section style={sectionInnerPadStyle}>
            <h3
              className="border-b border-slate-200 pb-1 font-extrabold uppercase tracking-wider"
              style={{ ...sectionTitleStyle, color: palette.primary }}
            >
              {labels.experiences}
            </h3>
            <ExperienceListBlock
              experiences={experiences}
              variant="standard"
              primaryColor={palette.primary}
            />
          </section>

          <div
            className={`grid gap-5 ${initialPlan.stackBottomGrid ? "grid-cols-1" : "grid-cols-2"}`}
            style={initialPlan.stackBottomGrid ? { gap: "var(--cv-section-gap)" } : undefined}
          >
            <section className="cv-avoid-break" style={sectionInnerPadStyle}>
              <h3
                className="border-b border-slate-200 pb-1 font-extrabold uppercase tracking-wider"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.education}
              </h3>
              <ul className="mt-2 space-y-1.5 text-slate-700" style={bodyTextStyle}>
                {education.map((edu, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}{" "}
                    {edu.year ? `(${edu.year})` : ""}
                  </li>
                ))}
              </ul>
            </section>

            <section className="cv-avoid-break" style={sectionInnerPadStyle}>
              <h3
                className="border-b border-slate-200 pb-1 font-extrabold uppercase tracking-wider"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.languages}
              </h3>
              <ul className="mt-2 space-y-1.5 text-slate-700" style={bodyTextStyle}>
                {languages.map((l, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{l.name}</strong> : {l.level}
                  </li>
                ))}
              </ul>
              {certifications.length > 0 && (
                <p className="mt-2 text-slate-600" style={smallTextStyle}>
                  <strong>{labels.certifications} :</strong> {certifications.join(" · ")}
                </p>
              )}
            </section>
          </div>
        </div>

        {showReferencesFooter && (
          <p
            className="mt-4 border-t border-slate-100 pt-2 italic text-slate-500"
            style={smallTextStyle}
          >
            {labels.references}
          </p>
        )}
      </div>
    );
  }

  // 7. MODÈLE ÉPURÉ MINIMALISTE (Suisse / Contemporain)
  if (templateId === "epure-suisse") {
    return wrapInResponsivePaperViewport(
      <div
        ref={sheetRef}
        {...sheetDataAttrs}
        style={{
          ...cssVars,
          minHeight: `${sheetMinHeightPx}px`,
          padding: "var(--cv-pad-y) var(--cv-pad-x)",
        }}
        className="cv-print-sheet relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        {renderSheetOverlays()}

        <div
          ref={mainContentRef}
          className="flex flex-col"
          style={{ gap: "var(--cv-section-gap)" }}
        >
          <header
            className="flex items-start justify-between gap-4 border-l-4 pl-4"
            style={{ borderColor: palette.primary }}
          >
            <div>
              <h2
                className="font-display font-extrabold tracking-tight text-slate-900"
                style={{ fontSize: "var(--cv-name-size)", lineHeight: 1.15 }}
              >
                {fullName}
              </h2>
              <p
                className="mt-1 font-bold"
                style={{ color: palette.secondary, fontSize: "var(--cv-headline-size)" }}
              >
                {headline}
              </p>
              <p className="mt-2 text-slate-600" style={smallTextStyle}>
                {location} · {phone} · {email}
              </p>
            </div>
            {showPhoto && photoDataUrl && (
              <img
                src={photoDataUrl}
                alt={fullName}
                className="shrink-0 rounded-full border border-slate-200 object-cover"
                style={{
                  width: "var(--cv-photo-size)",
                  height: "var(--cv-photo-size)",
                }}
              />
            )}
          </header>

          <section style={sectionInnerPadStyle}>
            <h3
              className="font-extrabold uppercase tracking-widest"
              style={{ ...sectionTitleStyle, color: palette.primary }}
            >
              {labels.profile}
            </h3>
            <p className="mt-1.5 text-slate-700" style={bodyTextStyle}>
              {summary}
            </p>
          </section>

          {skills.length > 0 && (
            <section className="cv-avoid-break" style={sectionInnerPadStyle}>
              <h3
                className="font-extrabold uppercase tracking-widest"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.skills}
              </h3>
              <SkillsListBlock
                skills={skills}
                presentation={initialPlan.skillsPresentation}
                pillClassName="rounded-full border font-semibold"
                pillStyle={{
                  backgroundColor: palette.softBg,
                  borderColor: palette.softBorder,
                  color: palette.primary,
                }}
              />
            </section>
          )}

          <section style={sectionInnerPadStyle}>
            <h3
              className="font-extrabold uppercase tracking-widest"
              style={{ ...sectionTitleStyle, color: palette.primary }}
            >
              {labels.experiences}
            </h3>
            <ExperienceListBlock
              experiences={experiences}
              variant="standard"
              primaryColor={palette.primary}
            />
          </section>

          <div
            className={`grid gap-5 border-t border-slate-100 pt-3 ${
              initialPlan.stackBottomGrid ? "grid-cols-1" : "grid-cols-2"
            }`}
            style={initialPlan.stackBottomGrid ? { gap: "var(--cv-section-gap)" } : undefined}
          >
            <section className="cv-avoid-break" style={sectionInnerPadStyle}>
              <h3
                className="font-extrabold uppercase tracking-widest"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.education}
              </h3>
              <ul className="mt-1.5 space-y-1.5 text-slate-700" style={bodyTextStyle}>
                {education.map((edu, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}{" "}
                    {edu.year ? `(${edu.year})` : ""}
                  </li>
                ))}
              </ul>
            </section>
            <section className="cv-avoid-break" style={sectionInnerPadStyle}>
              <h3
                className="font-extrabold uppercase tracking-widest"
                style={{ ...sectionTitleStyle, color: palette.primary }}
              >
                {labels.languages}
              </h3>
              <ul className="mt-1.5 space-y-1.5 text-slate-700" style={bodyTextStyle}>
                {languages.map((l, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{l.name}</strong> : {l.level}
                  </li>
                ))}
              </ul>
              {certifications.length > 0 && (
                <p className="mt-2 text-slate-600" style={smallTextStyle}>
                  <strong>{labels.certifications} :</strong> {certifications.join(" · ")}
                </p>
              )}
            </section>
          </div>
        </div>

        {showReferencesFooter && (
          <p
            className="mt-4 border-t border-slate-100 pt-2 italic text-slate-500"
            style={smallTextStyle}
          >
            {labels.references}
          </p>
        )}
      </div>
    );
  }

  // 8, 9, 10 : MODÈLES ATS STRICTS SANS PHOTO (canadien-ats, usa-ats, uk-anz-standard)
  const isCenteredUs = templateId === "usa-ats";
  const isUkAnz = templateId === "uk-anz-standard";
  const isCanada = templateId === "canadien-ats";

  return wrapInResponsivePaperViewport(
    <div
      ref={sheetRef}
      {...sheetDataAttrs}
      style={{
        ...cssVars,
        minHeight: `${sheetMinHeightPx}px`,
        padding: "var(--cv-pad-y) var(--cv-pad-x)",
      }}
      className="cv-print-sheet relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
    >
      {renderSheetOverlays()}

      <div
        ref={mainContentRef}
        className="flex flex-col"
        style={{ gap: "var(--cv-section-gap)" }}
      >
        <header
          className={`border-b-2 border-slate-900 ${isCenteredUs ? "text-center" : ""}`}
          style={{ paddingBottom: "calc(var(--cv-header-pad-y) * 0.6)" }}
        >
          <h2
            className="font-display font-extrabold uppercase tracking-tight text-slate-950"
            style={{ fontSize: "var(--cv-name-size)", lineHeight: 1.15 }}
          >
            {fullName}
          </h2>
          <p
            className="mt-0.5 font-bold text-[#0F2A4A]"
            style={{ fontSize: "var(--cv-headline-size)" }}
          >
            {headline}
          </p>
          <p className="mt-1.5 text-slate-700" style={smallTextStyle}>
            {location} | {phone} | {email}
          </p>
        </header>

        {metaBadges.length > 0 && (isCanada || isUkAnz) && (
          <div
            className="cv-avoid-break rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-800"
            style={smallTextStyle}
          >
            {metaBadges.join(" | ")}
          </div>
        )}

        <section style={sectionInnerPadStyle}>
          <h3
            className="border-b border-slate-300 pb-0.5 font-extrabold uppercase tracking-wider text-slate-950"
            style={sectionTitleStyle}
          >
            {labels.profile}
          </h3>
          <p className="mt-1.5 text-slate-800" style={bodyTextStyle}>
            {summary}
          </p>
        </section>

        {skills.length > 0 && (
          <section className="cv-avoid-break" style={sectionInnerPadStyle}>
            <h3
              className="border-b border-slate-300 pb-0.5 font-extrabold uppercase tracking-wider text-slate-950"
              style={sectionTitleStyle}
            >
              {labels.skills}
            </h3>
            <SkillsListBlock
              skills={skills}
              presentation={
                initialPlan.skillsPresentation === "pills"
                  ? "grid"
                  : initialPlan.skillsPresentation
              }
              inlineSeparator=" | "
              textColorClass="text-slate-800"
              dotColor="#0F2A4A"
            />
          </section>
        )}

        <section style={sectionInnerPadStyle}>
          <h3
            className="border-b border-slate-300 pb-0.5 font-extrabold uppercase tracking-wider text-slate-950"
            style={sectionTitleStyle}
          >
            {labels.experiences}
          </h3>
          <ExperienceListBlock
            experiences={experiences}
            variant="ats"
            primaryColor="#0F2A4A"
            showWeeklyHours={isCanada}
            fallbackWeeklyHours={programMeta?.weeklyHours}
            bodyColorClass="text-slate-800"
            headingColorClass="text-slate-950"
          />
        </section>

        <section className="cv-avoid-break" style={sectionInnerPadStyle}>
          <h3
            className="border-b border-slate-300 pb-0.5 font-extrabold uppercase tracking-wider text-slate-950"
            style={sectionTitleStyle}
          >
            {labels.education}
          </h3>
          <ul className="mt-1.5 space-y-1.5 text-slate-800" style={bodyTextStyle}>
            {education.map((edu, idx) => (
              <li key={idx}>
                <strong className="text-slate-950">{edu.degree}</strong> | {edu.school}{" "}
                {edu.year ? `(${edu.year})` : ""}
              </li>
            ))}
          </ul>
        </section>

        {(languages.length > 0 || certifications.length > 0) && (
          <div
            className={`grid gap-4 ${initialPlan.stackBottomGrid ? "grid-cols-1" : "grid-cols-2"}`}
            style={initialPlan.stackBottomGrid ? { gap: "var(--cv-section-gap)" } : undefined}
          >
            {languages.length > 0 && (
              <section className="cv-avoid-break" style={sectionInnerPadStyle}>
                <h3
                  className="border-b border-slate-300 pb-0.5 font-extrabold uppercase tracking-wider text-slate-950"
                  style={sectionTitleStyle}
                >
                  {labels.languages}
                </h3>
                <ul className="mt-1.5 space-y-1 text-slate-800" style={bodyTextStyle}>
                  {languages.map((l, idx) => (
                    <li key={idx}>
                      <strong>{l.name}</strong>: {l.level}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {certifications.length > 0 && (
              <section className="cv-avoid-break" style={sectionInnerPadStyle}>
                <h3
                  className="border-b border-slate-300 pb-0.5 font-extrabold uppercase tracking-wider text-slate-950"
                  style={sectionTitleStyle}
                >
                  {labels.certifications}
                </h3>
                <p className="mt-1.5 text-slate-800" style={bodyTextStyle}>
                  {certifications.join(" · ")}
                </p>
              </section>
            )}
          </div>
        )}
      </div>

      {(isUkAnz || showReferencesFooter || standardCountry === "nouvelle-zelande") && (
        <p
          className="mt-4 border-t border-slate-200 pt-2 italic text-slate-600"
          style={smallTextStyle}
        >
          {labels.references}
        </p>
      )}
    </div>
  );
}
