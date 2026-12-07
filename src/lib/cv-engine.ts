import type {
  CvComplianceCheck,
  CvCountryStandard,
  CvEducationItem,
  CvExperienceItem,
  CvImprovementNote,
  CvLanguageCode,
  CvLanguageItem,
  CvMode,
  CvProgramMeta,
  CvTemplateId,
  ImmigrationProgramRecord,
  JobRecord,
} from "@/types/domain";
import {
  ALL_COUNTRY_STANDARDS,
  CV_ACCENT_COLORS,
  CV_PROGRAM_SPECS,
  CV_STANDARD_SPECS,
  CV_TEMPLATES,
  getAvailableTemplatesForContext,
  resolveCountryStandard,
  type CvAccentPalette,
  type CvProgramSpec,
  type CvStandardSpec,
  type CvTemplateSpec,
  type TemplateContextResult,
} from "./cv-standards";
import {
  buildSmartHeadline,
  buildSmartSummary,
  cleanTextAndFixTypos,
  evaluateComplianceChecks,
  extractImprovementsList,
  getCountryStarterProfile,
  getSectorAchievementSuggestions,
  optimizeExperienceAchievements,
  polishSkillLabel,
  type StarterProfilePreset,
} from "./cv-optimizer";

export {
  ALL_COUNTRY_STANDARDS,
  CV_ACCENT_COLORS,
  CV_PROGRAM_SPECS,
  CV_STANDARD_SPECS,
  CV_TEMPLATES,
  getAvailableTemplatesForContext,
  resolveCountryStandard,
  getCountryStarterProfile,
  getSectorAchievementSuggestions,
  cleanTextAndFixTypos,
  polishSkillLabel,
  optimizeExperienceAchievements,
  type CvAccentPalette,
  type CvProgramSpec,
  type CvStandardSpec,
  type CvTemplateSpec,
  type StarterProfilePreset,
  type TemplateContextResult,
};

export interface CvGenerationInput {
  standardCountry: CvCountryStandard;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  summary: string;
  experiences: CvExperienceItem[];
  education: CvEducationItem[];
  skills: string[];
  languages: CvLanguageItem[];
  targetJob?: JobRecord | null;
  targetProgram?: ImmigrationProgramRecord | null;
  targetProgramSlug?: string | null;
  templateId?: CvTemplateId;
  cvLanguage?: CvLanguageCode;
  certifications?: string[];
  programMeta?: CvProgramMeta;
  photoDataUrl?: string | null;
  autoOptimize?: boolean;
  mode?: CvMode;
}

export interface GeneratedCvOutput {
  atsScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  optimizedHeadline: string;
  optimizedSummary: string;
  optimizedExperiences: CvExperienceItem[];
  prioritizedSkills: string[];
  coverLetter: string;
  standardTips: string[];
  improvements: CvImprovementNote[];
  complianceChecks: CvComplianceCheck[];
  appliedTemplateId: CvTemplateId;
  effectivePhotoAllowed: boolean;
  pageSize: "Lettre US" | "A4";
  language: CvLanguageCode;
}

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

const KEYWORD_SYNONYMS: Record<string, string[]> = {
  comptabilite: ["comptable", "ecritures", "bilan", "etats financiers", "ohada", "syscohada", "accounting", "ledger"],
  fiscalite: ["fiscal", "impots", "tva", "declarations", "tax", "dsf"],
  audit: ["controle", "rapprochement", "verification", "audit", "internal control"],
  logistique: ["transport", "transit", "supply chain", "stock", "entrepot", "expeditions", "tms", "wms"],
  douane: ["dedouanement", "sydonia", "guce", "import", "export", "incoterms"],
  "soins infirmiers": ["infirmier", "infirmiere", "soins", "patient", "clinique", "hopital", "nursing"],
  maintenance: ["electromecanique", "electrotechnique", "depannage", "preventive", "curative", "automates"],
  francais: ["french", "nclc", "tef", "tcf", "dalf"],
  anglais: ["english", "ielts", "pte", "oet", "clb"],
  "gestion de projet": ["coordinateur", "chef de projet", "pilotage", "agile", "scrum", "pmo"],
};

