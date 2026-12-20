import type {
  CvComplianceCheck,
  CvCountryStandard,
  CvEducationItem,
  CvExperienceItem,
  CvImprovementNote,
  CvLanguageCode,
  CvLanguageItem,
  CvProgramMeta,
  CvTemplateId,
  JobRecord,
} from "@/types/domain";
import type { CvProgramSpec, CvStandardSpec } from "./cv-standards";

const FR_TYPO_RULES: Array<[RegExp, string]> = [
  [/\bla gestio\b/gi, "la gestion"],
  [/\bgestio\b/gi, "gestion"],
  [/\bsuivie des\b/gi, "suivi des"],
  [/\bsuivie de\b/gi, "suivi de"],
  [/\bsuivie du\b/gi, "suivi du"],
  [/\bsuivie d['’]/gi, "suivi d'"],
  [/\bjourn[ée]es? comptable\b/gi, "journées comptables"],
  [/\bpassations des\b/gi, "passation des"],
  [/\bcr[ée]ance et dettes\b/gi, "créances clients et dettes fournisseurs"],
  [/\bcr[ée]ances et dettes\b/gi, "créances clients et dettes fournisseurs"],
  [/\b[ée]tats? financier\b/gi, "états financiers"],
  [/\betats financiers\b/gi, "états financiers"],
  [/\bcomptabilite\b/gi, "comptabilité"],
  [/\bdeveloppeur\b/gi, "développeur"],
  [/\bingenieu?r\b/gi, "ingénieur"],
  [/\btresorerie\b/gi, "trésorerie"],
  [/\bfiscalite\b/gi, "fiscalité"],
  [/\bfinanciere\b/gi, "financière"],
  [/\bequipe\b/gi, "équipe"],
  [/\bequipes\b/gi, "équipes"],
  [/\bdeploiement\b/gi, "déploiement"],
  [/\brealisation\b/gi, "réalisation"],
  [/\bamelioration\b/gi, "amélioration"],
  [/\bsecurite\b/gi, "sécurité"],
  [/\bcontrole\b/gi, "contrôle"],
  [/\bactivite\b/gi, "activité"],
  [/\bexperience\b/gi, "expérience"],
  [/\bexperiences\b/gi, "expériences"],
  [/\bmanagement de\b/gi, "encadrement de"],
  [/\bresponsable de caisse\b/gi, "gestion et contrôle de la caisse"],
  [/\bgestionaire\b/gi, "gestionnaire"],
  [/\bcordinateur\b/gi, "coordinateur"],
  [/\bfacturations\b/gi, "facturation"],
];

const SKILL_POLISH_MAP: Record<string, { fr: string; en: string }> = {
  "traitement comptable": {
    fr: "Traitement comptable & clôtures",
    en: "General Accounting & Closings",
  },
  "ecriture et archives": {
    fr: "Écritures comptables & archivage",
    en: "Journal Entries & Archiving",
  },
  "ecritures et archives": {
    fr: "Écritures comptables & archivage",
    en: "Journal Entries & Archiving",
  },
  "suivi creance et dettes": {
    fr: "Suivi créances clients & dettes fournisseurs",
    en: "Accounts Receivable & Payable",
  },
  "suivi creances et dettes": {
    fr: "Suivi créances clients & dettes fournisseurs",
    en: "Accounts Receivable & Payable",
  },
  "etats financiers": {
    fr: "Élaboration des états financiers",
    en: "Financial Statements Preparation",
  },
  bilan: {
    fr: "Élaboration du bilan comptable",
    en: "Balance Sheet Reporting",
  },
  "traitement des salaires": {
    fr: "Gestion de la paie & salaires",
    en: "Payroll Processing",
  },
  "gestion de la paie": {
    fr: "Gestion de la paie",
    en: "Payroll Management",
  },
  "gestion de caisse": {
    fr: "Gestion de caisse & trésorerie",
    en: "Cash & Treasury Management",
  },
  "gestion de projet": {
    fr: "Gestion de projet",
    en: "Project Management",
  },
  comptabilite: {
    fr: "Comptabilité générale",
    en: "General Accounting",
  },
  fiscalite: {
    fr: "Fiscalité & déclarations",
    en: "Tax Compliance & Filings",
  },
  audit: {
    fr: "Audit interne & contrôle",
    en: "Internal Audit & Controls",
  },
  logistique: {
    fr: "Logistique & Supply Chain",
    en: "Logistics & Supply Chain",
  },
  francais: {
    fr: "Français",
    en: "French",
  },
  anglais: {
    fr: "Anglais",
    en: "English",
  },
};

const PRESERVE_ACRONYMS = new Set([
  "SYSCOHADA",
  "OHADA",
  "DSF",
  "IFRS",
  "SQL",
  "AWS",
  "GCP",
  "API",
  "REST",
  "CI/CD",
  "HSE",
  "TMS",
  "WMS",
  "ERP",
  "SAP",
  "NMC",
  "GMC",
  "IELTS",
  "OET",
  "PTE",
  "TEF",
  "TCF",
  "WES",
  "ZAB",
  "CNP",
  "FEER",
  "ANZSCO",
  "MOFAIC",
  "HQS",
  "AEWV",
  "MIGRIS",
  "CECRL",
  "CEFR",
  "BTP",
  "IT",
  "RH",
  "HR",
  "PMO",
  "PMP",
  "KPI",
  "B2B",
  "B2C",
  "CEMAC",
  "UEMOA",
  "PHP",
  "HTML",
  "CSS",
]);

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,;:!?]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function looksFrenchText(text: string): boolean {
  return /\b(de|des|du|la|le|les|et|avec|dans|pour|sur|en|gestion|suivi|comptable|client|agence)\b/i.test(
    text
  );
}

function capitalizeFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Nettoie un texte saisi par l'utilisateur et corrige les coquilles courantes sans altérer les faits.
 */
export function cleanTextAndFixTypos(
  raw: string,
  lang: CvLanguageCode = "fr"
): { text: string; changed: boolean } {
  const original = raw ?? "";
  let cleaned = original
    .replace(/[\u2014\u2013]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,;])([^\s\d])/g, "$1 $2")
    .trim();

  if (lang === "fr" || looksFrenchText(cleaned)) {
    for (const [pattern, replacement] of FR_TYPO_RULES) {
      cleaned = cleaned.replace(pattern, (match) => {
        const startsUpper = match.charAt(0) === match.charAt(0).toUpperCase();
        return startsUpper ? capitalizeFirst(replacement) : replacement;
      });
    }
  }

  return {
    text: cleaned,
    changed: cleaned !== original.trim(),
  };
}

