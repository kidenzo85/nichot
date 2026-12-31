"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import {
  AlertTriangle,
  Briefcase,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Globe2,
  Info,
  Lock,
  Maximize2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  User,
  X,
} from "lucide-react";
import { trackClientEvent } from "@/lib/analytics-client";
import type {
  CountryRecord,
  CvAccentColorId,
  CvCountryStandard,
  CvDensityMode,
  CvEducationItem,
  CvExperienceItem,
  CvLanguageCode,
  CvLanguageItem,
  CvMode,
  CvPageCountTarget,
  CvProfileRecord,
  CvProgramMeta,
  CvTemplateId,
  ImmigrationProgramRecord,
  JobRecord,
  PlatformPricingConfig,
} from "@/types/domain";
import { DEFAULT_PLATFORM_PRICING, normalizePricingConfig } from "@/lib/pricing-defaults";
import { isPremiumActionFree } from "@/lib/premium-actions";
import {
  ALL_COUNTRY_STANDARDS,
  buildTailoredCv,
  CV_ACCENT_COLORS,
  CV_PROGRAM_SPECS,
  getAvailableTemplatesForContext,
  getCountryStarterProfile,
  getCvStandardSpecs,
  getSectorAchievementSuggestions,
  resolveCountryStandard,
} from "@/lib/cv-engine";
import { useCurrency } from "./currency-provider";
import { useLocale } from "./locale-provider";
import { verifyCheckoutWithRetry } from "@/lib/checkout-client";
import { PaymentMethodModal, type UnifiedPaymentMethod } from "./payment-method-modal";
import { QuickAuthModal } from "./quick-auth-modal";
import { localizedHref } from "@/lib/i18n/routes";
import { TemplateThumbnail } from "@/components/cv-templates/template-thumbnail";
import { CvSheetRenderer } from "@/components/cv-templates/cv-sheet-renderer";
import {
  CV_SINGLE_MAX_REVISIONS,
  computeCvUnlockFingerprint,
} from "@/lib/cv-fingerprint";
import type { CvPaginationStats } from "@/lib/cv-layout";

interface CvStudioUserSeed {
  fullName: string;
  email: string;
  profession: string;
  targetCountry: string;
  originCountry: string;
  languages: string[];
}

interface CvAccessSeed {
  canExportCv: boolean;
  hasAllAccessPass: boolean;
  cvCredits: number;
  isLoggedIn: boolean;
  isAdmin?: boolean;
  cvExportFree?: boolean;
  unlockedFingerprints?: string[];
}

interface CvStudioClientProps {
  jobs: JobRecord[];
  programs?: ImmigrationProgramRecord[];
  countries?: CountryRecord[];
  initialMode?: CvMode;
  initialStandard: CvCountryStandard;
  initialJobId: string | null;
  initialProgramSlug?: string | null;
  initialProfession?: string | null;
  initialUser?: CvStudioUserSeed | null;
  initialAccess?: CvAccessSeed;
  initialSavedCvs?: CvProfileRecord[];
  initialActiveCvId?: string | null;
  initialReceiptToken?: string | null;
  pricing?: PlatformPricingConfig;
}

const CV_DRAFT_STORAGE_KEY = "nichot-cv-draft-v1";
const CV_ACTIVE_ID_STORAGE_KEY = "nichot-cv-active-id-v1";
const CV_PENDING_CHECKOUT_REF_KEY = "nichot-cv-pending-checkout-ref-v1";

function computeProfileFieldsFingerprint(cv: CvProfileRecord): string {
  return computeCvUnlockFingerprint({
    standardCountry: cv.standardCountry,
    mode: cv.mode,
    templateId: cv.templateId,
    targetJobId: cv.targetJobId,
    targetProgramSlug: cv.targetProgramSlug,
    cvLanguage: cv.cvLanguage,
    fullName: cv.fullName,
    email: cv.email,
    phone: cv.phone,
    location: cv.location,
    headline: cv.headline,
    summary: cv.summary,
    experiences: cv.experiences,
    education: cv.education,
    skills: cv.skills,
    certifications: cv.certifications,
    languages: cv.languages,
    programMeta: cv.programMeta,
  });
}

const ACCENT_KEYS: CvAccentColorId[] = ["navy", "emerald", "royal", "burgundy", "slate"];

const META_FIELD_LABELS: Record<
  keyof CvProgramMeta,
  { frLabel: string; enLabel: string; frPlaceholder: string; enPlaceholder: string }
> = {
  nocCode: {
    frLabel: "Code métier officiel (CNP / FEER / ANZSCO)",
    enLabel: "Official occupation code (NOC / TEER / ANZSCO)",
    frPlaceholder: "Ex : CNP 21232 ou ANZSCO 341111",
    enPlaceholder: "E.g. NOC 21232 or ANZSCO 341111",
  },
  languageTestScore: {
    frLabel: "Test de langue officiel (TEF, IELTS, Goethe, CECRL)",
    enLabel: "Official language test (TEF, IELTS, Goethe, CEFR)",
    frPlaceholder: "Ex : TEF Canada NCLC 8 ou IELTS 6.5",
    enPlaceholder: "E.g. IELTS 6.5 or TEF Canada NCLC 8",
  },
  diplomaEquivalence: {
    frLabel: "Équivalence / Légalisation diplôme (WES, Anabin, MOFAIC)",
    enLabel: "Degree equivalence / attestation (WES, Anabin, MOFAIC)",
    frPlaceholder: "Ex : WES validé, Anabin H+ ou diplôme apostillé",
    enPlaceholder: "E.g. WES ECA completed, Anabin H+, or apostilled",
  },
  workAuthStatus: {
    frLabel: "Statut visa ou autorisation affichée",
    enLabel: "Visa / work authorization note",
    frPlaceholder: "Ex : Éligible Mobilité Francophone (Code C16)",
    enPlaceholder: "E.g. Seeking Skilled Worker Sponsorship (CoS)",
  },
  nationality: {
    frLabel: "Nationalité (utile pour Visa Z Chine / Émirats)",
    enLabel: "Nationality (helpful for China Z-Visa / UAE)",
    frPlaceholder: "Ex : Camerounaise",
    enPlaceholder: "E.g. Cameroonian",
  },
  availability: {
    frLabel: "Disponibilité",
    enLabel: "Availability",
    frPlaceholder: "Ex : Disponible immédiatement",
    enPlaceholder: "E.g. Available immediately",
  },
  drivingLicense: {
    frLabel: "Permis ou habilitation technique",
    enLabel: "Driving license or trade ticket",
    frPlaceholder: "Ex : Permis B international / White Card",
    enPlaceholder: "E.g. International Driver License / White Card",
  },
  weeklyHours: {
    frLabel: "Heures habituelles par semaine (Canada IRCC)",
    enLabel: "Weekly hours (Canada IRCC Express Entry)",
    frPlaceholder: "Ex : 40h / semaine",
    enPlaceholder: "E.g. 40 hrs/week",
  },
};

function resizeImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Image read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format"));
      img.onload = () => {
        const maxSize = 360;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function CvStudioClient({
  jobs,
  programs = [],
  initialMode,
  initialStandard,
  initialJobId,
  initialProgramSlug = null,
  initialProfession = null,
  initialUser = null,
  initialAccess = {
    canExportCv: false,
    hasAllAccessPass: false,
    cvCredits: 0,
    isLoggedIn: false,
    isAdmin: false,
    cvExportFree: false,
    unlockedFingerprints: [],
  },
  initialSavedCvs = [],
  initialActiveCvId = null,
  initialReceiptToken = null,
  pricing = DEFAULT_PLATFORM_PRICING,
}: CvStudioClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const { currency, formatTariff } = useCurrency();
  const safePricing = useMemo(() => normalizePricingConfig(pricing), [pricing]);
  const isCvExportFree =
    Boolean(initialAccess.cvExportFree) ||
    isPremiumActionFree(safePricing, "cv_export");
  const cvSingleTariff = safePricing.products.cv_single;
  const cvProTariff = safePricing.products.cv_pro;
  const monthlyTariff = safePricing.products.monthly_pass;
  const horizonTariff = safePricing.products.horizon_pass;
  const cvSingleLabel = formatTariff(cvSingleTariff.eur, cvSingleTariff.xaf);
  const cvProLabel = formatTariff(cvProTariff.eur, cvProTariff.xaf);
  const monthlyLabel = formatTariff(monthlyTariff.eur, monthlyTariff.xaf);
  const horizonLabel = formatTariff(horizonTariff.eur, horizonTariff.xaf);
  const specsMap = useMemo(() => getCvStandardSpecs(locale), [locale]);

  const initialRestoredCv = useMemo(() => {
    if (initialSavedCvs.length === 0) return null;
    if (initialActiveCvId) {
      const exact = initialSavedCvs.find((c) => c.id === initialActiveCvId);
      if (exact) return exact;
    }
    if (initialReceiptToken || (!initialJobId && !initialProgramSlug)) {
      return initialSavedCvs[0] ?? null;
    }
    return null;
  }, [initialSavedCvs, initialActiveCvId, initialReceiptToken, initialJobId, initialProgramSlug]);

  const safeInitialStandard = resolveCountryStandard(
    initialRestoredCv?.standardCountry ?? initialStandard
  );
  const initialSpec = specsMap[safeInitialStandard];

  const resolvedInitialMode: CvMode =
    initialRestoredCv?.mode ??
    initialMode ??
    (initialProgramSlug ? "program" : initialJobId ? "job" : "free");

  const initialProgramRecord =
    programs.find(
      (p) => p.slug === (initialRestoredCv?.targetProgramSlug ?? initialProgramSlug)
    ) ??
    programs.find((p) => p.countrySlug === safeInitialStandard) ??
    null;

  const starter = getCountryStarterProfile(
    isEn && safeInitialStandard === "canada" ? "usa" : safeInitialStandard
  );
  const initialTemplateCtx = getAvailableTemplatesForContext({
    mode: resolvedInitialMode,
    standardCountry: safeInitialStandard,
    programSlug: resolvedInitialMode === "program" ? initialProgramRecord?.slug : null,
    targetJob: initialJobId ? jobs.find((j) => j.id === initialJobId) ?? null : null,
  });

  const [mode, setMode] = useState<CvMode>(resolvedInitialMode);
  const [standardCountry, setStandardCountry] =
    useState<CvCountryStandard>(safeInitialStandard);
  const [selectedJobId, setSelectedJobId] = useState<string>(
    initialRestoredCv?.targetJobId || initialJobId || ""
  );
  const [jobSearch, setJobSearch] = useState<string>("");
  const [selectedProgramSlug, setSelectedProgramSlug] = useState<string>(
    initialRestoredCv?.targetProgramSlug ||
      initialProgramRecord?.slug ||
      initialProgramSlug ||
      ""
  );

  const [templateId, setTemplateId] = useState<CvTemplateId>(
    initialRestoredCv?.templateId ?? initialTemplateCtx.recommendedTemplateId
  );
  const [accentColor, setAccentColor] = useState<CvAccentColorId>(
    initialRestoredCv?.accentColor ?? "navy"
  );
  const [targetPages, setTargetPages] = useState<CvPageCountTarget>(
    initialRestoredCv?.targetPages ?? 1
  );
  const [density, setDensity] = useState<CvDensityMode>(
    initialRestoredCv?.targetPages === 2 ? "comfortable" : "compact"
  );
  const [layoutStats, setLayoutStats] = useState<CvPaginationStats | null>(null);
  const [cvLanguage, setCvLanguage] = useState<CvLanguageCode>(
    initialRestoredCv?.cvLanguage ??
      (isEn
        ? "en"
        : resolvedInitialMode === "program" &&
            initialProgramRecord &&
            CV_PROGRAM_SPECS[initialProgramRecord.slug]
          ? CV_PROGRAM_SPECS[initialProgramRecord.slug].recommendedLanguage
          : initialSpec.defaultLanguage)
  );
  const [autoOptimize, setAutoOptimize] = useState<boolean>(true);
  const [compareRaw, setCompareRaw] = useState<boolean>(false);

  const [fullName, setFullName] = useState(
    initialRestoredCv
      ? initialRestoredCv.fullName
      : initialUser?.fullName || starter.fullName
  );
  const [email, setEmail] = useState(
    initialRestoredCv ? initialRestoredCv.email : initialUser?.email || starter.email
  );
  const [phone, setPhone] = useState(
    initialRestoredCv ? initialRestoredCv.phone ?? "" : starter.phone
  );
  const [location, setLocation] = useState(
    initialRestoredCv ? initialRestoredCv.location ?? "" : starter.location
  );
  const [headline, setHeadline] = useState(
    initialRestoredCv
      ? initialRestoredCv.headline ?? ""
      : initialProfession?.trim() || initialUser?.profession || starter.headline
  );
  const [summary, setSummary] = useState(
    initialRestoredCv ? initialRestoredCv.summary ?? "" : starter.summary
  );
  const [skillsText, setSkillsText] = useState(
    initialRestoredCv ? (initialRestoredCv.skills ?? []).join(", ") : starter.skillsText
  );
  const [certificationsText, setCertificationsText] = useState(
    initialRestoredCv
      ? (initialRestoredCv.certifications ?? []).join(", ")
      : starter.certificationsText
  );
  const [experiences, setExperiences] = useState<CvExperienceItem[]>(
    initialRestoredCv ? initialRestoredCv.experiences ?? [] : starter.experiences
  );
  const [education, setEducation] = useState<CvEducationItem[]>(
    initialRestoredCv ? initialRestoredCv.education ?? [] : starter.education
  );
  const [languages, setLanguages] = useState<CvLanguageItem[]>(
    initialRestoredCv
      ? initialRestoredCv.languages ?? []
      : initialSpec.defaultLanguagePresets
  );
  const [programMeta, setProgramMeta] = useState<CvProgramMeta>(
    initialRestoredCv ? initialRestoredCv.programMeta ?? {} : starter.programMeta
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [showReferencesFooter, setShowReferencesFooter] = useState<boolean>(
    initialRestoredCv?.showReferencesFooter ?? initialSpec.showReferencesFooter
  );

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [savingToServer, setSavingToServer] = useState(false);
  const [copiedLetter, setCopiedLetter] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"edit" | "preview">("edit");
  const [showSuggestionsDrawer, setShowSuggestionsDrawer] = useState(false);
  const [fullscreenPreview, setFullscreenPreview] = useState(false);

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(initialAccess.isLoggedIn);
  const [accountEmail, setAccountEmail] = useState<string>(initialUser?.email || "");
  const [savedCvs, setSavedCvs] = useState<CvProfileRecord[]>(initialSavedCvs);
  const [activePaidCvId, setActivePaidCvId] = useState<string | null>(
    initialRestoredCv?.id ?? null
  );
  const [receiptToken, setReceiptToken] = useState<string | null>(initialReceiptToken);
  const [showQuickAuthModal, setShowQuickAuthModal] = useState(false);
  const [quickAuthReason, setQuickAuthReason] = useState<string | null>(null);

  const [creditsRemaining, setCreditsRemaining] = useState<number>(initialAccess.cvCredits);
  const [hasAllAccessPass, setHasAllAccessPass] = useState<boolean>(
    initialAccess.hasAllAccessPass
  );
  const [unlockedFingerprints, setUnlockedFingerprints] = useState<string[]>(() => {
    const initialSet = new Set(initialAccess.unlockedFingerprints ?? []);
    for (const cv of initialSavedCvs) {
      if (cv.isPaidExport) {
        if (cv.fingerprint) initialSet.add(cv.fingerprint);
        initialSet.add(computeProfileFieldsFingerprint(cv));
      }
    }
    return Array.from(initialSet);
  });
  const [tamperLocked, setTamperLocked] = useState<boolean>(false);
  const [adminUnlockOverride, setAdminUnlockOverride] = useState<boolean>(false);
  const [visitorTestMode, setVisitorTestMode] = useState<boolean>(false);
  const [isPrintAttemptLocked, setIsPrintAttemptLocked] = useState<boolean>(false);
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  const [showPaymentMethodModal, setShowPaymentMethodModal] = useState(false);
  const [payPlan, setPayPlan] = useState<
    "cv_single" | "cv_pro" | "monthly_pass" | "horizon_pass"
  >("cv_single");
  const [payEmail, setPayEmail] = useState(
    initialRestoredCv?.email || initialUser?.email || ""
  );
  const [payMethod, setPayMethod] = useState<UnifiedPaymentMethod>("mobile_money");
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [verifyingPaymentRef, setVerifyingPaymentRef] = useState<string | null>(null);
  const [pendingCheckoutRef, setPendingCheckoutRef] = useState<string | null>(null);
  const [paymentReturnBanner, setPaymentReturnBanner] = useState<{
    tone: "verifying" | "paid" | "pending" | "error";
    refCode?: string;
    message: string;
  } | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const verificationInFlightRef = useRef<string | null>(null);

  const spec = specsMap[standardCountry];

  const selectedJob = useMemo(
    () => (mode === "job" ? jobs.find((j) => j.id === selectedJobId) ?? null : null),
    [jobs, mode, selectedJobId]
  );

  const selectedProgram = useMemo(
    () =>
      mode === "program"
        ? programs.find((p) => p.slug === selectedProgramSlug) ?? null
        : null,
    [programs, mode, selectedProgramSlug]
  );

  const activeProgramSpec =
    mode === "program" && selectedProgramSlug
      ? CV_PROGRAM_SPECS[selectedProgramSlug]
      : undefined;

  const templateContext = useMemo(
    () =>
      getAvailableTemplatesForContext({
        mode,
        standardCountry,
        programSlug: mode === "program" ? selectedProgramSlug : null,
        targetJob: selectedJob,
      }),
    [mode, standardCountry, selectedProgramSlug, selectedJob]
  );

  const activeTemplateId: CvTemplateId = useMemo(() => {
    if (templateContext.imposed) {
      return templateContext.recommendedTemplateId;
    }
    const allowed = new Set(templateContext.templates.map((t) => t.id));
    return allowed.has(templateId) ? templateId : templateContext.recommendedTemplateId;
  }, [templateContext, templateId]);

  const activeTemplateSpec = useMemo(
    () =>
      templateContext.templates.find((t) => t.id === activeTemplateId) ??
      templateContext.templates[0],
    [templateContext, activeTemplateId]
  );

  const filteredJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter((j) =>
      [j.title, j.company, j.city, j.countrySlug, j.sector]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [jobs, jobSearch]);

  const skills = useMemo(
    () =>
      skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [skillsText]
  );

  const certifications = useMemo(
    () =>
      certificationsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [certificationsText]
  );

  const currentFingerprint = useMemo(
    () =>
      computeCvUnlockFingerprint({
        standardCountry,
        mode,
        templateId: activeTemplateId,
        targetJobId: mode === "job" ? selectedJobId || null : null,
        targetProgramSlug: mode === "program" ? selectedProgramSlug || null : null,
        cvLanguage,
        fullName,
        email,
        phone,
        location,
        headline,
        summary,
        experiences,
        education,
        skills,
        certifications,
        languages,
        programMeta,
      }),
    [
      standardCountry,
      mode,
      activeTemplateId,
      selectedJobId,
      selectedProgramSlug,
      cvLanguage,
      fullName,
      email,
      phone,
      location,
      headline,
      summary,
      experiences,
      education,
      skills,
      certifications,
      languages,
      programMeta,
    ]
  );

  const hasRealUnlock =
    isCvExportFree ||
    hasAllAccessPass ||
    unlockedFingerprints.includes(currentFingerprint);

  const hasValidEntitlementForCurrentCv =
    isCvExportFree ||
    (!visitorTestMode &&
      ((Boolean(initialAccess.isAdmin) && adminUnlockOverride) || hasRealUnlock));

  const isCurrentCvUnlocked = !tamperLocked && hasValidEntitlementForCurrentCv;

  const isLegitimatelyUnlockedRef = useRef(hasValidEntitlementForCurrentCv);
  useLayoutEffect(() => {
    isLegitimatelyUnlockedRef.current = hasValidEntitlementForCurrentCv;
  }, [hasValidEntitlementForCurrentCv]);

  const handleWatermarkTamper = useCallback(() => {
    if (isLegitimatelyUnlockedRef.current) {
      return;
    }
    flushSync(() => {
      setTamperLocked(true);
    });
    setPayError(
      isEn
        ? "Watermark integrity check triggered. Complete payment to unlock a clean PDF export."
        : "Modification détectée sur le filigrane de protection. Effectue le paiement pour débloquer ton export PDF sans filigrane."
    );
    setShowPaywallModal(true);
  }, [isEn]);

  const generated = useMemo(
    () =>
      buildTailoredCv({
        standardCountry,
        mode,
        templateId: activeTemplateId,
        cvLanguage,
        locale,
        autoOptimize: autoOptimize && !compareRaw,
        fullName,
        email,
        phone,
        location,
        headline,
        summary,
        experiences,
        education,
        skills,
        certifications,
        languages,
        programMeta,
        photoDataUrl,
        targetJob: selectedJob,
        targetProgram: selectedProgram,
        targetProgramSlug: mode === "program" ? selectedProgramSlug : null,
      }),
    [
      standardCountry,
      mode,
      activeTemplateId,
      cvLanguage,
      locale,
      autoOptimize,
      compareRaw,
      fullName,
      email,
      phone,
      location,
      headline,
      summary,
      experiences,
      education,
      skills,
      certifications,
      languages,
      programMeta,
      photoDataUrl,
      selectedJob,
      selectedProgram,
      selectedProgramSlug,
    ]
  );

  const achievementSuggestions = useMemo(
    () =>
      getSectorAchievementSuggestions(
        `${headline} ${selectedJob?.sector ?? ""} ${selectedJob?.title ?? ""}`,
        cvLanguage
      ),
    [headline, selectedJob, cvLanguage]
  );

  const syncDefaultLanguagesIfUnedited = (
    prevCountry: CvCountryStandard,
    nextSpec: (typeof specsMap)[CvCountryStandard]
  ) => {
    const prevPresets = specsMap[prevCountry].defaultLanguagePresets;
    if (JSON.stringify(languages) === JSON.stringify(prevPresets)) {
      setLanguages(nextSpec.defaultLanguagePresets);
    }
  };

  const applyCountryChange = (nextCountry: CvCountryStandard, targetMode = mode) => {
    const prevCountry = standardCountry;
    const nextSpec = specsMap[nextCountry];
    setStandardCountry(nextCountry);
    setShowReferencesFooter(nextSpec.showReferencesFooter);
    syncDefaultLanguagesIfUnedited(prevCountry, nextSpec);

    if (!nextSpec.photoAllowed) {
      setPhotoDataUrl(null);
      setPhotoError(null);
    }

    const matchingJob =
      targetMode === "job" &&
      selectedJob &&
      resolveCountryStandard(selectedJob.countrySlug) === nextCountry
        ? selectedJob
        : null;
    if (targetMode === "job" && selectedJob && !matchingJob) {
      setSelectedJobId("");
    }

    const matchingProg =
      programs.find((p) => p.countrySlug === nextCountry) ?? null;
    if (targetMode === "program") {
      setSelectedProgramSlug(matchingProg?.slug ?? "");
    }

    const nextCtx = getAvailableTemplatesForContext({
      mode: targetMode,
      standardCountry: nextCountry,
      programSlug: targetMode === "program" ? matchingProg?.slug : null,
      targetJob: matchingJob,
    });
    setTemplateId(nextCtx.recommendedTemplateId);

    const nextProgSpec =
      targetMode === "program" && matchingProg
        ? CV_PROGRAM_SPECS[matchingProg.slug]
        : undefined;
    setCvLanguage(
      isEn
        ? "en"
        : nextProgSpec
          ? nextProgSpec.recommendedLanguage
          : nextSpec.defaultLanguage
    );
  };

  const handleModeSwitch = (nextMode: CvMode) => {
    setMode(nextMode);
    if (nextMode === "job") {
      const targetJob = jobs.find((j) => j.id === selectedJobId) ?? jobs[0] ?? null;
      if (targetJob && !selectedJobId) {
        setSelectedJobId(targetJob.id);
      }
      if (targetJob) {
        const nextCountry = resolveCountryStandard(targetJob.countrySlug);
        applyCountryChange(nextCountry, "job");
      }
    } else if (nextMode === "program") {
      const matchingProg =
        programs.find((p) => p.slug === selectedProgramSlug) ??
        programs.find((p) => p.countrySlug === standardCountry) ??
        programs[0] ??
        null;
      if (matchingProg) {
        setSelectedProgramSlug(matchingProg.slug);
        const nextCountry = resolveCountryStandard(matchingProg.countrySlug);
        applyCountryChange(nextCountry, "program");
      }
    } else {
      const nextCtx = getAvailableTemplatesForContext({
        mode: "free",
        standardCountry,
      });
      setTemplateId(nextCtx.recommendedTemplateId);
    }
  };

  const handleSelectJob = (jobId: string) => {
    setSelectedJobId(jobId);
    const job = jobs.find((j) => j.id === jobId);
    if (job) {
      const prevCountry = standardCountry;
      const nextCountry = resolveCountryStandard(job.countrySlug);
      setStandardCountry(nextCountry);
      const nextSpec = specsMap[nextCountry];
      setShowReferencesFooter(nextSpec.showReferencesFooter);
      syncDefaultLanguagesIfUnedited(prevCountry, nextSpec);
      if (!nextSpec.photoAllowed) {
        setPhotoDataUrl(null);
      }
      const nextCtx = getAvailableTemplatesForContext({
        mode: "job",
        standardCountry: nextCountry,
        targetJob: job,
      });
      setTemplateId(nextCtx.recommendedTemplateId);
      setCvLanguage(isEn ? "en" : nextSpec.defaultLanguage);
    }
  };

  const handleSelectProgram = (programSlug: string) => {
    setSelectedProgramSlug(programSlug);
    const prog = programs.find((p) => p.slug === programSlug);
    if (prog) {
      const prevCountry = standardCountry;
      const nextCountry = resolveCountryStandard(prog.countrySlug);
      setStandardCountry(nextCountry);
      const nextSpec = specsMap[nextCountry];
      setShowReferencesFooter(nextSpec.showReferencesFooter);
      syncDefaultLanguagesIfUnedited(prevCountry, nextSpec);
      if (!nextSpec.photoAllowed) {
        setPhotoDataUrl(null);
      }
      const nextCtx = getAvailableTemplatesForContext({
        mode: "program",
        standardCountry: nextCountry,
        programSlug: prog.slug,
      });
      setTemplateId(nextCtx.recommendedTemplateId);
      const pSpec = CV_PROGRAM_SPECS[prog.slug];
      setCvLanguage(isEn ? "en" : pSpec ? pSpec.recommendedLanguage : nextSpec.defaultLanguage);
    }
  };

  const handleLoadCountryStarter = () => {
    const preset = getCountryStarterProfile(
      isEn && standardCountry === "canada" ? "usa" : standardCountry
    );
    setFullName(preset.fullName);
    setEmail(preset.email);
    setPhone(preset.phone);
    setLocation(preset.location);
    setHeadline(preset.headline);
    setSummary(preset.summary);
    setSkillsText(preset.skillsText);
    setCertificationsText(preset.certificationsText);
    setExperiences(preset.experiences);
    setEducation(preset.education);
    setLanguages(spec.defaultLanguagePresets);
    setProgramMeta(preset.programMeta);
  };

  const handleResetBlank = () => {
    setFullName("");
    setEmail("");
    setPhone("");
    setLocation("");
    setHeadline("");
    setSummary("");
    setSkillsText("");
    setCertificationsText("");
    setExperiences([
      {
        role: "",
        company: "",
        location: "",
        period: "",
        achievements: [""],
      },
    ]);
    setEducation([
      {
        degree: "",
        school: "",
        year: "",
      },
    ]);
    setLanguages(spec.defaultLanguagePresets);
    setProgramMeta({});
    setPhotoDataUrl(null);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const resized = await resizeImageFileToDataUrl(file);
      setPhotoDataUrl(resized);
    } catch {
      setPhotoError(
        isEn
          ? "Unable to read this image. Please try a JPG or PNG file."
          : "Impossible de lire cette image. Essaie une photo JPG ou PNG."
      );
    } finally {
      if (photoInputRef.current) {
        photoInputRef.current.value = "";
      }
    }
  };

  const handleAddMissingKeyword = (kw: string) => {
    const current = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!current.some((s) => s.toLowerCase() === kw.toLowerCase())) {
      setSkillsText(current.length > 0 ? `${current.join(", ")}, ${kw}` : kw);
    }
  };

  const handleInsertAchievement = (bullet: string) => {
    setExperiences((prev) => {
      if (prev.length === 0) {
        return [
          {
            role: headline || (isEn ? "Primary Role" : "Poste principal"),
            company: isEn ? "Company" : "Entreprise",
            location: location.split(",")[0] || "",
            period: isEn ? "2023 - Present" : "2023 - Présent",
            achievements: [bullet],
          },
        ];
      }
      const next = [...prev];
      const first = next[0];
      const cleanedExisting = first.achievements.filter((a) => a.trim().length > 0);
      if (!cleanedExisting.includes(bullet)) {
        next[0] = { ...first, achievements: [...cleanedExisting, bullet] };
      }
      return next;
    });
  };

  const addExperience = () => {
    setExperiences((prev) => [
      ...prev,
      {
        role: "",
        company: "",
        location: "",
        period: "",
        achievements: [""],
      },
    ]);
  };

  const removeExperience = (idx: number) => {
    setExperiences((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const addEducation = () => {
    setEducation((prev) => [...prev, { degree: "", school: "", year: "" }]);
  };

  const removeEducation = (idx: number) => {
    setEducation((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const addLanguage = () => {
    setLanguages((prev) => [...prev, { name: "", level: "" }]);
  };

  const removeLanguage = (idx: number) => {
    setLanguages((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const buildGeneratePayload = (
    saveAndUnlockExport: boolean,
    overrideFields?: Partial<{
      standardCountry: CvCountryStandard;
      mode: CvMode;
      templateId: CvTemplateId;
      accentColor: CvAccentColorId;
      targetPages: CvPageCountTarget;
      showReferencesFooter: boolean;
      selectedJobId: string;
      selectedProgramSlug: string;
      cvLanguage: CvLanguageCode;
      autoOptimize: boolean;
      fullName: string;
      email: string;
      phone: string;
      location: string;
      headline: string;
      summary: string;
      experiences: CvExperienceItem[];
      education: CvEducationItem[];
      skills: string[];
      certifications: string[];
      languages: CvLanguageItem[];
      programMeta: CvProgramMeta;
    }>
  ) => {
    const activeMode = overrideFields?.mode ?? mode;
    const jobIdVal = overrideFields?.selectedJobId ?? selectedJobId;
    const progSlugVal = overrideFields?.selectedProgramSlug ?? selectedProgramSlug;
    return {
      standardCountry: overrideFields?.standardCountry ?? standardCountry,
      mode: activeMode,
      templateId: overrideFields?.templateId ?? activeTemplateId,
      accentColor: overrideFields?.accentColor ?? accentColor,
      targetPages: overrideFields?.targetPages ?? targetPages,
      showReferencesFooter:
        overrideFields?.showReferencesFooter ?? showReferencesFooter,
      targetJobId: activeMode === "job" ? jobIdVal || null : null,
      targetProgramSlug: activeMode === "program" ? progSlugVal || null : null,
      cvLanguage: overrideFields?.cvLanguage ?? cvLanguage,
      autoOptimize: overrideFields?.autoOptimize ?? autoOptimize,
      fullName: (overrideFields?.fullName ?? fullName) || "Candidat",
      email: (overrideFields?.email ?? email) || "candidat@exemple.com",
      phone: (overrideFields?.phone ?? phone) || "+237 600000000",
      location: (overrideFields?.location ?? location) || "Douala",
      headline: (overrideFields?.headline ?? headline) || "Professionnel",
      summary: (overrideFields?.summary ?? summary) || "Profil professionnel qualifié.",
      experiences: overrideFields?.experiences ?? experiences,
      education: overrideFields?.education ?? education,
      skills: overrideFields?.skills ?? skills,
      certifications: overrideFields?.certifications ?? certifications,
      languages: overrideFields?.languages ?? languages,
      programMeta: overrideFields?.programMeta ?? programMeta,
      cvProfileId: activePaidCvId || undefined,
      receiptToken: receiptToken || undefined,
      saveAndUnlockExport,
      adminBypass: Boolean(
        initialAccess.isAdmin && adminUnlockOverride && !visitorTestMode
      ),
    };
  };

  const applyProfileToForm = useCallback((cv: CvProfileRecord) => {
    setMode(cv.mode ?? "free");
    setStandardCountry(resolveCountryStandard(cv.standardCountry));
    setSelectedJobId(cv.targetJobId || "");
    setSelectedProgramSlug(cv.targetProgramSlug || "");
    if (cv.templateId) setTemplateId(cv.templateId);
    if (cv.accentColor) setAccentColor(cv.accentColor);
    const pages: CvPageCountTarget = cv.targetPages === 2 ? 2 : 1;
    setTargetPages(pages);
    setDensity(pages === 2 ? "comfortable" : "compact");
    if (cv.cvLanguage) setCvLanguage(cv.cvLanguage);
    setFullName(cv.fullName);
    setEmail(cv.email);
    setPhone(cv.phone);
    setLocation(cv.location);
    setHeadline(cv.headline);
    setSummary(cv.summary);
    setSkillsText(cv.skills.join(", "));
    setCertificationsText((cv.certifications ?? []).join(", "));
    setExperiences(cv.experiences);
    setEducation(cv.education);
    setLanguages(cv.languages);
    if (cv.programMeta) setProgramMeta(cv.programMeta);
    if (typeof cv.showReferencesFooter === "boolean") {
      setShowReferencesFooter(cv.showReferencesFooter);
    }
    setActivePaidCvId(cv.id);
    if (!payEmail && cv.email) {
      setPayEmail(cv.email);
    }
    if (cv.isPaidExport) {
      const profileFieldsFp = computeProfileFieldsFingerprint(cv);
      const nextFps = cv.fingerprint ? [cv.fingerprint, profileFieldsFp] : [profileFieldsFp];
      setUnlockedFingerprints((prev) => Array.from(new Set([...prev, ...nextFps])));
      setShowPaywallModal(false);
      setShowPaymentMethodModal(false);
      setTamperLocked(false);
      setVisitorTestMode(false);
    }
    setSavedCvs((prev) => {
      const idx = prev.findIndex((item) => item.id === cv.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = cv;
        return copy;
      }
      return [cv, ...prev];
    });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(CV_ACTIVE_ID_STORAGE_KEY, cv.id);
      } catch {
        // Ignore storage error
      }
    }
  }, [payEmail]);

  const downloadOfficialPdf = async (opts: {
    cvId?: string | null;
    adminDraft?: ReturnType<typeof buildGeneratePayload>;
  }): Promise<boolean> => {
    const isAdminDownload = Boolean(
      initialAccess.isAdmin && adminUnlockOverride && !visitorTestMode
    );
    if (!isAdminDownload && !opts.cvId) {
      return false;
    }

    setSavingToServer(true);
    try {
      const res = await fetch("/api/v1/cv/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isAdminDownload
            ? {
                adminBypass: true,
                includeCoverLetter: true,
                adminDraft: opts.adminDraft ?? buildGeneratePayload(false),
              }
            : {
                cvId: opts.cvId,
                receiptToken: receiptToken || undefined,
                includeCoverLetter: true,
              }
        ),
      });

      if (res.status === 402 || res.status === 403) {
        setCreditsRemaining(0);
        setHasAllAccessPass(false);
        setShowPaywallModal(true);
        return false;
      }
      if (!res.ok) {
        setSavedNotice(
          isEn
            ? "Unable to generate PDF right now."
            : "Impossible de générer le PDF pour le moment."
        );
        return false;
      }

      const blob = await res.blob();
      const safeName = `${(fullName || "cv").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
      if (typeof window !== "undefined" && typeof URL.createObjectURL === "function") {
        const objectUrl = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = safeName;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => {
          if (typeof URL.revokeObjectURL === "function") {
            URL.revokeObjectURL(objectUrl);
          }
        }, 1500);
      }
      trackClientEvent("cv_exported", {
        category: "cv",
        metadata: {
          standardCountry,
          templateId: activeTemplateId,
        },
      });
      setSavedNotice(
        isEn
          ? "Official watermark-free PDF downloaded successfully."
          : "Ton CV PDF officiel sans filigrane vient d'être téléchargé."
      );
      return true;
    } catch {
      setSavedNotice(
        isEn
          ? "Connection error during PDF download."
          : "Erreur de connexion pendant le téléchargement du PDF."
      );
      return false;
    } finally {
      setSavingToServer(false);
    }
  };

  const handleTargetPagesChange = (pages: CvPageCountTarget) => {
    setTargetPages(pages);
    setDensity(pages === 2 ? "comfortable" : "compact");
  };

  const persistDraftForCheckout = () => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        CV_DRAFT_STORAGE_KEY,
        JSON.stringify({
          mode,
          standardCountry,
          selectedJobId,
          selectedProgramSlug,
          templateId: activeTemplateId,
          accentColor,
          targetPages,
          density,
          cvLanguage,
          autoOptimize,
          fullName,
          email,
          phone,
          location,
          headline,
          summary,
          skillsText,
          certificationsText,
          experiences,
          education,
          languages,
          programMeta,
          showReferencesFooter,
        })
      );
    } catch {
      // Ignore storage error
    }
  };

  const executePaidExport = async (
    payloadOverride?: ReturnType<typeof buildGeneratePayload>,
    triggerDownload = true
  ) => {
    setSavedNotice(null);
    setSavingToServer(true);
    const requestPayload = payloadOverride ?? buildGeneratePayload(true);
    const targetFingerprint = computeCvUnlockFingerprint({
      standardCountry: requestPayload.standardCountry,
      mode: requestPayload.mode,
      templateId: requestPayload.templateId,
      targetJobId: requestPayload.targetJobId,
      targetProgramSlug: requestPayload.targetProgramSlug,
      cvLanguage: requestPayload.cvLanguage,
      fullName: requestPayload.fullName,
      email: requestPayload.email,
      phone: requestPayload.phone,
      location: requestPayload.location,
      headline: requestPayload.headline,
      summary: requestPayload.summary,
      experiences: requestPayload.experiences,
      education: requestPayload.education,
      skills: requestPayload.skills,
      certifications: requestPayload.certifications,
      languages: requestPayload.languages,
      programMeta: requestPayload.programMeta,
    });
    try {
      const res = await fetch("/api/v1/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestPayload),
      });
      const payload = await res.json();
      if (res.status === 402 || payload?.error?.code === "PAYMENT_REQUIRED") {
        setCreditsRemaining(0);
        setHasAllAccessPass(false);
        setUnlockedFingerprints((prev) =>
          prev.filter((fp) => fp !== targetFingerprint)
        );
        if (!payEmail && email) {
          setPayEmail(email);
        }
        setPayError(
          payload?.error?.message ||
            null
        );
        setShowPaywallModal(true);
        return false;
      }
      if (payload.success) {
        const resolvedFp =
          typeof payload.data?.unlockedFingerprint === "string" &&
          payload.data.unlockedFingerprint.length > 0
            ? payload.data.unlockedFingerprint
            : targetFingerprint;
        const returnedProfile = payload.data?.profile as CvProfileRecord | undefined;
        const resolvedCvId =
          typeof payload.data?.cvProfileId === "string" && payload.data.cvProfileId.length > 0
            ? payload.data.cvProfileId
            : returnedProfile?.id ?? null;

        flushSync(() => {
          setTamperLocked(false);
          setVisitorTestMode(false);
          setIsPrintAttemptLocked(false);
          if (!payload.data?.usedAdminBypass) {
            setUnlockedFingerprints((prev) =>
              prev.includes(resolvedFp) ? prev : [...prev, resolvedFp]
            );
            if (resolvedCvId) {
              setActivePaidCvId(resolvedCvId);
            }
            if (returnedProfile && returnedProfile.isPaidExport) {
              setSavedCvs((prev) => {
                const idx = prev.findIndex((c) => c.id === returnedProfile.id);
                if (idx >= 0) {
                  const next = [...prev];
                  next[idx] = returnedProfile;
                  return next;
                }
                return [returnedProfile, ...prev];
              });
            }
          }
          if (typeof payload.data?.remainingCredits === "number") {
            setCreditsRemaining(payload.data.remainingCredits);
          }
          if (typeof payload.data?.hasAllAccessPass === "boolean") {
            setHasAllAccessPass(payload.data.hasAllAccessPass);
          }
        });
        if (!payload.data?.usedAdminBypass && resolvedCvId && typeof window !== "undefined") {
          try {
            window.localStorage.setItem(CV_ACTIVE_ID_STORAGE_KEY, resolvedCvId);
          } catch {
            // Ignore storage error
          }
        }
        if (typeof document !== "undefined") {
          document.body.setAttribute("data-cv-export-locked", "false");
        }
        if (triggerDownload) {
          await downloadOfficialPdf({
            cvId: resolvedCvId,
            adminDraft: payload.data?.usedAdminBypass ? requestPayload : undefined,
          });
        } else {
          setSavedNotice(
            isEn
              ? `Resume generated and saved (ATS Score: ${payload.data.analysis.atsScore}%). Ready to download cleanly.`
              : `CV généré, débloqué et sauvegardé (Score ATS : ${payload.data.analysis.atsScore} %). Tu peux le télécharger en PDF sans filigrane.`
          );
        }
        return true;
      }
      setSavedNotice(
        payload.error?.message ||
          (isEn ? "Unable to generate right now." : "Impossible de générer pour l'instant.")
      );
      return false;
    } catch {
      setSavedNotice(
        isEn
          ? "Connection error. Please try again in a moment."
          : "Erreur de connexion. Réessaie dans un instant."
      );
      return false;
    } finally {
      setSavingToServer(false);
    }
  };

  const restoreDraftSnapshotFromStorage = ():
    | ReturnType<typeof buildGeneratePayload>
    | undefined => {
    if (typeof window === "undefined") return undefined;
    try {
      const rawDraft = window.localStorage.getItem(CV_DRAFT_STORAGE_KEY);
      if (!rawDraft) return undefined;
      const d = JSON.parse(rawDraft) as Record<string, unknown>;
      if (typeof d.mode === "string") setMode(d.mode as CvMode);
      if (typeof d.standardCountry === "string") {
        setStandardCountry(d.standardCountry as CvCountryStandard);
      }
      if (typeof d.selectedJobId === "string") setSelectedJobId(d.selectedJobId);
      if (typeof d.selectedProgramSlug === "string") {
        setSelectedProgramSlug(d.selectedProgramSlug);
      }
      if (typeof d.templateId === "string") setTemplateId(d.templateId as CvTemplateId);
      if (typeof d.accentColor === "string") {
        setAccentColor(d.accentColor as CvAccentColorId);
      }
      if (d.targetPages === 1 || d.targetPages === 2) {
        setTargetPages(d.targetPages);
      }
      if (typeof d.density === "string") {
        setDensity(d.density as CvDensityMode);
        if (d.targetPages !== 1 && d.targetPages !== 2) {
          setTargetPages(d.density === "comfortable" ? 2 : 1);
        }
      }
      if (typeof d.cvLanguage === "string") {
        setCvLanguage(d.cvLanguage as CvLanguageCode);
      }
      if (typeof d.autoOptimize === "boolean") setAutoOptimize(d.autoOptimize);
      if (typeof d.fullName === "string") setFullName(d.fullName);
      if (typeof d.email === "string") setEmail(d.email);
      if (typeof d.phone === "string") setPhone(d.phone);
      if (typeof d.location === "string") setLocation(d.location);
      if (typeof d.headline === "string") setHeadline(d.headline);
      if (typeof d.summary === "string") setSummary(d.summary);
      if (typeof d.skillsText === "string") setSkillsText(d.skillsText);
      if (typeof d.certificationsText === "string") {
        setCertificationsText(d.certificationsText);
      }
      if (Array.isArray(d.experiences)) {
        setExperiences(d.experiences as CvExperienceItem[]);
      }
      if (Array.isArray(d.education)) {
        setEducation(d.education as CvEducationItem[]);
      }
      if (Array.isArray(d.languages)) {
        setLanguages(d.languages as CvLanguageItem[]);
      }
      if (d.programMeta && typeof d.programMeta === "object") {
        setProgramMeta(d.programMeta as CvProgramMeta);
      }
      if (typeof d.showReferencesFooter === "boolean") {
        setShowReferencesFooter(d.showReferencesFooter);
      }

      const draftSkills =
        typeof d.skillsText === "string"
          ? d.skillsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : skills;
      const draftCerts =
        typeof d.certificationsText === "string"
          ? d.certificationsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : certifications;

      return buildGeneratePayload(true, {
        mode: (d.mode as CvMode) || mode,
        standardCountry:
          (d.standardCountry as CvCountryStandard) || standardCountry,
        selectedJobId: typeof d.selectedJobId === "string" ? d.selectedJobId : selectedJobId,
        selectedProgramSlug:
          typeof d.selectedProgramSlug === "string"
            ? d.selectedProgramSlug
            : selectedProgramSlug,
        templateId: (d.templateId as CvTemplateId) || activeTemplateId,
        accentColor: (d.accentColor as CvAccentColorId) || accentColor,
        targetPages:
          d.targetPages === 1 || d.targetPages === 2 ? d.targetPages : targetPages,
        cvLanguage: (d.cvLanguage as CvLanguageCode) || cvLanguage,
        autoOptimize:
          typeof d.autoOptimize === "boolean" ? d.autoOptimize : autoOptimize,
        fullName: typeof d.fullName === "string" ? d.fullName : fullName,
        email: typeof d.email === "string" ? d.email : email,
        phone: typeof d.phone === "string" ? d.phone : phone,
        location: typeof d.location === "string" ? d.location : location,
        headline: typeof d.headline === "string" ? d.headline : headline,
        summary: typeof d.summary === "string" ? d.summary : summary,
        experiences: Array.isArray(d.experiences)
          ? (d.experiences as CvExperienceItem[])
          : experiences,
        education: Array.isArray(d.education)
          ? (d.education as CvEducationItem[])
          : education,
        skills: draftSkills,
        certifications: draftCerts,
        languages: Array.isArray(d.languages)
          ? (d.languages as CvLanguageItem[])
          : languages,
        programMeta:
          d.programMeta && typeof d.programMeta === "object"
            ? (d.programMeta as CvProgramMeta)
            : programMeta,
      });
    } catch {
      return undefined;
    }
  };

  const runReturnPaymentVerification = async (
    paymentRef: string,
    opts?: {
      restoredOverride?: ReturnType<typeof buildGeneratePayload>;
      maxAttempts?: number;
      delayMs?: number;
      isStillActive?: () => boolean;
    }
  ) => {
    const cleanRef = paymentRef.trim();
    if (!cleanRef || verificationInFlightRef.current === cleanRef) return;
    verificationInFlightRef.current = cleanRef;
    setPayLoading(false);
    setShowPaymentMethodModal(false);
    setShowPaywallModal(false);
    setPendingCheckoutRef(null);
    setVerifyingPaymentRef(cleanRef);
    setPaymentReturnBanner({
      tone: "verifying",
      refCode: cleanRef,
      message: isEn
        ? `Checking your payment (${cleanRef})...`
        : `Vérification de ton paiement (${cleanRef}) en cours...`,
    });

    try {
      const result = await verifyCheckoutWithRetry(
        cleanRef,
        opts?.maxAttempts ?? 4,
        opts?.delayMs ?? 2000
      );
      if (opts?.isStillActive && !opts.isStillActive()) return;

      if (!result) {
        setPendingCheckoutRef(cleanRef);
        const msg = isEn
          ? "Unable to verify payment right now. Tap Check again in a moment."
          : "Impossible de vérifier ton paiement pour le moment. Appuie sur Vérifier à nouveau dans quelques secondes.";
        setSavedNotice(msg);
        setPaymentReturnBanner({ tone: "pending", refCode: cleanRef, message: msg });
        return;
      }

      if (result.status === "paid" && result.unlocked && result.browserUnlocked !== false) {
        if (typeof window !== "undefined") {
          try {
            window.sessionStorage.removeItem(CV_PENDING_CHECKOUT_REF_KEY);
          } catch {
            // Ignore storage error
          }
        }
        if (result.receiptToken) {
          setReceiptToken(result.receiptToken);
        }
        if (
          result.hasAllAccessPass ||
          result.productType === "monthly_pass" ||
          result.productType === "horizon_pass"
        ) {
          setHasAllAccessPass(true);
        }
        if (typeof result.cvCreditsRemaining === "number") {
          setCreditsRemaining(result.cvCreditsRemaining);
        }
        if (result.boundCvProfile) {
          applyProfileToForm(result.boundCvProfile);
          const msg = isEn
            ? "Payment confirmed! Your clean PDF resume is unlocked and ready to download."
            : "Paiement confirmé ! Ton CV PDF sans filigrane est débloqué et prêt à télécharger.";
          setSavedNotice(msg);
          setPaymentReturnBanner({
            tone: "paid",
            refCode: result.referenceCode,
            message: msg,
          });
          return;
        }
        const ok = await executePaidExport(opts?.restoredOverride, false);
        if (ok) {
          const msg = isEn
            ? "Payment confirmed! Your resume is unlocked and ready to download."
            : "Paiement confirmé ! Ton CV est débloqué et prêt à télécharger.";
          setPaymentReturnBanner({
            tone: "paid",
            refCode: result.referenceCode,
            message: msg,
          });
        } else {
          setPaymentReturnBanner(null);
        }
        return;
      }

      if (result.status === "paid") {
        if (typeof window !== "undefined") {
          try {
            window.sessionStorage.removeItem(CV_PENDING_CHECKOUT_REF_KEY);
          } catch {
            // Ignore storage error
          }
        }
        const msg = isEn
          ? `Payment (${result.referenceCode}) is bound to another browser session or account. Sign in with the purchasing email.`
          : `Ce paiement (${result.referenceCode}) est lié à une autre session ou un autre compte. Connecte-toi avec l'e-mail utilisé lors du paiement.`;
        setSavedNotice(msg);
        setPaymentReturnBanner({
          tone: "error",
          refCode: result.referenceCode,
          message: msg,
        });
        return;
      }

      if (result.status === "pending") {
        setPendingCheckoutRef(result.referenceCode);
        const msg = isEn
          ? `Payment (${result.referenceCode}) is still awaiting operator confirmation. If you already validated it, tap Check again.`
          : `Le paiement (${result.referenceCode}) est encore en attente de confirmation opérateur. Si tu viens de valider le paiement, appuie sur Vérifier à nouveau.`;
        setSavedNotice(msg);
        setPaymentReturnBanner({
          tone: "pending",
          refCode: result.referenceCode,
          message: msg,
        });
        return;
      }

      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.removeItem(CV_PENDING_CHECKOUT_REF_KEY);
        } catch {
          // Ignore storage error
        }
      }
      const msg = isEn
        ? `Payment (${result.referenceCode}) was not completed. You can try again anytime.`
        : `Le paiement (${result.referenceCode}) n'a pas été validé. Tu peux réessayer sans souci.`;
      setSavedNotice(msg);
      setPaymentReturnBanner({
        tone: "error",
        refCode: result.referenceCode,
        message: msg,
      });
    } finally {
      if (verificationInFlightRef.current === cleanRef) {
        verificationInFlightRef.current = null;
      }
      setVerifyingPaymentRef(null);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paymentRef = params.get("payment_ref");
    const paymentCancelled = params.get("payment_cancelled");
    const receiptParam = params.get("receipt");

    if (paymentRef || paymentCancelled || receiptParam) {
      params.delete("payment_ref");
      params.delete("payment_cancelled");
      params.delete("receipt");
      const cleanedQuery = params.toString();
      const cleanedUrl = `${window.location.pathname}${cleanedQuery ? `?${cleanedQuery}` : ""}${window.location.hash}`;
      try {
        window.history.replaceState(null, "", cleanedUrl);
      } catch {
        // Ignore history errors in restricted environments
      }
    }

    if (receiptParam && !paymentRef) {
      void fetch(`/api/v1/checkout/verify?receipt=${encodeURIComponent(receiptParam)}`)
        .then((res) => res.json())
        .then((json) => {
          setReceiptToken(receiptParam);
          if (json?.success && json?.data?.hasAllAccessPass) {
            setHasAllAccessPass(true);
          }
          if (typeof json?.data?.cvCreditsRemaining === "number") {
            setCreditsRemaining(json.data.cvCreditsRemaining);
          }
          if (json?.success && json?.data?.boundCvProfile) {
            applyProfileToForm(json.data.boundCvProfile as CvProfileRecord);
            const msg = isEn
              ? "Paid resume restored from your receipt link and saved on this browser."
              : "Ton CV payé a été restauré depuis ton lien de reçu et enregistré sur ce navigateur.";
            setSavedNotice(msg);
            setPaymentReturnBanner({ tone: "paid", message: msg });
          }
        })
        .catch(() => undefined);
      return;
    }

    let active = true;
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setPayLoading(false);
      setShowPaymentMethodModal(false);
      setShowPaywallModal(false);
      try {
        const storedRef = window.sessionStorage.getItem(CV_PENDING_CHECKOUT_REF_KEY);
        if (storedRef) {
          const restoredOverride = restoreDraftSnapshotFromStorage();
          void runReturnPaymentVerification(storedRef, {
            restoredOverride,
            maxAttempts: 2,
            delayMs: 1200,
            isStillActive: () => active,
          });
        }
      } catch {
        // Ignore storage error
      }
    };
    window.addEventListener("pageshow", handlePageShow);

    if (!paymentRef) {
      if (initialRestoredCv?.id) {
        try {
          window.localStorage.setItem(CV_ACTIVE_ID_STORAGE_KEY, initialRestoredCv.id);
        } catch {
          // Ignore storage error
        }
      }
      try {
        const storedRef = window.sessionStorage.getItem(CV_PENDING_CHECKOUT_REF_KEY);
        if (storedRef) {
          const timer = window.setTimeout(() => {
            if (!active) return;
            const restoredOverride = restoreDraftSnapshotFromStorage();
            void runReturnPaymentVerification(storedRef, {
              restoredOverride,
              maxAttempts: 2,
              delayMs: 1200,
              isStillActive: () => active,
            });
          }, 0);
          return () => {
            active = false;
            window.clearTimeout(timer);
            window.removeEventListener("pageshow", handlePageShow);
          };
        }
      } catch {
        // Ignore storage error
      }
      return () => {
        active = false;
        window.removeEventListener("pageshow", handlePageShow);
      };
    }

    try {
      window.sessionStorage.removeItem(CV_PENDING_CHECKOUT_REF_KEY);
    } catch {
      // Ignore storage error
    }

    const timer = window.setTimeout(() => {
      if (!active) return;
      const restoredOverride = restoreDraftSnapshotFromStorage();
      void runReturnPaymentVerification(paymentRef, {
        restoredOverride,
        isStillActive: () => active,
      });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", handlePageShow);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (typeof document === "undefined") return;
    let active = true;
    let isAdjustingAttr = false;
    document.body.setAttribute(
      "data-cv-export-locked",
      isCurrentCvUnlocked ? "false" : "true"
    );

    if (isCurrentCvUnlocked || typeof MutationObserver === "undefined") {
      return () => {
        active = false;
        document.body.removeAttribute("data-cv-export-locked");
      };
    }

    const observer = new MutationObserver(() => {
      if (!active || isAdjustingAttr) return;
      if (document.body.getAttribute("data-cv-export-locked") !== "true") {
        isAdjustingAttr = true;
        document.body.setAttribute("data-cv-export-locked", "true");
        isAdjustingAttr = false;
        handleWatermarkTamper();
      }
    });
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-cv-export-locked"],
    });

    return () => {
      active = false;
      observer.takeRecords();
      observer.disconnect();
      document.body.removeAttribute("data-cv-export-locked");
    };
  }, [isCurrentCvUnlocked, handleWatermarkTamper]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    // Bloque systématiquement l'impression DOM (Ctrl+P / Menu Imprimer) même après déblocage
    // pour empêcher toute modification DOM dans les outils développeur avant impression.
    const lockPrintOutput = () => {
      flushSync(() => {
        setIsPrintAttemptLocked(true);
      });
      if (!isCurrentCvUnlocked) {
        if (!payEmail && email) {
          setPayEmail(email);
        }
        setPayError(null);
        setShowPaywallModal(true);
      }
    };

    const unlockPrintOutput = () => {
      setIsPrintAttemptLocked(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const lowerKey = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && (lowerKey === "p" || lowerKey === "s")) {
        event.preventDefault();
        event.stopPropagation();
        if (!isCurrentCvUnlocked) {
          if (!payEmail && email) {
            setPayEmail(email);
          }
          setPayError(null);
          setShowPaywallModal(true);
        } else if (lowerKey === "p") {
          setSavedNotice(
            isEn
              ? "Direct browser print is disabled for security. Use the official PDF download button."
              : "L'impression directe du navigateur est désactivée par sécurité. Utilise le bouton Télécharger en PDF officiel."
          );
        }
      }
    };

    const printMediaQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("print")
        : null;
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        lockPrintOutput();
      } else {
        unlockPrintOutput();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("beforeprint", lockPrintOutput);
    window.addEventListener("afterprint", unlockPrintOutput);
    if (printMediaQuery && typeof printMediaQuery.addEventListener === "function") {
      printMediaQuery.addEventListener("change", handleMediaChange);
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("beforeprint", lockPrintOutput);
      window.removeEventListener("afterprint", unlockPrintOutput);
      if (printMediaQuery && typeof printMediaQuery.removeEventListener === "function") {
        printMediaQuery.removeEventListener("change", handleMediaChange);
      }
    };
  }, [isCurrentCvUnlocked, payEmail, email, isEn]);

  const activeSavedProfile = useMemo(
    () => (activePaidCvId ? savedCvs.find((c) => c.id === activePaidCvId) ?? null : null),
    [activePaidCvId, savedCvs]
  );

  const canAttemptMinorRevision = useMemo(() => {
    if (!activeSavedProfile || !activeSavedProfile.isPaidExport || activeSavedProfile.isLocked) {
      return false;
    }
    if ((activeSavedProfile.revisionsUsed ?? 0) >= CV_SINGLE_MAX_REVISIONS) {
      return false;
    }
    const norm = (v: string) => v.trim().replace(/\s+/g, " ").toLowerCase();
    const normPhone = (v: string) => v.replace(/[^\d+]/g, "").trim();
    return (
      norm(fullName) === norm(activeSavedProfile.fullName) &&
      norm(email) === norm(activeSavedProfile.email) &&
      normPhone(phone) === normPhone(activeSavedProfile.phone) &&
      standardCountry === activeSavedProfile.standardCountry
    );
  }, [activeSavedProfile, fullName, email, phone, standardCountry]);

  const handleFinalGenerateAndExport = async () => {
    if (isCurrentCvUnlocked) {
      if (initialAccess.isAdmin && adminUnlockOverride && !visitorTestMode) {
        await downloadOfficialPdf({
          adminDraft: buildGeneratePayload(false),
        });
        return;
      }
      if (
        activePaidCvId &&
        activeSavedProfile &&
        (activeSavedProfile.fingerprint === currentFingerprint ||
          computeProfileFieldsFingerprint(activeSavedProfile) === currentFingerprint)
      ) {
        await downloadOfficialPdf({ cvId: activePaidCvId });
        return;
      }
      await executePaidExport(undefined, true);
      return;
    }

    if (
      visitorTestMode ||
      (!hasAllAccessPass && creditsRemaining <= 0 && !canAttemptMinorRevision)
    ) {
      if (!payEmail && email) {
        setPayEmail(email);
      }
      setPayError(null);
      setShowPaywallModal(true);
      return;
    }

    await executePaidExport(undefined, true);
  };

  const handleOpenPaymentMethodPopup = (e: React.FormEvent) => {
    e.preventDefault();
    setPayError(null);
    const targetEmail = (payEmail || email || "").trim();
    if (targetEmail && !payEmail) {
      setPayEmail(targetEmail);
    }
    setShowPaywallModal(false);
    setShowPaymentMethodModal(true);
  };

  const executePaywallCheckout = async (
    chosenMethod: UnifiedPaymentMethod,
    confirmedEmail: string
  ) => {
    setPayLoading(true);
    setPayError(null);
    persistDraftForCheckout();

    try {
      const basePath = localizedHref("cvStudio", locale);
      const query = new URLSearchParams();
      query.set("standard", standardCountry);
      if (mode === "job" && selectedJobId) query.set("jobId", selectedJobId);
      if (mode === "program" && selectedProgramSlug) {
        query.set("program", selectedProgramSlug);
      }
      const returnPath = `${basePath}?${query.toString()}`;
      const draftPayload = buildGeneratePayload(false);

      const res = await fetch("/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: payPlan,
          productRef: payPlan,
          email: confirmedEmail,
          currency,
          paymentMethod: chosenMethod,
          returnPath,
          locale,
          cvDraft: {
            standardCountry: draftPayload.standardCountry,
            mode: draftPayload.mode,
            templateId: draftPayload.templateId,
            accentColor,
            targetPages,
            density,
            targetJobId: draftPayload.targetJobId,
            targetProgramSlug: draftPayload.targetProgramSlug,
            cvLanguage: draftPayload.cvLanguage,
            autoOptimize: draftPayload.autoOptimize,
            fullName: draftPayload.fullName,
            email: draftPayload.email,
            phone: draftPayload.phone,
            location: draftPayload.location,
            headline: draftPayload.headline,
            summary: draftPayload.summary,
            experiences: draftPayload.experiences,
            education: draftPayload.education,
            skills: draftPayload.skills,
            certifications: draftPayload.certifications,
            languages: draftPayload.languages,
            programMeta: draftPayload.programMeta,
            showReferencesFooter,
          },
        }),
      });
      const json = await res.json();
      if (json.success && json.data?.checkoutUrl) {
        const refCode = json.data?.order?.referenceCode as string | undefined;
        if (typeof window !== "undefined" && refCode) {
          try {
            window.sessionStorage.setItem(CV_PENDING_CHECKOUT_REF_KEY, refCode);
          } catch {
            // Ignore storage error
          }
        }
        setShowPaymentMethodModal(false);
        setShowPaywallModal(false);
        window.location.assign(json.data.checkoutUrl);
        return;
      }
      if (
        json.success &&
        json.data?.unlocked === true &&
        json.data?.order?.status === "paid"
      ) {
        setShowPaymentMethodModal(false);
        setShowPaywallModal(false);
        if (json.data?.receiptToken) {
          setReceiptToken(String(json.data.receiptToken));
        }
        if (payPlan === "monthly_pass" || payPlan === "horizon_pass") {
          setHasAllAccessPass(true);
          setCreditsRemaining(
            (prev) =>
              prev +
              (payPlan === "monthly_pass"
                ? monthlyTariff.creditsGranted
                : horizonTariff.creditsGranted)
          );
        } else if (payPlan === "cv_pro") {
          setCreditsRemaining((prev) => prev + cvProTariff.creditsGranted);
        } else if (!json.data?.boundCvProfile) {
          setCreditsRemaining((prev) => prev + cvSingleTariff.creditsGranted);
        }

        if (json.data?.boundCvProfile) {
          const boundCv = json.data.boundCvProfile as CvProfileRecord;
          applyProfileToForm(boundCv);
          await downloadOfficialPdf({ cvId: boundCv.id });
        } else {
          await executePaidExport(undefined, true);
        }
      } else if (json.success) {
        setPayError(
          isEn
            ? "Payment is awaiting confirmation. Please complete checkout first."
            : "Le paiement est en attente de confirmation. Finalise d'abord le règlement."
        );
      } else {
        setPayError(
          json.error?.message ||
            (isEn ? "Unable to start payment." : "Impossible de démarrer le paiement.")
        );
      }
    } catch {
      setPayError(
        isEn ? "Connection error. Please try again." : "Erreur de connexion. Réessaie."
      );
    } finally {
      setPayLoading(false);
    }
  };

  const handleCopyLetter = async () => {
    if (!isCurrentCvUnlocked) {
      await handleFinalGenerateAndExport();
      return;
    }
    try {
      await navigator.clipboard.writeText(generated.coverLetter);
      setCopiedLetter(true);
      setTimeout(() => setCopiedLetter(false), 2500);
    } catch {
      // Ignoré
    }
  };

  const metaFieldsToRender: (keyof CvProgramMeta)[] = activeProgramSpec
    ? activeProgramSpec.metaFieldsToShow
    : standardCountry === "canada" ||
        standardCountry === "royaume-uni" ||
        standardCountry === "australie" ||
        standardCountry === "nouvelle-zelande"
      ? ["workAuthStatus", "languageTestScore", "nocCode"]
      : standardCountry === "usa" || standardCountry === "irlande"
        ? ["workAuthStatus", "languageTestScore", "availability"]
        : standardCountry === "france" ||
            standardCountry === "allemagne" ||
            standardCountry === "lituanie" ||
            standardCountry === "portugal" ||
            standardCountry === "espagne" ||
            standardCountry === "pays-bas" ||
            standardCountry === "suisse" ||
            standardCountry === "belgique" ||
            standardCountry === "luxembourg"
          ? ["workAuthStatus", "diplomaEquivalence", "availability"]
          : standardCountry === "chine" || standardCountry === "emirats"
            ? ["nationality", "diplomaEquivalence", "availability"]
            : ["availability"];

  return (
    <div
      data-cv-export-locked={isCurrentCvUnlocked ? "false" : "true"}
      className="min-w-0 max-w-full space-y-8"
    >
      {/* Règle d'impression exacte A4 ou Lettre US sans marges parasites */}
      <style>{`@media print { @page { size: ${
        spec.pageSize === "A4" ? "A4" : "letter"
      } portrait; margin: 0; } }`}</style>

      {initialAccess.isAdmin && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-300 bg-slate-100/80 px-4 py-3 text-xs text-[#0F2A4A]">
          <div className="flex items-center gap-2 font-bold">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F2A4A]" aria-hidden="true" />
            <span>
              {isCurrentCvUnlocked
                ? isEn
                  ? "Admin Mode: clean PDF export manually unlocked."
                  : "Mode Admin : export PDF sans filigrane activé manuellement."
                : isEn
                  ? "Admin Mode: visitor watermark & payment lock active by default."
                  : "Mode Admin : aperçu client filigrané et paiement requis par défaut."}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isCurrentCvUnlocked ? (
              <button
                type="button"
                onClick={() => {
                  setAdminUnlockOverride(false);
                  setVisitorTestMode(true);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-[#0F2A4A] hover:bg-slate-50"
              >
                {isEn
                  ? "Test in visitor mode (watermark)"
                  : "Tester en mode visiteur (filigrane)"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTamperLocked(false);
                  setVisitorTestMode(false);
                  setAdminUnlockOverride(true);
                  setShowPaywallModal(false);
                  setShowPaymentMethodModal(false);
                }}
                className="rounded-xl bg-[#0F2A4A] px-3 py-1.5 font-bold text-white hover:bg-[#1E3A5F]"
              >
                {isEn
                  ? "Enable Admin unlock (no payment)"
                  : "Activer déblocage Admin (sans paiement)"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Barre de praticité : accès sans compte (sauvegardé localement + serveur) ou connexion optionnelle */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-700">
          <User className="h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
          {isLoggedIn ? (
            <span className="font-bold text-[#0F2A4A]">
              {isEn
                ? `Signed in (${accountEmail || email}) · Resumes & credits synced across devices`
                : `Connecté (${accountEmail || email}) · CV et crédits synchronisés sur tous tes appareils`}
            </span>
          ) : (
            <span>
              {isEn
                ? "No account required: unlocked resumes remain saved in this browser across reloads."
                : "Achat sans compte activé : tes CV débloqués restent enregistrés sur ce navigateur après rafraîchissement."}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isLoggedIn && (
            <button
              type="button"
              onClick={() => {
                setQuickAuthReason(null);
                setShowQuickAuthModal(true);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#0F2A4A]/20 bg-[#FAF9F6] px-3 py-1.5 font-extrabold text-[#0F2A4A] hover:bg-slate-100"
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isEn
                  ? "Sign in / Create account (optional)"
                  : "Me connecter / Créer un compte (optionnel)"}
              </span>
            </button>
          )}
        </div>
      </div>

      {paymentReturnBanner && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-xs shadow-xs ${
            paymentReturnBanner.tone === "paid"
              ? "border-emerald-300 bg-emerald-50 text-emerald-950"
              : paymentReturnBanner.tone === "pending"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : paymentReturnBanner.tone === "error"
                  ? "border-red-300 bg-red-50 text-red-900"
                  : "border-teal-300 bg-teal-50 text-[#0F2A4A]"
          }`}
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="font-extrabold">{paymentReturnBanner.message}</p>
            {paymentReturnBanner.refCode && (
              <p className="text-[11px] opacity-85">
                {isEn ? "Reference:" : "Référence :"} {paymentReturnBanner.refCode}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {paymentReturnBanner.tone === "paid" && isCurrentCvUnlocked && (
              <>
                <button
                  type="button"
                  onClick={() => void handleFinalGenerateAndExport()}
                  disabled={savingToServer}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 py-2 font-extrabold text-white hover:bg-[#0F766E] disabled:opacity-60"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{isEn ? "Download clean PDF" : "Télécharger en PDF"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobilePanel("preview")}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-emerald-300 bg-white px-3 py-2 font-bold text-[#0F2A4A] hover:bg-emerald-100 lg:hidden"
                >
                  {isEn ? "View preview" : "Voir l'aperçu"}
                </button>
              </>
            )}
            {paymentReturnBanner.tone === "pending" && pendingCheckoutRef && (
              <>
                <button
                  type="button"
                  onClick={() => void runReturnPaymentVerification(pendingCheckoutRef)}
                  disabled={Boolean(verifyingPaymentRef)}
                  className="inline-flex min-h-[40px] items-center rounded-xl bg-[#0F2A4A] px-3.5 py-2 font-extrabold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
                >
                  {isEn ? "Check again" : "Vérifier à nouveau"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      try {
                        window.sessionStorage.removeItem(CV_PENDING_CHECKOUT_REF_KEY);
                      } catch {
                        // Ignore storage error
                      }
                    }
                    setPendingCheckoutRef(null);
                    setPaymentReturnBanner(null);
                    setShowPaywallModal(true);
                  }}
                  className="inline-flex min-h-[40px] items-center rounded-xl border border-amber-300 bg-white px-3 py-2 font-bold text-amber-950 hover:bg-amber-100"
                >
                  {isEn ? "Retry payment" : "Changer de moyen"}
                </button>
              </>
            )}
            {paymentReturnBanner.tone !== "verifying" && (
              <button
                type="button"
                onClick={() => setPaymentReturnBanner(null)}
                aria-label={isEn ? "Dismiss" : "Fermer"}
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-black/10 bg-white/70 text-slate-700 hover:bg-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {savedCvs.length > 0 && (
        <div className="no-print space-y-2 rounded-2xl border border-teal-200 bg-teal-50/50 px-4 py-3 text-xs">
          <p className="font-extrabold text-[#0F2A4A]">
            {isEn
              ? `My unlocked & saved resumes (${savedCvs.length})`
              : `Mes CV débloqués et sauvegardés (${savedCvs.length})`}
          </p>
          <div className="flex flex-wrap gap-2">
            {savedCvs.map((cv) => {
              const isSelected = activePaidCvId === cv.id;
              return (
                <div
                  key={cv.id}
                  className={`flex flex-wrap items-center gap-2 rounded-xl border px-3 py-1.5 ${
                    isSelected
                      ? "border-[#0D9488] bg-white shadow-2xs"
                      : "border-slate-200 bg-white/80"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => applyProfileToForm(cv)}
                    className="font-bold text-[#0F2A4A] hover:text-[#0D9488]"
                  >
                    {cv.fullName || (isEn ? "Saved CV" : "CV enregistré")}
                    {cv.standardCountry ? ` · ${cv.standardCountry.toUpperCase()}` : ""}
                    {isSelected ? (isEn ? " (active)" : " (actif)") : ""}
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadOfficialPdf({ cvId: cv.id })}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0D9488] px-2.5 py-1 font-extrabold text-white hover:bg-[#0F766E]"
                  >
                    <Download className="h-3 w-3" aria-hidden="true" />
                    <span>PDF</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ÉTAPE 1 & 2 : Choix du mode, Pays / Offre / Programme & Modèles */}
      <section className="no-print min-w-0 max-w-full space-y-6 overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-7">
        {/* Choix du parcours */}
        <div>
          <p className="text-sm font-bold text-[#0F2A4A]">
            {isEn
              ? "1. How do you want to build your resume today?"
              : "1. Comment veux-tu créer ton CV aujourd'hui ?"}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => handleModeSwitch("free")}
              className={`flex min-h-[64px] items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                mode === "free"
                  ? "border-[#0F2A4A] bg-[#0F2A4A] text-white shadow-sm"
                  : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
              }`}
            >
              <FileText className="h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <span className="block text-sm font-extrabold">
                  {isEn ? "Build a free-style resume" : "Créer un CV libre"}
                </span>
                <span
                  className={`block text-xs ${
                    mode === "free" ? "text-slate-200" : "text-slate-500"
                  }`}
                >
                  {isEn ? "Modern templates of your choice" : "Modèles modernes au choix"}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch("job")}
              className={`flex min-h-[64px] items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                mode === "job"
                  ? "border-[#0D9488] bg-[#0D9488] text-white shadow-sm"
                  : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
              }`}
            >
              <Briefcase className="h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <span className="block text-sm font-extrabold">
                  {isEn ? "Resume for a job offer" : "CV pour une offre"}
                </span>
                <span
                  className={`block text-xs ${
                    mode === "job" ? "text-teal-50" : "text-slate-500"
                  }`}
                >
                  {isEn ? "Matched to a live posting" : "Aligné sur une annonce précise"}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch("program")}
              className={`flex min-h-[64px] items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                mode === "program"
                  ? "border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm"
                  : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
              }`}
            >
              <Globe2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <span className="block text-sm font-extrabold">
                  {isEn ? "Resume for a visa program" : "CV pour un programme"}
                </span>
                <span
                  className={`block text-xs ${
                    mode === "program" ? "text-blue-100" : "text-slate-500"
                  }`}
                >
                  {isEn ? "Official country / visa template" : "Modèle officiel du visa / pays"}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Sélecteur des 16 Pays */}
        <div className="border-t border-slate-100 pt-5">
          <p className="text-sm font-bold text-[#0F2A4A]">
            {isEn
              ? `2. Choose your destination country (${ALL_COUNTRY_STANDARDS.length} countries):`
              : `2. Choisis le pays de destination (${ALL_COUNTRY_STANDARDS.length} pays) :`}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {ALL_COUNTRY_STANDARDS.map((key) => {
              const s = specsMap[key];
              const active = standardCountry === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyCountryChange(key)}
                  className={`flex min-h-[50px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold transition ${
                    active
                      ? "border-[#0F2A4A] bg-[#0F2A4A] text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  <span className="text-base" aria-hidden="true">
                    {s.flag}
                  </span>
                  <span className="truncate">{s.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sélecteur contextuel Offre ou Programme */}
        {mode === "job" && (
          <div className="grid gap-4 rounded-2xl border border-teal-200 bg-teal-50/40 p-4 md:grid-cols-12">
            <div className="space-y-2 md:col-span-7">
              <label
                htmlFor="target-job-select"
                className="block text-sm font-bold text-[#0F2A4A]"
              >
                {isEn
                  ? "Select a job opening to target:"
                  : "Choisis l'offre d'emploi à cibler :"}
              </label>
              <input
                type="search"
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                placeholder={
                  isEn
                    ? "Filter by role, city, or country (e.g. Accountant, Canada, Gabon...)"
                    : "Filtrer par métier, ville ou pays (ex: Comptable, Canada, Gabon...)"
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm"
              />
              <select
                id="target-job-select"
                value={selectedJobId}
                onChange={(e) => handleSelectJob(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold"
              >
                <option value="">
                  {isEn ? "-- Select a job opening --" : "-- Sélectionner une offre --"}
                </option>
                {filteredJobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title} - {job.company} ({job.countrySlug.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col justify-center md:col-span-5">
              {selectedJob ? (
                <div className="rounded-xl border border-teal-200 bg-white p-3.5 text-xs text-slate-700">
                  <p className="font-bold text-[#0F2A4A]">{selectedJob.title}</p>
                  <p className="mt-1">
                    {selectedJob.company} · {selectedJob.city}
                  </p>
                  <p className="mt-1 font-semibold text-[#0F766E]">
                    {selectedJob.visaSponsorship
                      ? isEn
                        ? "International role with visa sponsorship"
                        : "Offre internationale avec parrainage visa"
                      : isEn
                        ? "Local role · Modern layouts unlocked"
                        : "Recrutement local · Modèles design autorisés"}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-600">
                  {isEn
                    ? "Pick an opening on the left to tailor your keywords, headline, and cover letter automatically."
                    : "Sélectionne une annonce ci-contre pour adapter automatiquement tes mots-clés, ton titre et ta lettre."}
                </div>
              )}
            </div>
          </div>
        )}

        {mode === "program" && (
          <div className="grid gap-4 rounded-2xl border border-blue-200 bg-blue-50/40 p-4 md:grid-cols-12">
            <div className="space-y-2 md:col-span-6">
              <label
                htmlFor="target-program-select"
                className="block text-sm font-bold text-[#0F2A4A]"
              >
                {isEn
                  ? "Target immigration or work visa program:"
                  : "Programme d'immigration ou visa visé :"}
              </label>
              <select
                id="target-program-select"
                value={selectedProgramSlug}
                onChange={(e) => handleSelectProgram(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold"
              >
                <option value="">
                  {isEn ? "-- Choose an official program --" : "-- Choisir un programme officiel --"}
                </option>
                {programs.map((prog) => (
                  <option key={prog.slug} value={prog.slug}>
                    {prog.name} ({prog.countrySlug.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-6">
              {activeProgramSpec ? (
                <div className="rounded-xl border border-blue-200 bg-white p-3.5 text-xs text-slate-700">
                  <p className="font-bold text-[#0F2A4A]">{activeProgramSpec.badgeLabel}</p>
                  <ul className="mt-1.5 space-y-1">
                    {activeProgramSpec.officialRequirements.map((req) => (
                      <li key={req}>• {req}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-600">
                  {spec.flag} {spec.label}: {spec.photoGuidance}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Galerie Visuelle des Modèles & Réglages simples */}
        <div className="border-t border-slate-100 pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#0F2A4A]">
                {isEn
                  ? `3. Resume template & layout (${spec.pageSize} · ${spec.maxPages})`
                  : `3. Modèle de CV & présentation (${spec.pageSize} · ${spec.maxPages})`}
              </p>
              <p className="text-xs text-slate-600">{spec.photoGuidance}</p>
            </div>

            {/* Langue & Densité */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                {(["fr", "en"] as CvLanguageCode[]).map((lCode) => (
                  <button
                    key={lCode}
                    type="button"
                    onClick={() => setCvLanguage(lCode)}
                    className={`min-h-[38px] rounded-lg px-3 text-xs font-bold transition ${
                      cvLanguage === lCode
                        ? "bg-[#0F2A4A] text-white"
                        : "text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {lCode === "fr" ? "Français" : "English"}
                  </button>
                ))}
              </div>

              <div
                className="grid w-full grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1 sm:inline-flex sm:w-auto"
                role="group"
                aria-label={isEn ? "Number of pages" : "Nombre de pages du CV"}
              >
                <button
                  type="button"
                  onClick={() => handleTargetPagesChange(1)}
                  className={`min-h-[38px] rounded-lg px-2.5 text-center text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                    targetPages === 1
                      ? "bg-[#0D9488] text-white"
                      : "text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {isEn ? "1 page (Full ≥ 90%)" : "1 page (Pleine ≥ 90 %)"}
                </button>
                <button
                  type="button"
                  onClick={() => handleTargetPagesChange(2)}
                  className={`min-h-[38px] rounded-lg px-2.5 text-center text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                    targetPages === 2
                      ? "bg-[#0D9488] text-white"
                      : "text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {isEn ? "2 pages (Spaced ≥ 90%)" : "2 pages (Aérées ≥ 90 %)"}
                </button>
              </div>
            </div>
          </div>

          {templateContext.imposed && templateContext.lockReason && (
            <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <p className="font-extrabold">
                  {isEn
                    ? `Official template enforced: ${activeTemplateSpec?.name}`
                    : `Modèle officiel imposé : ${activeTemplateSpec?.name}`}
                </p>
                <p className="mt-0.5">{templateContext.lockReason}</p>
              </div>
            </div>
          )}

          {/* Grille des modèles avec miniatures visuelles */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {templateContext.templates.map((tpl) => {
              const isSelected = activeTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplateId(tpl.id)}
                  className={`flex flex-col rounded-2xl border p-2.5 text-left transition ${
                    isSelected
                      ? "border-[#0F2A4A] bg-slate-50 ring-2 ring-[#0F2A4A]"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <div className="mx-auto w-20 sm:w-24">
                    <TemplateThumbnail template={tpl} accentColor={accentColor} />
                  </div>
                  <div className="mt-2.5 flex-1">
                    <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#0F2A4A]">
                      {tpl.badge}
                    </span>
                    <p className="mt-1 text-xs font-extrabold text-[#0F2A4A]">{tpl.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">
                      {tpl.tagline}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Couleurs d'accent */}
          {activeTemplateSpec?.supportsAccentColor && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-700">
                {isEn ? "Accent color:" : "Couleur du CV :"}
              </span>
              {ACCENT_KEYS.map((colorKey) => {
                const pal = CV_ACCENT_COLORS[colorKey];
                const active = accentColor === colorKey;
                return (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() => setAccentColor(colorKey)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-white/50"
                      style={{ backgroundColor: pal.primary }}
                      aria-hidden="true"
                    />
                    <span>{pal.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Onglets rapides sur mobile (< lg) */}
      <div className="no-print sticky top-[92px] z-30 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-sm backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePanel("edit")}
          className={`min-h-[48px] rounded-xl px-3 py-2 text-xs font-extrabold transition ${
            mobilePanel === "edit"
              ? "bg-[#0F2A4A] text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          {isEn ? "1. Template & Info" : "1. Modèle & Infos"}
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel("preview")}
          className={`min-h-[48px] rounded-xl px-3 py-2 text-xs font-extrabold transition ${
            mobilePanel === "preview"
              ? "bg-[#0D9488] text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          {isEn
            ? `2. Preview PDF (${generated.atsScore}%)`
            : `2. Voir mon CV (${generated.atsScore}%)`}
        </button>
      </div>

      {/* Grille éditeur + Aperçu temps réel */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Colonne Formulaire */}
        <section
          className={`no-print min-w-0 max-w-full space-y-5 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 lg:col-span-5 lg:block ${
            mobilePanel === "edit" ? "block" : "hidden"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-extrabold text-[#0F2A4A]">
              {isEn ? "Your details" : "Tes informations"}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={handleLoadCountryStarter}
                className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0F2A4A] hover:bg-slate-100"
              >
                {isEn ? `Sample ${spec.shortLabel}` : `Exemple ${spec.shortLabel}`}
              </button>
              <button
                type="button"
                onClick={handleResetBlank}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? "Start blank" : "Partir de zéro"}</span>
              </button>
            </div>
          </div>

          {/* Interrupteur amélioration rédactionnelle */}
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5">
            <div>
              <span className="block text-xs font-extrabold text-[#0F2A4A]">
                {isEn ? "Automatically polish my writing" : "Améliorer mes textes automatiquement"}
              </span>
              <span className="block text-[11px] text-slate-600">
                {isEn
                  ? "Fixes typos, splits comma-separated duties into clear bullets, and sharpens your headline without inventing facts."
                  : "Corrige les fautes, découpe les tâches en puces et ajuste le titre sans rien inventer."}
              </span>
            </div>
            <input
              type="checkbox"
              checked={autoOptimize}
              onChange={(e) => {
                setAutoOptimize(e.target.checked);
                setCompareRaw(false);
              }}
              className="h-5 w-5 shrink-0 accent-[#0D9488]"
            />
          </label>

          {/* Photo professionnelle (autorisée ou strictement bloquée) */}
          {spec.photoAllowed && activeTemplateSpec?.supportsPhoto ? (
            <div className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {photoDataUrl ? (
                    <img
                      src={photoDataUrl}
                      alt={isEn ? "Resume headshot preview" : "Aperçu photo CV"}
                      className="h-14 w-14 rounded-xl border border-slate-300 object-cover"
                    />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#0F2A4A] shadow-2xs">
                      <Camera className="h-5 w-5" aria-hidden="true" />
                    </span>
                  )}
                  <div>
                    <p className="text-xs font-bold text-[#0F2A4A]">
                      {isEn ? "Professional photo (optional)" : "Photo professionnelle (facultative)"}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {photoDataUrl
                        ? isEn
                          ? "Photo ready for PDF export."
                          : "Photo prête pour le PDF."
                        : isEn
                          ? "If skipped, no empty box will print."
                          : "Si tu n'en ajoutes pas, aucun cadre vide ne sera imprimé."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                    aria-label={isEn ? "Add my photo" : "Ajouter ma photo"}
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1E3A5F]"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {photoDataUrl
                        ? isEn
                          ? "Change photo"
                          : "Changer la photo"
                        : isEn
                          ? "Add my photo"
                          : "Ajouter ma photo"}
                    </span>
                  </button>
                  {photoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setPhotoDataUrl(null)}
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {isEn ? "Remove photo" : "Retirer la photo"}
                    </button>
                  )}
                </div>
              </div>
              {photoError && <p className="mt-2 text-xs font-bold text-red-700">{photoError}</p>}
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <p>
                {isEn ? (
                  <>
                    <strong>Photo blocked automatically:</strong> strictly no photo allowed in{" "}
                    {spec.shortLabel} so your application is not rejected.
                  </>
                ) : (
                  <>
                    <strong>Photo bloquée automatiquement :</strong> obligatoire sans photo pour{" "}
                    {spec.shortLabel} afin d&apos;éviter le rejet de ta candidature.
                  </>
                )}
              </p>
            </div>
          )}

          {/* Coordonnées de base */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {isEn ? "Full name" : "Nom complet"}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex : Brice Martial Foming"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {isEn ? "Phone" : "Téléphone"}
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ex : +237 690 12 34 56"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {isEn ? "Email" : "E-mail"}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@exemple.com"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {isEn ? "City & Country" : "Ville & Pays"}
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={isEn ? "E.g. Douala, Cameroon" : "Ex : Yaoundé, Cameroun"}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {isEn ? "Target job title" : "Titre du poste recherché"}
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder={
                isEn
                  ? "E.g. Senior Accountant, Nurse, Full-Stack Developer..."
                  : "Ex : Comptable Confirmé, Infirmier, Développeur..."
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {isEn ? "Short summary" : "Présentation courte"}
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={
                isEn
                  ? "Summarize your experience, core strengths, and goal..."
                  : "Résume ton expérience, tes domaines clés et ton objectif..."
              }
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {isEn
                ? "Core skills (comma-separated)"
                : "Compétences clés (séparées par une virgule)"}
            </label>
            <textarea
              rows={2}
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Ex : Traitement comptable, SYSCOHADA, Sage Saari, États financiers"
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {isEn
                ? "Certifications, tools or licences (comma-separated)"
                : "Certifications, logiciels ou permis (séparés par une virgule)"}
            </label>
            <input
              type="text"
              value={certificationsText}
              onChange={(e) => setCertificationsText(e.target.value)}
              placeholder="Ex : Sage Saari, Excel avancé, Permis B"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>

          {/* Bloc Infos Pays / Programme */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4">
            <p className="text-xs font-extrabold uppercase text-[#0F2A4A]">
              {isEn ? `Useful details for ${spec.shortLabel}` : `Infos utiles pour ${spec.shortLabel}`}
              {activeProgramSpec ? ` (${activeProgramSpec.badgeLabel})` : ""}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {metaFieldsToRender.map((fieldKey) => {
                const cfg = META_FIELD_LABELS[fieldKey];
                return (
                  <div key={fieldKey}>
                    <label className="mb-1 block text-[11px] font-bold text-slate-700">
                      {isEn ? cfg.enLabel : cfg.frLabel}
                    </label>
                    <input
                      type="text"
                      value={programMeta[fieldKey] || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setProgramMeta((prev) => ({ ...prev, [fieldKey]: val }));
                      }}
                      placeholder={isEn ? cfg.enPlaceholder : cfg.frPlaceholder}
                      className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Expériences professionnelles */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#0F2A4A]">
                {isEn ? "Work experience" : "Expériences professionnelles"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowSuggestionsDrawer((v) => !v)}
                  className="min-h-[40px] rounded-xl border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-bold text-[#0F766E] hover:bg-teal-100"
                >
                  {showSuggestionsDrawer
                    ? isEn
                      ? "Hide examples"
                      : "Masquer les exemples"
                    : isEn
                      ? "Bullet examples"
                      : "Exemples de phrases"}
                </button>
                <button
                  type="button"
                  onClick={addExperience}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0F2A4A] hover:bg-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? "Add role" : "Ajouter un poste"}</span>
                </button>
              </div>
            </div>

            {showSuggestionsDrawer && (
              <div className="space-y-2 rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5">
                <p className="text-xs font-bold text-[#0F2A4A]">
                  {isEn
                    ? "Tap a bullet to add it to your latest role:"
                    : "Touche une phrase pour l'ajouter à ton poste le plus récent :"}
                </p>
                {achievementSuggestions.map((group) => (
                  <div key={group.sectorLabel} className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase text-[#0F766E]">
                      {group.sectorLabel}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {group.bullets.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => handleInsertAchievement(b)}
                          className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-left text-xs text-slate-800 hover:border-[#0D9488]"
                        >
                          + {b}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {experiences.map((exp, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#0F2A4A]">
                    {isEn ? `Role #${idx + 1}` : `Poste #${idx + 1}`}
                  </span>
                  {experiences.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeExperience(idx)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isEn ? "Remove" : "Supprimer"}</span>
                    </button>
                  )}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExperiences((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, role: val } : item))
                      );
                    }}
                    placeholder={isEn ? "Job title" : "Intitulé du poste"}
                    className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExperiences((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, company: val } : item))
                      );
                    }}
                    placeholder={isEn ? "Company" : "Entreprise"}
                    className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={exp.location}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExperiences((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, location: val } : item))
                      );
                    }}
                    placeholder={isEn ? "City" : "Ville"}
                    className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={exp.period}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExperiences((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, period: val } : item))
                      );
                    }}
                    placeholder={isEn ? `Dates (${spec.dateNotice})` : `Période (${spec.dateNotice})`}
                    className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  />
                </div>

                {standardCountry === "canada" && (
                  <input
                    type="text"
                    value={exp.weeklyHours || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExperiences((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, weeklyHours: val } : item
                        )
                      );
                    }}
                    placeholder={
                      isEn
                        ? "Hours / week (e.g. 40 hrs/week for IRCC Express Entry)"
                        : "Heures / semaine (ex : 40h / semaine pour Entrée Express)"
                    }
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                )}

                <textarea
                  rows={3}
                  value={exp.achievements.join("\n")}
                  onChange={(e) => {
                    const lines = e.target.value.split("\n");
                    setExperiences((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, achievements: lines } : item
                      )
                    );
                  }}
                  placeholder={
                    isEn
                      ? "Describe key duties and results (one per line or comma-separated)"
                      : "Décris tes missions et résultats (1 par ligne, ou séparés par des virgules)"
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
                />
              </div>
            ))}
          </div>

          {/* Formations */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#0F2A4A]">
                {isEn ? "Education & Degrees" : "Formations & Diplômes"}
              </p>
              <button
                type="button"
                onClick={addEducation}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0F2A4A] hover:bg-slate-200"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? "Add degree" : "Ajouter un diplôme"}</span>
              </button>
            </div>

            {education.map((edu, idx) => (
              <div key={idx} className="space-y-2 rounded-xl border border-slate-200 bg-[#FAF9F6] p-3">
                <div className="grid gap-2 sm:grid-cols-6">
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEducation((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, degree: val } : item))
                      );
                    }}
                    placeholder={isEn ? "Degree" : "Diplôme (ex : Master 1 Finance)"}
                    className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:col-span-3"
                  />
                  <input
                    type="text"
                    value={edu.school}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEducation((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, school: val } : item))
                      );
                    }}
                    placeholder={isEn ? "University / School" : "École / Université"}
                    className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={edu.year}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEducation((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, year: val } : item))
                      );
                    }}
                    placeholder={isEn ? "Year" : "Année"}
                    className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:col-span-1"
                  />
                </div>
                {education.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeEducation(idx)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isEn ? "Remove degree" : "Retirer ce diplôme"}</span>
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Langues */}
          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#0F2A4A]">
                {isEn ? "Languages" : "Langues"}
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setLanguages(spec.defaultLanguagePresets)}
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F766E] hover:bg-slate-50"
                >
                  {isEn ? `${spec.shortLabel} presets` : `Niveaux format ${spec.shortLabel}`}
                </button>
                <button
                  type="button"
                  onClick={addLanguage}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-bold text-[#0F2A4A] hover:bg-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? "Add" : "Ajouter"}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {languages.map((lang, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={lang.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLanguages((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: val } : item))
                      );
                    }}
                    placeholder={isEn ? "Language" : "Langue"}
                    className="min-h-[42px] w-2/5 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={lang.level}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLanguages((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, level: val } : item))
                      );
                    }}
                    placeholder={isEn ? "Level (e.g. Fluent C1)" : "Niveau (ex : Courant B2)"}
                    className="min-h-[42px] flex-1 rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  />
                  {languages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLanguage(idx)}
                      aria-label={isEn ? "Remove language" : "Supprimer cette langue"}
                      className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-slate-200 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <label className="mt-2 flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showReferencesFooter}
                onChange={(e) => setShowReferencesFooter(e.target.checked)}
                className="h-4 w-4 accent-[#0D9488]"
              />
              <span>
                {isEn
                  ? "Show 'References available upon request' footer"
                  : "Afficher « Références disponibles sur demande » en pied de page"}
              </span>
            </label>
          </div>

          {/* Bouton étape finale : Génération & Paiement à la toute fin */}
          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                {isCvExportFree
                  ? isEn
                    ? "Free clean PDF export & cover letter enabled"
                    : "Export PDF propre & lettre de motivation gratuits"
                  : isCurrentCvUnlocked
                    ? isEn
                      ? "PDF export & cover letter unlocked"
                      : "Export PDF & lettre débloqués"
                    : !visitorTestMode && hasAllAccessPass
                      ? isEn
                        ? "Horizon All-Access Pass active"
                        : "Pass Horizon Tout-Accès actif"
                      : !visitorTestMode && creditsRemaining > 0
                        ? isEn
                          ? `${creditsRemaining} resume credit(s) available`
                          : `${creditsRemaining} crédit(s) CV disponible(s)`
                        : isEn
                          ? "Final step: unlock clean PDF & cover letter"
                          : "Étape finale : débloque ton CV PDF sans filigrane & ta lettre"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleFinalGenerateAndExport}
              disabled={savingToServer}
              className="inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 py-3 text-base font-extrabold text-white shadow-sm hover:bg-[#0F766E] disabled:opacity-60"
            >
              {isCurrentCvUnlocked ? (
                <Download className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Lock className="h-5 w-5" aria-hidden="true" />
              )}
              <span>
                {savingToServer
                  ? isEn
                    ? "Generating your resume..."
                    : "Génération du CV en cours..."
                  : isCvExportFree
                    ? isEn
                      ? "Download my CV for free"
                      : "Télécharger mon CV gratuitement"
                    : isCurrentCvUnlocked
                      ? isEn
                        ? "Save as clean PDF"
                        : "Télécharger en PDF (Sans filigrane)"
                      : !visitorTestMode && canAttemptMinorRevision
                        ? isEn
                          ? "Apply typo fix & download PDF"
                          : "Enregistrer la retouche & Télécharger PDF"
                        : !visitorTestMode && (hasAllAccessPass || creditsRemaining > 0)
                          ? isEn
                            ? "Generate my PDF Resume & Letter"
                            : "Générer mon CV PDF & Lettre"
                          : isEn
                            ? "Generate & Unlock PDF Resume (Final step)"
                            : "Générer & Télécharger mon CV PDF (Étape finale)"}
              </span>
            </button>
          </div>

          {verifyingPaymentRef && (
            <p className="rounded-xl bg-teal-50 p-3 text-xs font-bold text-[#0F766E]">
              {isEn
                ? `Verifying your payment (${verifyingPaymentRef})...`
                : `Vérification de ton paiement (${verifyingPaymentRef}) en cours...`}
            </p>
          )}

          {savedNotice && (
            <div className="space-y-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
              <p>{savedNotice}</p>
              {!isLoggedIn && isCurrentCvUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    setQuickAuthReason(
                      isEn
                        ? "Create a password or sign in to access this unlocked resume from any phone or computer."
                        : "Crée un mot de passe ou connecte-toi pour retrouver ce CV débloqué depuis n'importe quel appareil."
                    );
                    setShowQuickAuthModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0F2A4A] hover:bg-emerald-100"
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isEn
                      ? "Save to an account (optional)"
                      : "Créer un compte / Me connecter pour tout synchroniser"}
                  </span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* Colonne Analyse ATS + Aperçu CV Imprimable */}
        <section
          className={`min-w-0 w-full max-w-full space-y-6 lg:col-span-7 lg:block print:block ${
            mobilePanel === "preview" ? "block" : "hidden"
          }`}
        >
          {/* Panneau Conformité, Améliorations & Mots-clés */}
          <div className="no-print min-w-0 max-w-full space-y-4 overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#0F766E]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="break-words">
                    {isEn
                      ? `Compliance & ATS Score ${spec.flag}`
                      : `Conformité & Score ATS ${spec.flag}`}
                  </span>
                </span>
                <p className="font-display text-xl font-extrabold text-[#0F2A4A] sm:text-2xl">
                  {isEn
                    ? `Match score: ${generated.atsScore}%`
                    : `Score d'adéquation : ${generated.atsScore} %`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {autoOptimize && (
                  <button
                    type="button"
                    onClick={() => setCompareRaw((v) => !v)}
                    className="min-h-[42px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-slate-100"
                  >
                    {compareRaw
                      ? isEn
                        ? "View polished version"
                        : "Voir version améliorée"
                      : isEn
                        ? "Compare my raw text"
                        : "Comparer mon texte brut"}
                  </button>
                )}
                <Link
                  href={localizedHref("pricing", locale)}
                  className="inline-flex min-h-[42px] items-center rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900"
                >
                  {isEn ? "Resume Pro Pass" : "Pass CV Pro"}
                </Link>
              </div>
            </div>

            {/* Améliorations appliquées automatiquement */}
            {generated.improvements.length > 0 && !compareRaw && (
              <div className="min-w-0 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <p className="text-xs font-extrabold text-emerald-950">
                  {isEn
                    ? "Improvements applied to your resume:"
                    : "Améliorations appliquées sur ton CV :"}
                </p>
                <ul className="mt-1.5 grid grid-cols-1 gap-1.5 text-xs text-emerald-900 sm:grid-cols-2">
                  {generated.improvements.map((imp, idx) => (
                    <li key={idx} className="flex min-w-0 items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      <span className="min-w-0 break-words">{imp.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Checklist de conformité pays / programme */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {generated.complianceChecks.map((chk) => (
                <div
                  key={chk.id}
                  className={`flex min-w-0 items-start gap-2 rounded-xl border p-2.5 text-xs ${
                    chk.status === "pass"
                      ? "border-emerald-200 bg-emerald-50/40 text-emerald-950"
                      : chk.status === "warning"
                        ? "border-amber-300 bg-amber-50 text-amber-950"
                        : "border-slate-200 bg-slate-50 text-slate-800"
                  }`}
                >
                  {chk.status === "pass" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : chk.status === "warning" ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-bold">{chk.label}</p>
                    <p className="break-words text-[11px] opacity-90">{chk.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Mots-clés offre cliquables en 1 clic */}
            {selectedJob && (
              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
                <div className="min-w-0 rounded-xl bg-emerald-50 p-3 text-xs">
                  <p className="font-bold text-emerald-900">
                    {isEn
                      ? `Matched keywords (${generated.matchedKeywords.length}):`
                      : `Mots-clés présents (${generated.matchedKeywords.length}) :`}
                  </p>
                  <p className="mt-1 break-words text-emerald-800">
                    {generated.matchedKeywords.join(", ") ||
                      (isEn ? "Add matching keywords from the posting." : "Ajoute tes mots-clés ci-contre.")}
                  </p>
                </div>
                <div className="min-w-0 rounded-xl bg-amber-50 p-3 text-xs">
                  <p className="font-bold text-amber-900">
                    {isEn
                      ? `Tap to add if you hold this skill (${generated.missingKeywords.length}):`
                      : `Touche pour ajouter si tu maîtrises (${generated.missingKeywords.length}) :`}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {generated.missingKeywords.length === 0 ? (
                      <span className="text-amber-800">
                        {isEn ? "All posting keywords covered!" : "Tous les mots-clés sont couverts !"}
                      </span>
                    ) : (
                      generated.missingKeywords.map((kw) => (
                        <button
                          key={kw}
                          type="button"
                          onClick={() => handleAddMissingKeyword(kw)}
                          className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100"
                        >
                          + {kw}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Barre actions rapides au-dessus du CV */}
          <div className="no-print flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4 sm:py-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="break-words text-xs font-bold text-slate-700">
                {isEn
                  ? `Live preview · ${activeTemplateSpec?.name} · ${spec.pageSize}`
                  : `Aperçu direct · ${activeTemplateSpec?.name} · ${spec.pageSize}`}
              </span>
              {layoutStats && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    layoutStats.meetsMinimumOccupancy
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-amber-50 text-amber-800 border border-amber-200"
                  }`}
                >
                  {layoutStats.targetPages === 2 && layoutStats.page2OccupancyPct !== null
                    ? isEn
                      ? `2 pages · P1 ${layoutStats.page1OccupancyPct}% · P2 ${layoutStats.page2OccupancyPct}%`
                      : `2 pages · P1 ${layoutStats.page1OccupancyPct} % · P2 ${layoutStats.page2OccupancyPct} %`
                    : isEn
                      ? `${spec.pageSize} fill: ${layoutStats.page1OccupancyPct}%`
                      : `Remplissage ${spec.pageSize} : ${layoutStats.page1OccupancyPct} %`}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => handleTargetPagesChange(1)}
                  className={`min-h-[40px] rounded-lg px-2.5 text-xs font-bold transition ${
                    targetPages === 1
                      ? "bg-[#0F2A4A] text-white"
                      : "text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  1 page
                </button>
                <button
                  type="button"
                  onClick={() => handleTargetPagesChange(2)}
                  className={`min-h-[40px] rounded-lg px-2.5 text-xs font-bold transition ${
                    targetPages === 2
                      ? "bg-[#0F2A4A] text-white"
                      : "text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  2 pages
                </button>
              </div>
              <button
                type="button"
                onClick={() => setFullscreenPreview(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-slate-100"
              >
                <Maximize2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isEn ? "Full screen" : "Agrandir"}</span>
              </button>
              <button
                type="button"
                onClick={handleFinalGenerateAndExport}
                disabled={savingToServer}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#0F766E] disabled:opacity-60"
              >
                {isCurrentCvUnlocked ? (
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isCurrentCvUnlocked
                    ? isEn
                      ? "Save as PDF"
                      : "Enregistrer en PDF"
                    : isEn
                      ? "Generate & Export PDF"
                      : "Générer & Exporter PDF"}
                </span>
              </button>
            </div>
          </div>

          {/* Feuille CV Rendue (Format imprimable A4 / Lettre US, protégée desktop & mobile tant que non payé) */}
          <div
            data-cv-export-locked={isCurrentCvUnlocked ? "false" : "true"}
            onCopy={(e) => {
              if (!isCurrentCvUnlocked) e.preventDefault();
            }}
            onCut={(e) => {
              if (!isCurrentCvUnlocked) e.preventDefault();
            }}
            onDragStart={(e) => {
              if (!isCurrentCvUnlocked) e.preventDefault();
            }}
            onContextMenu={(e) => {
              if (!isCurrentCvUnlocked) e.preventDefault();
            }}
            className={`cv-print-container relative min-w-0 w-full max-w-full overflow-hidden ${
              isCurrentCvUnlocked ? "" : "cv-print-locked select-none"
            }`}
          >
            <p className="cv-print-locked-notice">
              {isEn
                ? "Browser printing is disabled for security. Use the Download Official PDF button inside Nichot Resume Studio."
                : "L'impression directe du navigateur est désactivée par sécurité. Utilise le bouton Télécharger en PDF officiel dans le Studio CV Nichot."}
            </p>
            {tamperLocked && !isCurrentCvUnlocked && (
              <div className="no-print flex flex-col items-center justify-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-6 text-center">
                <p className="text-sm font-bold text-amber-950">
                  {isEn
                    ? "Preview locked because the protection watermark was altered. Complete payment to unlock a clean PDF."
                    : "Aperçu verrouillé suite à une modification du filigrane de protection. Effectue le paiement pour débloquer ton CV sans filigrane."}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTamperLocked(false)}
                    className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
                  >
                    {isEn ? "Restore watermarked preview" : "Réafficher l'aperçu filigrané"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPaywallModal(true)}
                    className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0F766E]"
                  >
                    {isEn ? "Unlock clean PDF" : "Débloquer le PDF propre"}
                  </button>
                </div>
              </div>
            )}
            {!isPrintAttemptLocked && (isCurrentCvUnlocked || !tamperLocked) && (
              <CvSheetRenderer
                templateId={activeTemplateId}
                standardCountry={standardCountry}
                pageSize={generated.pageSize}
                language={generated.language}
                accentColor={accentColor}
                density={density}
                targetPages={targetPages}
                isVisible={mobilePanel === "preview"}
                isWatermarked={!isCurrentCvUnlocked}
                onWatermarkTamper={handleWatermarkTamper}
                onLayoutStatsChange={setLayoutStats}
                fullName={fullName || (isEn ? "Your Name" : "Ton Nom")}
                headline={generated.optimizedHeadline}
                email={email}
                phone={phone}
                location={location}
                summary={generated.optimizedSummary}
                skills={generated.prioritizedSkills}
                certifications={certifications}
                experiences={generated.optimizedExperiences}
                education={education}
                languages={languages}
                effectivePhotoAllowed={generated.effectivePhotoAllowed}
                photoDataUrl={photoDataUrl}
                programMeta={programMeta}
                programSpec={activeProgramSpec}
                showReferencesFooter={showReferencesFooter}
              />
            )}
          </div>

          {/* Lettre d'accompagnement générée */}
          <div className="no-print min-w-0 max-w-full overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="min-w-0 flex-1 break-words font-display text-base font-bold text-[#0F2A4A] sm:text-lg">
                {isEn
                  ? "Cover letter / Recruiter message ready to send"
                  : "Lettre d'accompagnement / Message recruteur prêt à envoyer"}
              </h3>
              <button
                type="button"
                onClick={handleCopyLetter}
                className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-slate-200"
              >
                {isCurrentCvUnlocked ? (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {!isCurrentCvUnlocked
                    ? isEn
                      ? "Unlock full letter"
                      : "Débloquer la lettre complète"
                    : copiedLetter
                      ? isEn
                        ? "Copied!"
                        : "Copié !"
                      : isEn
                        ? "Copy letter"
                        : "Copier la lettre"}
                </span>
              </button>
            </div>
            {isCurrentCvUnlocked ? (
              <pre className="min-w-0 max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-[#FAF9F6] p-3.5 font-sans text-xs leading-relaxed text-slate-700 sm:p-4">
                {generated.coverLetter}
              </pre>
            ) : (
              <div className="min-w-0 space-y-3 rounded-xl border border-amber-200 bg-[#FAF9F6] p-3.5 sm:p-4">
                <pre className="min-w-0 max-w-full overflow-x-auto whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-slate-700">
                  {generated.coverLetter.slice(0, 180)}...
                </pre>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200 pt-3">
                  <p className="min-w-0 flex-1 break-words text-xs font-bold text-amber-900">
                    {isEn
                      ? "Full personalized letter included with your final PDF generation."
                      : "Lettre complète personnalisée incluse avec ta génération PDF finale."}
                  </p>
                  <button
                    type="button"
                    onClick={handleFinalGenerateAndExport}
                    className="min-h-[42px] shrink-0 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0F766E]"
                  >
                    {isEn ? "Unlock CV & Letter" : "Débloquer CV & Lettre"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modale d'aperçu plein écran */}
      {fullscreenPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? "Full-screen resume preview" : "Aperçu plein écran du CV"}
          className="no-print fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 p-3 backdrop-blur-xs sm:p-6"
        >
          <div className="mx-auto max-w-4xl space-y-3">
            <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3 shadow-md">
              <span className="text-xs font-extrabold text-[#0F2A4A]">
                {isEn
                  ? `Full preview (${activeTemplateSpec?.name} · ${spec.pageSize} · ${targetPages} page${targetPages > 1 ? "s" : ""})`
                  : `Aperçu complet (${activeTemplateSpec?.name} · ${spec.pageSize} · ${targetPages} page${targetPages > 1 ? "s" : ""})`}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleTargetPagesChange(1)}
                    className={`min-h-[38px] rounded-lg px-2.5 text-xs font-bold transition ${
                      targetPages === 1
                        ? "bg-[#0F2A4A] text-white"
                        : "text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    1 page
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTargetPagesChange(2)}
                    className={`min-h-[38px] rounded-lg px-2.5 text-xs font-bold transition ${
                      targetPages === 2
                        ? "bg-[#0F2A4A] text-white"
                        : "text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    2 pages
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleFinalGenerateAndExport}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-extrabold text-white"
                >
                  {isCurrentCvUnlocked ? (
                    <Download className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {isCurrentCvUnlocked
                      ? isEn
                        ? "Save as PDF"
                        : "Enregistrer en PDF"
                      : isEn
                        ? "Unlock & Save PDF"
                        : "Débloquer & Exporter PDF"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreenPreview(false)}
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>{isEn ? "Close" : "Fermer"}</span>
                </button>
              </div>
            </div>

            <div
              data-cv-export-locked={isCurrentCvUnlocked ? "false" : "true"}
              onCopy={(e) => {
                if (!isCurrentCvUnlocked) e.preventDefault();
              }}
              onCut={(e) => {
                if (!isCurrentCvUnlocked) e.preventDefault();
              }}
              onDragStart={(e) => {
                if (!isCurrentCvUnlocked) e.preventDefault();
              }}
              onContextMenu={(e) => {
                if (!isCurrentCvUnlocked) e.preventDefault();
              }}
              className={`cv-print-container relative min-w-0 w-full max-w-full overflow-hidden ${
                isCurrentCvUnlocked ? "" : "cv-print-locked select-none"
              }`}
            >
              <p className="cv-print-locked-notice">
                {isEn
                  ? "Browser printing is disabled for security. Use the Download Official PDF button inside Nichot Resume Studio."
                  : "L'impression directe du navigateur est désactivée par sécurité. Utilise le bouton Télécharger en PDF officiel dans le Studio CV Nichot."}
              </p>
              {tamperLocked && !isCurrentCvUnlocked && (
                <div className="no-print flex flex-col items-center justify-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-6 text-center">
                  <p className="text-sm font-bold text-amber-950">
                    {isEn
                      ? "Preview locked because the protection watermark was altered. Complete payment to unlock a clean PDF."
                      : "Aperçu verrouillé suite à une modification du filigrane de protection. Effectue le paiement pour débloquer ton CV sans filigrane."}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTamperLocked(false)}
                      className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
                    >
                      {isEn ? "Restore watermarked preview" : "Réafficher l'aperçu filigrané"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPaywallModal(true)}
                      className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0F766E]"
                    >
                      {isEn ? "Unlock clean PDF" : "Débloquer le PDF propre"}
                    </button>
                  </div>
                </div>
              )}
              {!isPrintAttemptLocked && (isCurrentCvUnlocked || !tamperLocked) && (
                <CvSheetRenderer
                  templateId={activeTemplateId}
                  standardCountry={standardCountry}
                  pageSize={generated.pageSize}
                  language={generated.language}
                  accentColor={accentColor}
                  density={density}
                  targetPages={targetPages}
                  isVisible={fullscreenPreview}
                  isWatermarked={!isCurrentCvUnlocked}
                  onWatermarkTamper={handleWatermarkTamper}
                  fullName={fullName || (isEn ? "Your Name" : "Ton Nom")}
                  headline={generated.optimizedHeadline}
                  email={email}
                  phone={phone}
                  location={location}
                  summary={generated.optimizedSummary}
                  skills={generated.prioritizedSkills}
                  certifications={certifications}
                  experiences={generated.optimizedExperiences}
                  education={education}
                  languages={languages}
                  effectivePhotoAllowed={generated.effectivePhotoAllowed}
                  photoDataUrl={photoDataUrl}
                  programMeta={programMeta}
                  programSpec={activeProgramSpec}
                  showReferencesFooter={showReferencesFooter}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modale Barrière de Paiement Finale */}
      {showPaywallModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? "Unlock resume PDF export" : "Débloquer l'export PDF du CV"}
          className="no-print fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/80 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-xl sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {isEn
                    ? `ATS Score: ${generated.atsScore}% · Ready to export`
                    : `Score ATS : ${generated.atsScore} % · Ton CV est prêt`}
                </span>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
                  {isEn
                    ? "Final step: download your clean PDF resume"
                    : "Dernière étape : télécharge ton CV PDF sans filigrane"}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {isEn
                    ? "Unlock clean watermark-free PDF export plus your full cover letter right now."
                    : "Débloque immédiatement le PDF propre sans filigrane et ta lettre complète prête à envoyer."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaywallModal(false)}
                aria-label={isEn ? "Close" : "Fermer"}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleOpenPaymentMethodPopup} className="mt-5 space-y-4">
              <div className="grid gap-3">
                <button
                  type="button"
                  onClick={() => setPayPlan("cv_single")}
                  className={`min-h-[72px] rounded-2xl border p-3.5 text-left transition ${
                    payPlan === "cv_single"
                      ? "border-[#0D9488] bg-teal-50 ring-2 ring-[#0D9488]"
                      : "border-slate-200 bg-[#FAF9F6]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#0F766E] uppercase">
                      {isEn ? "Pay once (this resume only)" : "Paiement unique (ce CV seul)"}
                    </p>
                    <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-extrabold text-[#0F766E]">
                      {cvSingleLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 font-display text-base font-extrabold text-[#0F2A4A]">
                    {isEn ? cvSingleTariff.labelEn : cvSingleTariff.labelFr}
                  </p>
                  <p className="text-xs text-slate-600">
                    {isEn
                      ? "1 clean PDF resume + tailored cover letter. Zero subscription."
                      : "Débloque uniquement ce CV PDF sans filigrane + sa lettre. Sans abonnement."}
                  </p>
                </button>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPayPlan("cv_pro")}
                    className={`min-h-[76px] rounded-2xl border p-3.5 text-left transition ${
                      payPlan === "cv_pro"
                        ? "border-[#0D9488] bg-teal-50 ring-2 ring-[#0D9488]"
                        : "border-slate-200 bg-[#FAF9F6]"
                    }`}
                  >
                    <p className="text-xs font-extrabold text-[#0F766E] uppercase">
                      {isEn ? "Multi-CV Pack" : "Pack plusieurs CV"}
                    </p>
                    <p className="font-display text-base font-extrabold text-[#0F2A4A]">
                      {isEn ? cvProTariff.labelEn : cvProTariff.labelFr}
                    </p>
                    <p className="text-sm font-extrabold text-[#0F766E]">
                      {cvProLabel} · {cvProTariff.creditsGranted}{" "}
                      {isEn ? "CVs + direct apply" : "CV + candidatures"}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPayPlan("monthly_pass")}
                    className={`min-h-[76px] rounded-2xl border p-3.5 text-left transition ${
                      payPlan === "monthly_pass"
                        ? "border-[#0D9488] bg-teal-50 ring-2 ring-[#0D9488]"
                        : "border-slate-200 bg-[#FAF9F6]"
                    }`}
                  >
                    <p className="text-xs font-extrabold text-amber-800 uppercase">
                      {isEn ? "Monthly Subscription" : "Abonnement Mensuel"}
                    </p>
                    <p className="font-display text-base font-extrabold text-[#0F2A4A]">
                      {isEn ? monthlyTariff.labelEn : monthlyTariff.labelFr}
                    </p>
                    <p className="text-sm font-extrabold text-[#0F766E]">
                      {monthlyLabel} · {isEn ? "All-Access 1 mo" : "Tout illimité 1 mois"}
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="cv-paywall-email"
                  className="mb-1.5 block text-sm font-bold text-[#0F2A4A]"
                >
                  {isEn ? "Your email address" : "Ton adresse e-mail"}
                </label>
                <input
                  id="cv-paywall-email"
                  type="email"
                  value={payEmail}
                  onChange={(e) => setPayEmail(e.target.value)}
                  placeholder={isEn ? "e.g. name@example.com" : "ex : nom@exemple.com"}
                  className="min-h-[50px] w-full rounded-xl border border-slate-300 px-4 text-base"
                />
              </div>

              {(() => {
                const chosenLabel =
                  payPlan === "cv_single"
                    ? cvSingleLabel
                    : payPlan === "cv_pro"
                      ? cvProLabel
                      : payPlan === "monthly_pass"
                        ? monthlyLabel
                        : horizonLabel;
                return (
                  <button
                    type="submit"
                    disabled={payLoading}
                    className="min-h-[58px] w-full rounded-xl bg-[#D97706] px-6 py-3 text-base font-extrabold text-white shadow-sm hover:bg-amber-700 disabled:opacity-60"
                  >
                    {isEn
                      ? `Pay ${chosenLabel} & download PDF →`
                      : `Payer ${chosenLabel} et télécharger mon CV →`}
                  </button>
                );
              })()}

              {!isLoggedIn && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs text-slate-600">
                  <span>
                    {isEn
                      ? "Already have a Nichot account or want to access your CVs anywhere?"
                      : "Tu as déjà un compte ou veux retrouver tes CV partout ?"}{" "}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAuthReason(
                        isEn
                          ? "Sign in or create an account to use your existing credits and sync your unlocked CVs across all devices."
                          : "Connecte-toi ou crée un compte pour utiliser tes crédits et retrouver tes CV débloqués sur tous tes appareils."
                      );
                      setShowPaywallModal(false);
                      setShowQuickAuthModal(true);
                    }}
                    className="font-bold text-[#0F2A4A] underline underline-offset-2 hover:text-amber-700"
                  >
                    {isEn ? "Sign in / Create account" : "Me connecter / Créer un compte"}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {(() => {
        const activeTariff =
          payPlan === "cv_single"
            ? cvSingleTariff
            : payPlan === "cv_pro"
              ? cvProTariff
              : payPlan === "monthly_pass"
                ? monthlyTariff
                : horizonTariff;
        return (
          <PaymentMethodModal
            isOpen={showPaymentMethodModal}
            onClose={() => setShowPaymentMethodModal(false)}
            onBackToPlans={() => {
              setShowPaymentMethodModal(false);
              setShowPaywallModal(true);
            }}
            backLabel={isEn ? "Change formula" : "Changer de formule"}
            planTitle={isEn ? activeTariff.labelEn : activeTariff.labelFr}
            planBadge={isEn ? activeTariff.badgeEn : activeTariff.badgeFr}
            priceEur={activeTariff.eur}
            priceXaf={activeTariff.xaf}
            email={payEmail || email}
            onEmailChange={setPayEmail}
            selectedMethod={payMethod}
            onSelectMethod={setPayMethod}
            onConfirmPayment={executePaywallCheckout}
            loading={payLoading}
            error={payError}
          />
        );
      })()}

      <QuickAuthModal
        isOpen={showQuickAuthModal}
        onClose={() => {
          setShowQuickAuthModal(false);
          setQuickAuthReason(null);
        }}
        defaultEmail={payEmail || email}
        defaultFullName={fullName}
        reasonBanner={quickAuthReason}
        onAuthenticated={async (authenticatedUser) => {
          setIsLoggedIn(true);
          setAccountEmail(authenticatedUser.email);
          setQuickAuthReason(null);
          setShowPaywallModal(false);
          if (typeof authenticatedUser.cvCredits === "number") {
            setCreditsRemaining(authenticatedUser.cvCredits);
          }
          if (typeof authenticatedUser.hasAllAccessPass === "boolean") {
            setHasAllAccessPass(authenticatedUser.hasAllAccessPass);
          }
          setSavedNotice(
            isEn
              ? "Signed in cleanly. Your draft stayed intact and your account access is synced."
              : "Connecté avec succès. Ton brouillon est conservé et ton espace est synchronisé."
          );
          try {
            const meRes = await fetch("/api/v1/auth/me", { cache: "no-store" });
            if (meRes.ok) {
              const meJson = (await meRes.json()) as {
                success?: boolean;
                data?: {
                  user?: {
                    email?: string;
                    cvCredits?: number;
                    hasAllAccessPass?: boolean;
                  };
                  cvProfiles?: CvProfileRecord[];
                };
              };
              const nextUser = meJson.data?.user;
              if (nextUser) {
                if (nextUser.email) setAccountEmail(nextUser.email);
                if (typeof nextUser.cvCredits === "number") {
                  setCreditsRemaining(nextUser.cvCredits);
                }
                if (typeof nextUser.hasAllAccessPass === "boolean") {
                  setHasAllAccessPass(nextUser.hasAllAccessPass);
                }
              }
              const profiles = meJson.data?.cvProfiles;
              if (Array.isArray(profiles)) {
                setSavedCvs(profiles);
                const hashes = profiles
                  .filter(
                    (p) =>
                      p.isPaidExport &&
                      typeof p.fingerprint === "string" &&
                      p.fingerprint.length > 0
                  )
                  .map((p) => p.fingerprint as string);
                if (hashes.length > 0) {
                  setUnlockedFingerprints((prev) =>
                    Array.from(new Set([...prev, ...hashes]))
                  );
                }
              }
            }
          } catch {
            // Keep optimistic auth summary state if /api/v1/auth/me refresh fails.
          }
        }}
      />
    </div>
  );
}