function matchesKeywordSemantically(corpus: string, keyword: string): boolean {
  const normKw = normalizeToken(keyword);
  if (!normKw) return false;
  if (corpus.includes(normKw)) return true;

  // Vérification par racine sur les mots significatifs >= 5 caractères
  const words = normKw.split(/[\s/&,-]+/).filter((w) => w.length >= 5);
  if (words.length > 0 && words.every((w) => corpus.includes(w.slice(0, Math.max(5, w.length - 2))))) {
    return true;
  }

  const synonyms = KEYWORD_SYNONYMS[normKw];
  if (synonyms && synonyms.some((syn) => corpus.includes(syn))) {
    return true;
  }

  return false;
}

function buildCoverLetter(params: {
  fullName: string;
  email: string;
  phone: string;
  headline: string;
  prioritizedSkills: string[];
  experiences: CvExperienceItem[];
  targetJob?: JobRecord | null;
  programSpec?: CvProgramSpec;
  spec: CvStandardSpec;
  lang: CvLanguageCode;
}): string {
  const topSkills = params.prioritizedSkills.slice(0, 5).join(", ");
  const latestRole = params.experiences[0]?.role;

  if (params.lang === "en") {
    if (params.targetJob) {
      return `Subject: Application for ${params.targetJob.title} - ${params.fullName}\n\nDear Hiring Team,\n\nI am writing to express my interest in the ${params.targetJob.title} position at ${params.targetJob.company} in ${params.targetJob.city}. As a ${params.headline}${latestRole ? ` (most recently ${latestRole})` : ""}, I bring hands-on experience in ${topSkills || params.targetJob.sector}.\n\nI am fully prepared for the recruitment process (${params.targetJob.contractType})${params.targetJob.visaSponsorship ? " including international visa sponsorship formalities" : ""} and would welcome the opportunity to discuss how I can contribute to your team.\n\nSincerely,\n${params.fullName}\n${params.phone} | ${params.email}`;
    }

    const progNote = params.programSpec
      ? `My application aligns with ${params.programSpec.badgeLabel} (${params.programSpec.defaultWorkAuthLabel}).`
      : `My profile is structured according to ${params.spec.shortLabel} professional standards.`;

    return `Subject: Application - ${params.headline} - ${params.fullName}\n\nDear Hiring Manager,\n\nWith proven experience as a ${params.headline} and strong capabilities in ${topSkills || "operations and execution"}, I am keen to contribute my expertise to your organization.\n\n${progNote} I remain available for an interview at your earliest convenience.\n\nSincerely,\n${params.fullName}\n${params.phone} | ${params.email}`;
  }

  if (params.targetJob) {
    return `Objet : Candidature au poste de ${params.targetJob.title} - ${params.fullName}\n\nMadame, Monsieur,\n\nVotre offre pour le poste de ${params.targetJob.title} chez ${params.targetJob.company} (${params.targetJob.city}) correspond pleinement à mon parcours de ${params.headline}. Au cours de mes expériences${latestRole ? `, notamment en tant que ${latestRole}` : ""}, j'ai développé des compétences directement opérationnelles : ${topSkills || params.targetJob.sector}.\n\nDisponible pour entamer les démarches liées au contrat (${params.targetJob.contractType})${params.targetJob.visaSponsorship ? " et aux formalités de parrainage visa" : ""}, je serais ravi d'échanger avec votre équipe lors d'un entretien.\n\nCordialement,\n${params.fullName}\n${params.phone} | ${params.email}`;
  }

  const programLine = params.programSpec
    ? `Mon dossier est aligné sur les exigences du programme ${params.programSpec.badgeLabel}.`
    : `Je reste disponible rapidement pour un entretien afin de vous présenter mes réalisations concrètes.`;

  return `Objet : Candidature - ${params.headline} - ${params.fullName}\n\nMadame, Monsieur,\n\nFort d'une expérience confirmée en ${params.headline}${topSkills ? ` et doté des compétences suivantes : ${topSkills}` : ""}, je souhaite mettre mon expertise au service de votre entreprise.\n\n${programLine}\n\nCordialement,\n${params.fullName}\n${params.phone} | ${params.email}`;
}