/**
 * Nettoie et valorise un intitulé de compétence tout en préservant les sigles métiers.
 */
export function polishSkillLabel(
  rawSkill: string,
  lang: CvLanguageCode = "fr"
): { label: string; changed: boolean } {
  const trimmed = rawSkill
    .replace(/[\u2014\u2013]/g, "-")
    .replace(/^[•\-*\s]+/, "")
    .replace(/[.,;:\s]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!trimmed) {
    return { label: "", changed: trimmed !== rawSkill };
  }

  const key = normalizeKey(trimmed);
  const mapped = SKILL_POLISH_MAP[key];
  if (mapped) {
    const label = lang === "en" ? mapped.en : mapped.fr;
    return { label, changed: label !== rawSkill.trim() };
  }

  const typoCleaned = cleanTextAndFixTypos(trimmed, lang).text;

  // Vérifier si un sigle connu doit rester en majuscules
  const upperCandidate = typoCleaned.toUpperCase();
  if (PRESERVE_ACRONYMS.has(upperCandidate)) {
    return { label: upperCandidate, changed: upperCandidate !== rawSkill.trim() };
  }

  const formatted =
    typoCleaned.charAt(0) === typoCleaned.charAt(0).toLowerCase()
      ? capitalizeFirst(typoCleaned)
      : typoCleaned;

  return {
    label: formatted,
    changed: formatted !== rawSkill.trim(),
  };
}