/**
 * Calcule l'adéquation ATS, optimise la rédaction sans inventer de faits et garantit la conformité stricte pays/programme.
 */
export function buildTailoredCv(input: CvGenerationInput): GeneratedCvOutput {
  const standardCountry = resolveCountryStandard(input.standardCountry);
  const spec = CV_STANDARD_SPECS[standardCountry];
  const job = input.targetJob ?? null;
  const programSlug = input.targetProgramSlug ?? input.targetProgram?.slug ?? null;
  const programSpec = programSlug ? CV_PROGRAM_SPECS[programSlug] : undefined;

  const inferredMode: CvMode =
    input.mode ?? (programSpec ? "program" : job ? "job" : "free");
  const autoOptimize = input.autoOptimize !== false;

  const language: CvLanguageCode =
    input.cvLanguage ??
    (inferredMode === "program" && programSpec
      ? programSpec.recommendedLanguage
      : spec.defaultLanguage);

  const templateContext = getAvailableTemplatesForContext({
    mode: inferredMode,
    standardCountry,
    programSlug,
    targetJob: job,
  });

  const allowedTemplateIds = new Set(templateContext.templates.map((t) => t.id));
  const appliedTemplateId: CvTemplateId =
    input.templateId && allowedTemplateIds.has(input.templateId)
      ? input.templateId
      : templateContext.recommendedTemplateId;

  const effectivePhotoAllowed =
    spec.photoAllowed && CV_TEMPLATES[appliedTemplateId].supportsPhoto;

  // 1. Optimisation et polissage des compétences
  let skillsPolishedCount = 0;
  const polishedSkillsRaw: string[] = [];
  const seenSkillKeys = new Set<string>();

  for (const rawSkill of input.skills) {
    if (autoOptimize) {
      const polished = polishSkillLabel(rawSkill, language);
      if (polished.changed) skillsPolishedCount += 1;
      const key = normalizeToken(polished.label);
      if (polished.label && !seenSkillKeys.has(key)) {
        seenSkillKeys.add(key);
        polishedSkillsRaw.push(polished.label);
      }
    } else {
      const cleanRaw = rawSkill.trim();
      const key = normalizeToken(cleanRaw);
      if (cleanRaw && !seenSkillKeys.has(key)) {
        seenSkillKeys.add(key);
        polishedSkillsRaw.push(cleanRaw);
      }
    }
  }

  // 2. Structuration et nettoyage des expériences
  const expResult = optimizeExperienceAchievements(input.experiences, {
    lang: language,
    autoOptimize,
  });

  const userCorpus = normalizeToken(
    [
      input.headline,
      input.summary,
      ...polishedSkillsRaw,
      ...input.skills,
      ...(input.certifications ?? []),
      ...expResult.experiences.flatMap((e) => [e.role, ...e.achievements]),
      ...input.languages.map((l) => `${l.name} ${l.level}`),
    ].join(" ")
  );

  // 3. Calcul ATS et détection des mots-clés
  let atsScore = 68;
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  if (job) {
    const jobKeywords = Array.from(
      new Set([...job.keywords, ...job.languages, job.sector])
    ).filter(Boolean);

    for (const kw of jobKeywords) {
      if (matchesKeywordSemantically(userCorpus, kw)) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }

    const ratio =
      jobKeywords.length > 0 ? matchedKeywords.length / jobKeywords.length : 0.6;
    const totalBullets = expResult.experiences.reduce(
      (sum, e) => sum + e.achievements.length,
      0
    );
    const baseDetailBonus =
      (expResult.experiences.length >= 2 ? 8 : 4) +
      (totalBullets >= 4 ? 4 : 1) +
      (polishedSkillsRaw.length >= 5 ? 7 : 3) +
      (input.summary.trim().length >= 80 ? 5 : 2);
    atsScore = Math.min(98, Math.max(54, Math.round(44 + ratio * 34 + baseDetailBonus)));
  } else {
    const totalBullets = expResult.experiences.reduce(
      (sum, e) => sum + e.achievements.length,
      0
    );
    const completenessBonus =
      (expResult.experiences.length >= 1 ? 8 : 0) +
      (totalBullets >= 3 ? 6 : 2) +
      (polishedSkillsRaw.length >= 4 ? 10 : 5) +
      (input.education.length >= 1 ? 6 : 0) +
      (input.languages.length >= 1 ? 4 : 0);
    atsScore = Math.min(96, 62 + completenessBonus);
  }

  // Réordonner les compétences pour placer les mots-clés de l'offre en premier
  const prioritizedSkills = [...polishedSkillsRaw].sort((a, b) => {
    const aMatched = matchedKeywords.some((k) =>
      normalizeToken(a).includes(normalizeToken(k)) ||
      normalizeToken(k).includes(normalizeToken(a))
    );
    const bMatched = matchedKeywords.some((k) =>
      normalizeToken(b).includes(normalizeToken(k)) ||
      normalizeToken(k).includes(normalizeToken(b))
    );
    if (aMatched && !bMatched) return -1;
    if (!aMatched && bMatched) return 1;
    return 0;
  });

  const reorderedSkillsCount =
    prioritizedSkills.join("|") !== polishedSkillsRaw.join("|") ? 1 : 0;

  // 4. Titre et Résumé intelligents
  const optimizedHeadline = buildSmartHeadline({
    rawHeadline: input.headline,
    targetJob: job,
    programSpec,
    programMeta: input.programMeta,
    polishedSkills: prioritizedSkills,
    experiencesCount: expResult.experiences.length,
    lang: language,
    autoOptimize,
  });

  const optimizedSummary = buildSmartSummary({
    rawSummary: input.summary,
    headline: optimizedHeadline,
    spec,
    programSpec,
    programMeta: input.programMeta,
    targetJob: job,
    matchedKeywords,
    polishedSkills: prioritizedSkills,
    experiences: expResult.experiences,
    lang: language,
    autoOptimize,
  });

  // 5. Lettre d'accompagnement
  const coverLetter = buildCoverLetter({
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
    headline: optimizedHeadline.split("|")[0].trim(),
    prioritizedSkills,
    experiences: expResult.experiences,
    targetJob: job,
    programSpec,
    spec,
    lang: language,
  });

  // 6. Contrôle de conformité pays/programme
  const complianceChecks = evaluateComplianceChecks({
    spec,
    programSpec,
    templateId: appliedTemplateId,
    summary: optimizedSummary,
    location: input.location,
    experiences: expResult.experiences,
    education: input.education,
    skills: prioritizedSkills,
    languages: input.languages,
    programMeta: input.programMeta,
    photoDataUrl: effectivePhotoAllowed ? input.photoDataUrl : null,
    lang: language,
  });

  const improvements = autoOptimize
    ? extractImprovementsList({
        headlineChanged: optimizedHeadline !== input.headline.trim(),
        summaryChanged: optimizedSummary !== input.summary.trim(),
        splitCount: expResult.splitCount,
        typoCorrectionsCount: expResult.typoCorrectionsCount,
        skillsPolishedCount,
        reorderedSkillsCount,
        photoBlocked: Boolean(input.photoDataUrl && !spec.photoAllowed),
      })
    : [];

  return {
    atsScore,
    matchedKeywords,
    missingKeywords,
    optimizedHeadline,
    optimizedSummary,
    optimizedExperiences: expResult.experiences,
    prioritizedSkills,
    coverLetter,
    standardTips: programSpec ? programSpec.officialRequirements : spec.atsTips,
    improvements,
    complianceChecks,
    appliedTemplateId,
    effectivePhotoAllowed,
    pageSize: spec.pageSize,
    language,
  };
}