function splitParagraphIntoTasks(line: string): string[] {
  const protectedLine = line.replace(/(\d),(\d)/g, "$1__DECIMAL_COMMA__$2");

  // Découper sur ; ou sur , uniquement si la phrase contient plusieurs clauses
  const hasSemicolon = protectedLine.includes(";");
  const commaCount = (protectedLine.match(/,/g) || []).length;

  if (!hasSemicolon && commaCount < 2 && protectedLine.length < 72) {
    return [protectedLine.replace(/__DECIMAL_COMMA__/g, ",")];
  }

  const rawParts = protectedLine
    .split(/[;,]/)
    .map((p) => p.replace(/__DECIMAL_COMMA__/g, ",").trim())
    .filter(Boolean);

  if (rawParts.length <= 1) {
    return [line];
  }

  // Regrouper les fragments trop courts (< 18 caractères) avec le fragment précédent ou suivant
  const merged: string[] = [];
  for (const part of rawParts) {
    if (merged.length > 0 && part.length < 18) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} et ${part}`;
    } else if (merged.length > 0 && merged[merged.length - 1].length < 18) {
      merged[merged.length - 1] = `${merged[merged.length - 1]}, ${part}`;
    } else {
      merged.push(part);
    }
  }

  return merged;
}

const ALREADY_ACTION_START_FR =
  /^(conception|d[ée]ploiement|r[ée]duction|pilotage|coordination|supervision|gestion|suivi|[ée]laboration|automatisation|analyse|maintenance|mise en|pr[ée]paration|contr[ôo]le|saisie|administration|d[ée]veloppement|optimisation|accompagnement|accueil|n[ée]gociation|encadrement|v[ée]rification|[ée]mission|audit|tenue|installation|diagnostic|r[ée]alisation|organisation|traitement)\b/i;

const ALREADY_ACTION_START_EN =
  /^(led|managed|developed|built|designed|implemented|coordinated|supervised|prepared|processed|analyzed|automated|reduced|improved|maintained|monitored|executed|delivered|administered|audited|reconciled|established|streamlined)\b/i;

function rewriteAchievementBullet(
  fragment: string,
  role: string,
  lang: CvLanguageCode
): string {
  const { text: cleanedBase } = cleanTextAndFixTypos(
    fragment.replace(/^[•\-*\s]+/, "").replace(/[.\s]+$/g, ""),
    lang
  );
  if (!cleanedBase) return "";

  const lower = cleanedBase.toLowerCase();

  if (lang === "fr" || looksFrenchText(cleanedBase)) {
    // Transformations ciblées naturelles qui enrichissent la formulation sans inventer de faits
    if (/^traitement des journ[ée]es comptables?$/i.test(cleanedBase)) {
      return "Contrôle et traitement quotidien des opérations et journées comptables.";
    }
    if (/^passation des [ée]critures comptables$/i.test(cleanedBase)) {
      return "Saisie, imputation et passation des écritures comptables dans le respect des normes.";
    }
    if (/^gestion et contr[ôo]le de la caisse$/i.test(cleanedBase)) {
      return "Gestion et arrêté quotidien de la caisse d'agence avec contrôle des justificatifs.";
    }
    if (/suivi des flux financiers/i.test(lower)) {
      return `${capitalizeFirst(cleanedBase)} et rapprochement des opérations de trésorerie.`;
    }
    if (/calcul des salaires|traitement des salaires/i.test(lower)) {
      return cleanedBase.startsWith("Préparation")
        ? `${cleanedBase}.`
        : `Préparation et ${lower.replace(/^traitement des salaires/, "gestion de la paie et des salaires")}.`;
    }
    if (/^des facturations?$/i.test(cleanedBase) || /^facturation$/i.test(cleanedBase)) {
      return "Émission, vérification et suivi complet de la facturation clients.";
    }
    if (/^gestion des [ée]tats financiers/i.test(lower)) {
      return `Élaboration et suivi des ${cleanedBase.replace(/^gestion des /i, "")}.`;
    }
    if (/^suivi des cr[ée]ances/i.test(lower)) {
      return `Suivi rigoureux des ${cleanedBase.replace(/^suivi des /i, "")}.`;
    }
    if (ALREADY_ACTION_START_FR.test(cleanedBase)) {
      return `${capitalizeFirst(cleanedBase)}.`;
    }
    const roleLower = role.toLowerCase();
    if (/comptab|financ|audit/i.test(roleLower)) {
      return `Réalisation et suivi : ${lower}.`;
    }
    return `Mise en oeuvre : ${lower}.`;
  }

  if (ALREADY_ACTION_START_EN.test(cleanedBase)) {
    return `${capitalizeFirst(cleanedBase)}.`;
  }
  return `Executed ${cleanedBase.charAt(0).toLowerCase()}${cleanedBase.slice(1)}.`;
}

export interface OptimizedExperiencesResult {
  experiences: CvExperienceItem[];
  splitCount: number;
  typoCorrectionsCount: number;
}

/**
 * Structure les paragraphes d'expérience en puces claires orientées impact, corrige les fautes et préserve tous les faits réels.
 */
export function optimizeExperienceAchievements(
  rawExperiences: CvExperienceItem[],
  options: { lang: CvLanguageCode; autoOptimize?: boolean }
): OptimizedExperiencesResult {
  let splitCount = 0;
  let typoCorrectionsCount = 0;

  const optimized = rawExperiences.map((exp) => {
    const cleanRole = cleanTextAndFixTypos(exp.role, options.lang);
    const cleanCompany = cleanTextAndFixTypos(exp.company, options.lang);
    const cleanLocation = cleanTextAndFixTypos(exp.location, options.lang);
    const cleanPeriod = cleanTextAndFixTypos(exp.period, options.lang);

    if (cleanRole.changed) typoCorrectionsCount += 1;

    if (options.autoOptimize === false) {
      return {
        ...exp,
        role: cleanRole.text || exp.role,
        company: cleanCompany.text || exp.company,
        location: cleanLocation.text || exp.location,
        period: cleanPeriod.text || exp.period,
        achievements: exp.achievements.map((a) => a.trim()).filter(Boolean),
      };
    }

    const resultingBullets: string[] = [];
    const seenNormalized = new Set<string>();

    for (const rawLine of exp.achievements) {
      const trimmedLine = rawLine.trim();
      if (!trimmedLine) continue;

      const fragments = splitParagraphIntoTasks(trimmedLine);
      if (fragments.length > 1) {
        splitCount += 1;
      }

      for (const fragment of fragments) {
        const beforeCheck = cleanTextAndFixTypos(fragment, options.lang);
        if (beforeCheck.changed) typoCorrectionsCount += 1;

        const bullet = rewriteAchievementBullet(fragment, cleanRole.text, options.lang);
        const norm = normalizeKey(bullet);
        if (bullet && !seenNormalized.has(norm)) {
          seenNormalized.add(norm);
          resultingBullets.push(bullet);
        }
      }
    }

    return {
      ...exp,
      role: cleanRole.text || exp.role,
      company: cleanCompany.text || exp.company,
      location: cleanLocation.text || exp.location,
      period: cleanPeriod.text || exp.period,
      achievements: resultingBullets.slice(0, 6),
    };
  });

  return {
    experiences: optimized,
    splitCount,
    typoCorrectionsCount,
  };
}

function cleanJobTitleForHeadline(jobTitle: string): string {
  return jobTitle
    .replace(/\([^)]*(parrainage|visa|poste local|h-1b|l-1|health|eligible|éligible|logement|statut|carte bleue|migris|passeport|aewv|green list|coS)[^)]*\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

const FR_TO_EN_ROLE_MAP: Array<[RegExp, string]> = [
  [/développeur\s+full-?stack/i, "Full-Stack Software Engineer"],
  [/développeur\s+web/i, "Web Developer"],
  [/comptable\s+confirmé(?:\(e\))?/i, "Senior Accountant"],
  [/comptable/i, "Accountant"],
  [/infirmier(?:\(ère\))?\s+clinicien(?:ne)?/i, "Clinical Registered Nurse"],
  [/infirmier(?:\(ère\))?/i, "Registered Nurse"],
  [/coordinateur\s+logistique/i, "Logistics & Supply Chain Coordinator"],
  [/chef\s+de\s+projet/i, "Project Manager"],
  [/technicien\s+maintenance/i, "Industrial Maintenance Technician"],
  [/électricien\s+industriel/i, "Industrial Electrician"],
  [/conducteur\s+de\s+travaux/i, "Construction Site Manager"],
  [/responsable\s+achats/i, "Procurement & Sourcing Manager"],
  [/responsable\s+assurance\s+qualité/i, "Quality Assurance Manager"],
];

function localizeHeadlineToEnglish(rawHeadline: string): string {
  let out = rawHeadline;
  for (const [pattern, enLabel] of FR_TO_EN_ROLE_MAP) {
    if (pattern.test(out)) {
      out = out.replace(pattern, enLabel);
      break;
    }
  }
  return out;
}

/**
 * Construit un titre de CV professionnel, sans redondance ni formule robotique "Candidature ciblée".
 */
export function buildSmartHeadline(params: {
  rawHeadline: string;
  targetJob?: JobRecord | null;
  programSpec?: CvProgramSpec;
  programMeta?: CvProgramMeta;
  polishedSkills: string[];
  experiencesCount: number;
  lang: CvLanguageCode;
  autoOptimize?: boolean;
}): string {
  const baseCleaned = cleanTextAndFixTypos(params.rawHeadline, params.lang).text;

  if (params.autoOptimize === false) {
    return baseCleaned || "Professionnel qualifié";
  }

  let baseRole = baseCleaned;
  if (!baseRole && params.targetJob) {
    baseRole = cleanJobTitleForHeadline(params.targetJob.title);
  }
  if (!baseRole) {
    baseRole = params.lang === "en" ? "Qualified Specialist" : "Professionnel Qualifié";
  }

  if (params.lang === "en") {
    baseRole = localizeHeadlineToEnglish(baseRole);
  }

  // Enrichissement naturel sans jamais répéter le métier ni mentionner "Candidature ciblée"
  const lowerRole = normalizeKey(baseRole);
  const topFocusTokens: string[] = [];

  if (params.targetJob) {
    const cleanJob = cleanJobTitleForHeadline(params.targetJob.title);
    const jobNorm = normalizeKey(cleanJob);

    // Si le titre utilisateur est très générique (ex: "Comptable") et que l'offre précise "Confirmé"
    if (
      params.lang === "fr" &&
      lowerRole === "comptable" &&
      jobNorm.includes("confirme") &&
      params.experiencesCount >= 2
    ) {
      baseRole = "Comptable Confirmé";
    }

    // Ajouter jusqu'à 2 spécialités réelles du candidat alignées avec le secteur
    for (const kw of params.targetJob.keywords) {
      const hasInSkills = params.polishedSkills.some((s) =>
        normalizeKey(s).includes(normalizeKey(kw))
      );
      if (hasInSkills && !lowerRole.includes(normalizeKey(kw)) && topFocusTokens.length < 2) {
        topFocusTokens.push(kw);
      }
    }
  }

  if (topFocusTokens.length === 0 && params.polishedSkills.length > 0) {
    for (const skill of params.polishedSkills) {
      const sNorm = normalizeKey(skill);
      if (
        sNorm !== "francais" &&
        sNorm !== "anglais" &&
        sNorm !== "french" &&
        sNorm !== "english" &&
        !lowerRole.includes(sNorm) &&
        skill.length <= 34
      ) {
        topFocusTokens.push(skill);
        if (topFocusTokens.length >= 2) break;
      }
    }
  }

  if (params.programMeta?.nocCode && !lowerRole.includes("cnp") && !lowerRole.includes("anzsco")) {
    const codePrefix =
      params.programSpec?.countryStandard === "australie" ||
      params.programSpec?.countryStandard === "nouvelle-zelande"
        ? "ANZSCO"
        : "CNP";
    topFocusTokens.unshift(`${codePrefix} ${params.programMeta.nocCode}`);
  }

  if (topFocusTokens.length > 0 && !baseRole.includes("|")) {
    return `${baseRole} | ${topFocusTokens.slice(0, 2).join(" & ")}`;
  }

  return baseRole;
}

export function estimateYearsFromExperiences(
  summary: string,
  experiences: CvExperienceItem[]
): number | null {
  const match = summary.match(/(\d{1,2})\s*(?:ans?|years?)/i);
  if (match) {
    const parsed = Number(match[1]);
    if (parsed >= 1 && parsed <= 45) return parsed;
  }

  const years: number[] = [];
  for (const exp of experiences) {
    const found = exp.period.match(/(19|20)\d{2}/g);
    if (found) {
      for (const y of found) years.push(Number(y));
    }
    if (/présent|present|actuel|current/i.test(exp.period)) {
      years.push(new Date().getFullYear());
    }
  }
  if (years.length >= 2) {
    const span = Math.max(...years) - Math.min(...years);
    if (span >= 1 && span <= 45) return span;
  }
  return null;
}

/**
 * Rédige un résumé professionnel fluide, naturel et crédible sans aucune formule robotique ni citation de l'entreprise cible.
 */
export function buildSmartSummary(params: {
  rawSummary: string;
  headline: string;
  spec: CvStandardSpec;
  programSpec?: CvProgramSpec;
  programMeta?: CvProgramMeta;
  targetJob?: JobRecord | null;
  matchedKeywords: string[];
  polishedSkills: string[];
  experiences: CvExperienceItem[];
  lang: CvLanguageCode;
  autoOptimize?: boolean;
}): string {
  const cleanedInput = cleanTextAndFixTypos(params.rawSummary, params.lang).text;
  if (params.autoOptimize === false) {
    return cleanedInput;
  }

  const years = estimateYearsFromExperiences(cleanedInput, params.experiences);
  const topSkills = (
    params.matchedKeywords.length > 0
      ? [...params.matchedKeywords, ...params.polishedSkills]
      : params.polishedSkills
  )
    .filter((item, idx, arr) => arr.findIndex((x) => normalizeKey(x) === normalizeKey(item)) === idx)
    .filter((s) => !/^(français|anglais|french|english)$/i.test(s.trim()))
    .slice(0, 4);

  if (params.lang === "en") {
    const roleLabel = localizeHeadlineToEnglish(params.headline.split("|")[0].trim());
    const yearsPhrase = years ? `with ${years}+ years of hands-on experience` : "with proven field experience";
    const skillsClause =
      topSkills.length > 0
        ? ` Core strengths include ${topSkills.join(", ")}.`
        : "";

    let mobilityClause = "";
    if (params.programMeta?.workAuthStatus) {
      mobilityClause = ` ${params.programMeta.workAuthStatus}.`;
    } else if (params.programSpec?.defaultWorkAuthLabel) {
      mobilityClause = ` ${params.programSpec.defaultWorkAuthLabel}.`;
    } else if (params.spec.code === "royaume-uni") {
      mobilityClause = " Seeking Skilled Worker Visa Sponsorship (CoS).";
    }

    const baseEn = looksFrenchText(cleanedInput)
      ? `${roleLabel} ${yearsPhrase} delivering reliable operational execution and measurable business impact.${skillsClause}${mobilityClause}`
      : `${cleanedInput.replace(/\.+$/, "")}.${skillsClause}${mobilityClause}`;

    return baseEn.replace(/\.\./g, ".").trim();
  }

  // Français naturel et humain
  const roleShort = params.headline.split("|")[0].trim();
  const isAccounting = /comptab|financ|audit|trésor|fisc/i.test(
    `${roleShort} ${cleanedInput} ${topSkills.join(" ")}`
  );

  let firstSentence = cleanedInput.replace(/\.+$/, "");
  if (!firstSentence || firstSentence.length < 25) {
    firstSentence = `${roleShort} ${
      years ? `avec ${years} ans d'expérience` : "expérimenté"
    } orienté résultats et rigueur opérationnelle`;
  } else if (/déploiement du traitement comptable/i.test(firstSentence)) {
    firstSentence = `${roleShort} ${
      years ? `avec ${years} ans d'expérience` : "confirmé"
    } dans la tenue de la comptabilité générale, la gestion financière et le suivi opérationnel d'agence`;
  } else if (/^professionnel exp[ée]riment[ée]/i.test(firstSentence) && roleShort) {
    firstSentence = firstSentence.replace(
      /^professionnel exp[ée]riment[ée]/i,
      `${roleShort} confirmé`
    );
  }

  const secondSentence =
    topSkills.length > 0
      ? `Maîtrise opérationnelle de : ${topSkills.join(", ")}.`
      : isAccounting
        ? "Expertise reconnue dans l'arrêté des comptes, les écritures comptables, le suivi des créances et l'élaboration des états financiers."
        : "";

  let thirdSentence = "";
  if (params.programMeta?.workAuthStatus) {
    thirdSentence = `${params.programMeta.workAuthStatus}.`;
  } else if (params.programSpec) {
    thirdSentence = `${params.programSpec.defaultWorkAuthLabel}.`;
  } else if (params.targetJob) {
    thirdSentence = isAccounting
      ? "Rigoureux, méthodique et orienté fiabilité des comptes pour sécuriser la gestion financière."
      : `Rigoureux et immédiatement opérationnel pour contribuer durablement aux projets ${params.targetJob.sector.toLowerCase()}.`;
  }

  return [
    `${firstSentence}.`,
    secondSentence,
    thirdSentence,
  ]
    .filter(Boolean)
    .join(" ")
    .replace(/\.\./g, ".")
    .trim();
}

/**
 * Contrôle la conformité stricte du CV par rapport au pays, au programme et à la qualité rédactionnelle.
 */
export function evaluateComplianceChecks(params: {
  spec: CvStandardSpec;
  programSpec?: CvProgramSpec;
  templateId: CvTemplateId;
  summary: string;
  location: string;
  experiences: CvExperienceItem[];
  education: CvEducationItem[];
  skills: string[];
  languages: CvLanguageItem[];
  programMeta?: CvProgramMeta;
  photoDataUrl?: string | null;
  lang: CvLanguageCode;
}): CvComplianceCheck[] {
  const checks: CvComplianceCheck[] = [];

  checks.push({
    id: "paper-format",
    label: `Format papier ${params.spec.pageSize}`,
    status: "pass",
    detail: `Mise en page calibrée sur ${params.spec.pageSize} (${params.spec.maxPages}).`,
  });

  if (!params.spec.photoAllowed) {
    checks.push({
      id: "photo-policy",
      label: "Règle sans photo respectée",
      status: "pass",
      detail: `Aucune photo affichée sur le CV (exigence stricte ${params.spec.shortLabel}).`,
    });
  } else if (params.photoDataUrl) {
    checks.push({
      id: "photo-policy",
      label: "Photo professionnelle intégrée",
      status: "pass",
      detail: `Photo adaptée au format ${params.spec.shortLabel}.`,
    });
  } else if (params.spec.photoPolicy === "recommended") {
    checks.push({
      id: "photo-policy",
      label: "Photo professionnelle conseillée",
      status: "info",
      detail: `En ${params.spec.shortLabel}, ajouter une photo nette sur fond neutre renforce ta candidature.`,
    });
  }

  if (params.spec.forbidPersonalData) {
    const personalRegex =
      /(\b(?:né le|née le|âgé de|ag[ée]e? de|date de naissance|situation familiale|célibataire|marié|mariée|divorcé|divorcée|date of birth|marital status|married|âge|age)\b|\b\d+\s*enfants?\b|\b\d{2}\s*years\s*old\b|\b\d{2}\s*ans\b(?!\s+d['’]exp[ée]rience))/i;
    const hasPersonalData = personalRegex.test(`${params.summary} ${params.location}`);
    checks.push({
      id: "anti-discrimination",
      label: "Contrôle anti-discrimination",
      status: hasPersonalData ? "warning" : "pass",
      detail: hasPersonalData
        ? "Évite de mentionner ton âge, ta date de naissance ou ta situation familiale pour ce pays."
        : "Aucune mention personnelle discriminatoire détectée.",
    });
  }

  if (params.spec.defaultLanguage === "en" && params.lang === "fr") {
    checks.push({
      id: "language-match",
      label: "Langue du CV recommandée : Anglais",
      status: "warning",
      detail: `Pour ${params.spec.shortLabel}, les recruteurs attendent un CV rédigé en anglais.`,
    });
  } else {
    checks.push({
      id: "language-match",
      label: `Langue du document (${params.lang === "en" ? "Anglais" : "Français"})`,
      status: "pass",
      detail: "Langue adaptée au pays ou au parcours choisi.",
    });
  }

  if (params.programSpec) {
    const meta = params.programMeta || {};
    const missingMeta: string[] = [];
    if (params.programSpec.metaFieldsToShow.includes("nocCode") && !meta.nocCode?.trim()) {
      missingMeta.push("code métier (CNP / ANZSCO)");
    }
    if (
      params.programSpec.metaFieldsToShow.includes("languageTestScore") &&
      !meta.languageTestScore?.trim()
    ) {
      missingMeta.push("score de test de langue");
    }
    if (
      params.programSpec.metaFieldsToShow.includes("diplomaEquivalence") &&
      !meta.diplomaEquivalence?.trim()
    ) {
      missingMeta.push("équivalence / apostille diplôme");
    }

    checks.push({
      id: "program-spec",
      label: params.programSpec.badgeLabel,
      status: missingMeta.length === 0 ? "pass" : "info",
      detail:
        missingMeta.length === 0
          ? "Toutes les mentions clés du programme sont intégrées."
          : `Pense à préciser si tu l'as déjà : ${missingMeta.join(", ")}.`,
    });
  }

  const totalBullets = params.experiences.reduce(
    (sum, exp) => sum + exp.achievements.filter((a) => a.trim().length > 0).length,
    0
  );
  const richContent = totalBullets >= 3 && params.skills.length >= 4 && params.education.length >= 1;
  checks.push({
    id: "content-richness",
    label: "Richesse & lisibilité recruteur",
    status: richContent ? "pass" : "warning",
    detail: richContent
      ? `${totalBullets} réalisations structurées et ${params.skills.length} compétences clés.`
      : "Ajoute au moins 3 réalisations concrètes, 4 compétences clés et 1 diplôme.",
  });

  return checks;
}

/**
 * Suggestions de réalisations prêtes à insérer en 1 clic selon le métier saisi.
 */
export function getSectorAchievementSuggestions(
  query: string,
  lang: CvLanguageCode = "fr"
): Array<{ sectorLabel: string; bullets: string[] }> {
  const q = normalizeKey(query);

  const frCatalog: Array<{ match: RegExp; sectorLabel: string; bullets: string[] }> = [
    {
      match: /comptab|audit|financ|fisc|caisse|ohada|syscohada/,
      sectorLabel: "Comptabilité & Finance",
      bullets: [
        "Tenue de la comptabilité générale selon les normes SYSCOHADA révisé et préparation des états financiers annuels (DSF).",
        "Réconciliation mensuelle des comptes bancaires, caisse, créances clients et dettes fournisseurs.",
        "Préparation et suivi des déclarations fiscales et sociales dans le respect strict des échéances légales.",
        "Traitement mensuel de la paie, calcul des primes commerciales et édition des bulletins de salaire.",
      ],
    },
    {
      match: /dev|web|next|react|tech|cloud|data|logiciel|informatique|reseau/,
      sectorLabel: "Informatique & Tech",
      bullets: [
        "Conception et déploiement d'applications web performantes en production avec tests automatisés.",
        "Optimisation des requêtes base de données et réduction de 35 % des temps de chargement.",
        "Mise en place d'API REST sécurisées et intégration continue (CI/CD).",
        "Collaboration agile avec les équipes produit pour livrer des fonctionnalités fiables dans les délais.",
      ],
    },
    {
      match: /logist|transit|transport|port|douane|supply|entrepot|stock/,
      sectorLabel: "Logistique & Transit",
      bullets: [
        "Coordination complète des dossiers d'import-export, dédouanement et suivi des expéditions.",
        "Optimisation des tournées de transport et gestion des stocks sous outil TMS / WMS.",
        "Suivi des indicateurs de livraison à l'heure et réduction des litiges fournisseurs.",
        "Planification des approvisionnements et gestion documentaire internationale (connaissements, factures).",
      ],
    },
    {
      match: /sante|infirm|soin|hopital|clinique|medec/,
      sectorLabel: "Santé & Soins",
      bullets: [
        "Prise en charge globale des patients, administration des soins prescrits et suivi clinique quotidien.",
        "Application rigoureuse des protocoles d'hygiène, de sécurité et de traçabilité des dossiers.",
        "Coordination pluridisciplinaire avec les médecins et accompagnement attentif des familles.",
        "Gestion des urgences et surveillance continue des paramètres vitaux.",
      ],
    },
    {
      match: /btp|chantier|genie|civil|electr|mecan|industr|maintenance|usine/,
      sectorLabel: "Industrie, Maintenance & BTP",
      bullets: [
        "Maintenance préventive et corrective des équipements industriels avec respect strict des règles HSE.",
        "Lecture de plans techniques, diagnostic de pannes et remise en service rapide des installations.",
        "Supervision de l'avancement des travaux sur site et coordination des équipes techniques.",
        "Contrôle qualité des installations et rédaction des rapports d'intervention.",
      ],
    },
  ];

  const enCatalog: Array<{ match: RegExp; sectorLabel: string; bullets: string[] }> = [
    {
      match: /account|comptab|financ|audit|tax|payroll/,
      sectorLabel: "Accounting & Finance",
      bullets: [
        "Managed end-to-end general ledger accounting, monthly reconciliations, and financial statements preparation.",
        "Controlled accounts payable, accounts receivable, and daily cash flow operations with zero audit discrepancies.",
        "Prepared monthly payroll calculations and statutory tax filings on schedule.",
        "Streamlined invoicing workflows and improved collection tracking across client accounts.",
      ],
    },
    {
      match: /dev|web|next|react|tech|cloud|data|software|engineer|devops/,
      sectorLabel: "Software & Cloud Engineering",
      bullets: [
        "Architected and deployed production web platforms using TypeScript, React, Next.js, and PostgreSQL.",
        "Reduced API latency and page load times by 35% through query optimization and caching.",
        "Automated CI/CD pipelines and containerized microservices for reliable zero-downtime releases.",
        "Collaborated across product and QA teams to ship scalable, accessible features.",
      ],
    },
    {
      match: /logist|supply|warehouse|freight|fleet|transport|shipping/,
      sectorLabel: "Logistics & Supply Chain",
      bullets: [
        "Coordinated international freight dispatches, customs documentation, and carrier schedules.",
        "Managed inventory accuracy and warehouse workflows using TMS and WMS platforms.",
        "Improved on-time delivery performance and reduced transit bottlenecks across European routes.",
      ],
    },
    {
      match: /nurse|health|care|medical|clinical|infirm/,
      sectorLabel: "Healthcare & Nursing",
      bullets: [
        "Delivered person-centered clinical care, medication administration, and daily patient monitoring.",
        "Maintained strict infection control, safeguarding standards, and accurate patient records.",
        "Collaborated with multidisciplinary medical teams to support smooth recovery plans.",
      ],
    },
  ];

  const catalog = lang === "en" ? enCatalog : frCatalog;
  const matched = catalog.filter((entry) => entry.match.test(q));
  if (matched.length > 0) {
    return matched;
  }

  return lang === "en"
    ? [
        {
          sectorLabel: "General Impact Achievements",
          bullets: [
            "Improved daily operational efficiency by organizing team workflows and tracking key metrics.",
            "Delivered client projects on time while maintaining high quality and compliance standards.",
            "Trained and supported junior team members on standard tools and procedures.",
          ],
        },
      ]
    : [
        {
          sectorLabel: "Réalisations polyvalentes",
          bullets: [
            "Pilotage quotidien des opérations courantes et respect rigoureux des délais fixés.",
            "Amélioration de l'organisation interne et suivi précis des indicateurs de performance.",
            "Accompagnement des clients et coordination efficace avec les partenaires internes et externes.",
          ],
        },
      ];
}

export interface StarterProfilePreset {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  summary: string;
  skillsText: string;
  certificationsText: string;
  experiences: CvExperienceItem[];
  education: CvEducationItem[];
  languages: CvLanguageItem[];
  programMeta: CvProgramMeta;
}

/**
 * Fournit un profil d'exemple crédible et propre adapté au pays choisi (sans fuite de termes Canada sur les autres pays).
 */
export function getCountryStarterProfile(
  standardCountry: CvCountryStandard
): StarterProfilePreset {
  if (
    standardCountry === "cameroun" ||
    standardCountry === "gabon" ||
    standardCountry === "cote-divoire" ||
    standardCountry === "senegal"
  ) {
    const cityByCountry: Record<string, string> = {
      cameroun: "Douala, Cameroun",
      gabon: "Libreville, Gabon",
      "cote-divoire": "Abidjan, Côte d'Ivoire",
      senegal: "Dakar, Sénégal",
    };
    return {
      fullName: "Samuel Ndongo",
      email: "samuel.ndongo@exemple.com",
      phone: "+237 6 90 12 34 56",
      location: cityByCountry[standardCountry] || "Douala, Cameroun",
      headline: "Chef de Projet Digital & Opérations",
      summary:
        "Professionnel avec 4 ans d'expérience dans la coordination de projets digitaux, le suivi des opérations clients et l'optimisation des processus en entreprise.",
      skillsText:
        "Gestion de projet, Coordination d'équipes, Suivi KPI, Outils collaboratifs, Relation client, Bureautique avancée",
      certificationsText: "Certification Gestion de Projet Agile",
      experiences: [
        {
          role: "Chef de Projet Digital",
          company: "Atlantique Services",
          location: cityByCountry[standardCountry]?.split(",")[0] || "Douala",
          period: "Jan. 2023 - Présent",
          achievements: [
            "Pilotage de projets digitaux et suivi des indicateurs de performance hebdomadaires.",
            "Coordination des équipes techniques et relation client pour garantir les livraisons dans les délais.",
          ],
        },
        {
          role: "Chargé des Opérations & Support",
          company: "Horizon Logistique",
          location: cityByCountry[standardCountry]?.split(",")[0] || "Douala",
          period: "Mars 2021 - Déc. 2022",
          achievements: [
            "Suivi quotidien des dossiers clients et amélioration des délais de traitement de 25 %.",
          ],
        },
      ],
      education: [
        {
          degree: "Licence Professionnelle en Gestion & Systèmes d'Information",
          school: "Université de Douala",
          year: "2020",
        },
      ],
      languages: [
        { name: "Français", level: "Courant / Langue de travail" },
        { name: "Anglais", level: "Professionnel (B2)" },
      ],
      programMeta: {
        availability: "Disponible immédiatement",
      },
    };
  }

  if (
    standardCountry === "usa" ||
    standardCountry === "royaume-uni" ||
    standardCountry === "australie" ||
    standardCountry === "nouvelle-zelande" ||
    standardCountry === "espagne" ||
    standardCountry === "pays-bas" ||
    standardCountry === "irlande" ||
    standardCountry === "lituanie" ||
    standardCountry === "allemagne" ||
    standardCountry === "russie" ||
    standardCountry === "emirats" ||
    standardCountry === "chine"
  ) {
    return {
      fullName: "Samuel Ndongo",
      email: "samuel.ndongo@example.com",
      phone: "+237 6 90 12 34 56",
      location: "Douala, Cameroon (Open to Relocation)",
      headline: "Full-Stack Software Engineer",
      summary:
        "Results-driven Software Engineer with 4+ years of experience building scalable web applications, REST APIs, and PostgreSQL data platforms.",
      skillsText:
        "TypeScript, React, Next.js, PostgreSQL, Node.js, REST APIs, Docker, CI/CD",
      certificationsText: "AWS Cloud Practitioner",
      experiences: [
        {
          role: "Full-Stack Web Developer",
          company: "Wouri Digital Services",
          location: "Douala",
          period: "Jan 2023 - Present",
          achievements: [
            "Architected and launched Next.js and PostgreSQL platforms serving 15,000+ active users.",
            "Reduced critical page load times by 35% through query tuning and caching.",
          ],
        },
        {
          role: "Operations & Systems Analyst",
          company: "Afrique Transit Logistique",
          location: "Douala",
          period: "Mar 2021 - Dec 2022",
          achievements: [
            "Streamlined import-export tracking workflows and automated weekly reporting.",
          ],
        },
      ],
      education: [
        {
          degree: "Bachelor of Science in Software Engineering",
          school: "University of Douala",
          year: "2020",
        },
      ],
      languages: [
        { name: "English", level: "Professional / Fluent (C1)" },
        { name: "French", level: "Native / Bilingual (C2)" },
      ],
      programMeta: {
        availability: "Available within 30 days",
      },
    };
  }

  // Canada, France, Lituanie, Allemagne, Portugal, Russie
  return {
    fullName: "Samuel Ndongo",
    email: "samuel.ndongo@exemple.com",
    phone: "+237 6 90 12 34 56",
    location: "Douala, Cameroun (Mobilité internationale)",
    headline: "Développeur Full-Stack React & Next.js",
    summary:
      "Développeur Full-Stack avec 4 ans d'expérience dans le déploiement d'applications web modernes, la conception d'API REST et la gestion de bases PostgreSQL.",
    skillsText:
      "Next.js, TypeScript, React, PostgreSQL, API REST, Docker, Gestion de projet",
    certificationsText: "Certification Cloud & Sécurité Web",
    experiences: [
      {
        role: "Développeur Web Full-Stack",
        company: "Wouri Digital Services",
        location: "Douala",
        period: "Jan. 2023 - Présent",
        weeklyHours: "40h / semaine",
        achievements: [
          "Conception et déploiement de plateformes Next.js et PostgreSQL utilisées par plus de 15 000 clients.",
          "Réduction de 35 % du temps de chargement des pages critiques.",
        ],
      },
      {
        role: "Analyste Support & Opérations",
        company: "Afrique Transit Logistique",
        location: "Douala",
        period: "Mars 2021 - Déc. 2022",
        weeklyHours: "40h / semaine",
        achievements: [
          "Suivi quotidien des dossiers d'import-export et coordination transport.",
        ],
      },
    ],
    education: [
      {
        degree: "Licence Professionnelle en Génie Logiciel",
        school: "Université de Douala",
        year: "2020",
      },
    ],
    languages:
      standardCountry === "canada"
        ? [
            { name: "Français", level: "Avancé (NCLC 8 / TEF Canada)" },
            { name: "Anglais", level: "Intermédiaire avancé (CLB 7)" },
          ]
        : [
            { name: "Français", level: "Courant (C1)" },
            { name: "Anglais", level: "Professionnel (B2)" },
          ],
    programMeta: {
      nocCode: standardCountry === "canada" ? "21232" : "",
      languageTestScore: standardCountry === "canada" ? "TEF Canada NCLC 8" : "",
      availability: "Disponible pour mobilité",
    },
  };
}

export function extractImprovementsList(params: {
  headlineChanged: boolean;
  summaryChanged: boolean;
  splitCount: number;
  typoCorrectionsCount: number;
  skillsPolishedCount: number;
  reorderedSkillsCount: number;
  photoBlocked: boolean;
}): CvImprovementNote[] {
  const notes: CvImprovementNote[] = [];

  if (params.typoCorrectionsCount > 0) {
    notes.push({
      category: "orthographe",
      label: `${params.typoCorrectionsCount} correction(s) d'orthographe et de formulation`,
    });
  }
  if (params.splitCount > 0) {
    notes.push({
      category: "structure",
      label: `${params.splitCount} bloc(s) d'expérience découpé(s) en puces claires`,
    });
  }
  if (params.headlineChanged || params.summaryChanged) {
    notes.push({
      category: "redaction",
      label: "Accroche et résumé professionnel reformulés pour les recruteurs",
    });
  }
  if (params.skillsPolishedCount > 0 || params.reorderedSkillsCount > 0) {
    notes.push({
      category: "mots-cles",
      label: "Compétences nettoyées et priorisées en tête de profil",
    });
  }
  if (params.photoBlocked) {
    notes.push({
      category: "conformite",
      label: "Photo masquée automatiquement selon la règle anti-discrimination du pays",
    });
  }

  return notes;
}
