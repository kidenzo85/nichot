import type { Locale } from "@/lib/i18n/config";
import type {
  CvCountryStandard,
  CvEducationItem,
  CvExperienceItem,
  CvLanguageItem,
  JobRecord,
} from "@/types/domain";

export interface CvStandardSpec {
  code: CvCountryStandard;
  label: string;
  flag: string;
  pageSize: "Lettre US" | "US Letter" | "A4";
  photoAllowed: boolean;
  photoGuidance: string;
  maxPages: string;
  atsTips: string[];
  headerOrder: string;
  dateNotice: string;
}

export const CV_STANDARD_SPECS: Record<CvCountryStandard, CvStandardSpec> = {
  canada: {
    code: "canada",
    label: "Format Canada (ATS Nord-Américain)",
    flag: "🇨🇦",
    pageSize: "Lettre US",
    photoAllowed: false,
    photoGuidance: "Photo et date de naissance strictement déconseillées (règle anti-discrimination).",
    maxPages: "1 à 2 pages",
    atsTips: [
      "Utiliser des verbes d'action et des résultats chiffrés (%, $, délais).",
      "Aligner l'intitulé du poste avec la classification CNP / NOC canadienne.",
      "Placer les compétences clés et langues officielles (Français / Anglais) en haut.",
    ],
    headerOrder: "Nom complet · Ville/Pays · Téléphone · Courriel · Résumé · Compétences · Expériences · Études",
    dateNotice: "Format Mois Année (ex: Jan. 2023 - Présent)",
  },
  lituanie: {
    code: "lituanie",
    label: "Format Lituanie / Union Européenne (Europass Moderne)",
    flag: "🇱🇹",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Photo professionnelle neutre acceptée, surtout dans l'industrie et la logistique.",
    maxPages: "2 pages",
    atsTips: [
      "Mentionner explicitement les niveaux de langue CECRL (A1 à C2) en anglais et français/lituanien.",
      "Indiquer la disponibilité immédiate et la capacité à obtenir un permis de travail UE.",
      "Décrire les outils, logiciels, permis ou habilitations techniques reconnus en Europe.",
    ],
    headerOrder: "Identité · Langues CECRL · Profil · Expérience professionnelle · Formation · Certifications",
    dateNotice: "Format MM/AAAA",
  },
  france: {
    code: "france",
    label: "Format France (Sobre & Synthétique)",
    flag: "🇫🇷",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Photo sobre facultative sur fond neutre, aucune mention familiale obligatoire.",
    maxPages: "1 page (ou 2 si +7 ans d'expérience)",
    atsTips: [
      "Mettre un titre de poste clair correspondant exactement à la fiche visée.",
      "Préciser le niveau de diplôme (Bac+2, Bac+3, Bac+5 / Master) pour les seuils Passeport Talent.",
      "Valoriser l'autonomie, les résultats mesurables et la maîtrise des outils métiers.",
    ],
    headerOrder: "Titre du poste · Coordonnées · Accroche · Compétences · Expériences · Formation",
    dateNotice: "Format Mois Année",
  },
  cameroun: {
    code: "cameroun",
    label: "Format Cameroun & Afrique Francophone",
    flag: "🇨🇲",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Photo d'identité professionnelle appréciée ; ville et disponibilité précisées.",
    maxPages: "1 à 2 pages",
    atsTips: [
      "Mettre en avant les diplômes officiels, attestations et stages ou missions réalisées.",
      "Inclure une rubrique Langues (Français / Anglais) très demandée à Douala et Yaoundé.",
      "Ajouter la mention « Références disponibles sur demande » en pied de page.",
    ],
    headerOrder: "Identité & Contact · Objectif · Formations · Expériences · Compétences · Langues · Références",
    dateNotice: "Format Mois Année",
  },
  allemagne: {
    code: "allemagne",
    label: "Format Allemagne (Lebenslauf Structuré)",
    flag: "🇩🇪",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Photo professionnelle sobre fortement appréciée dans le Lebenslauf allemand.",
    maxPages: "2 pages",
    atsTips: [
      "Aucune période vide sans explication ; chronologie inversée rigoureuse.",
      "Préciser l'équivalence Anabin / ZAB du diplôme si déjà vérifiée.",
      "Indiquer clairement le niveau d'allemand (A2/B1/B2) et d'anglais.",
    ],
    headerOrder: "Données personnelles · Profil · Expériences · Formation · Langues & Certifications",
    dateNotice: "Format MM/AAAA",
  },
  chine: {
    code: "chine",
    label: "Format Chine (International & Visa Z)",
    flag: "🇨🇳",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Photo portrait professionnelle recommandée ; préciser la nationalité et les années d'expérience post-diplôme.",
    maxPages: "1 à 2 pages",
    atsTips: [
      "Le Visa Z exige souvent un Bac+3/Licence + 2 ans d'expérience vérifiable : mettez les dates exactes.",
      "Mettre en avant les certifications internationales (TEFL, PMP, AWS, ingénierie) et le niveau HSK/Anglais.",
      "Rédiger avec des résultats clairs, projets internationaux et mobilité géographique.",
    ],
    headerOrder: "Photo & Identité · Éligibilité Visa Z · Résumé · Expérience · Diplômes · Langues",
    dateNotice: "Format AAAA.MM",
  },
  russie: {
    code: "russie",
    label: "Format Russie (Spécialiste & HQS)",
    flag: "🇷🇺",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Photo professionnelle standard recommandée avec mention de mobilité et de spécialisation.",
    maxPages: "1 à 2 pages",
    atsTips: [
      "Décrire précisément la spécialité technique (ingénierie, IT, médecine, logistique, commerce).",
      "Indiquer les langues parlées (Russe, Anglais, Français) et l'expérience sur projets d'envergure.",
      "Souligner la disponibilité pour relocalisation à Moscou, Saint-Pétersbourg ou Kazan.",
    ],
    headerOrder: "Identité & Mobilité · Poste ciblé · Expériences clés · Diplômes · Langues",
    dateNotice: "Format MM.AAAA",
  },
  usa: {
    code: "usa",
    label: "Format États-Unis (Resume ATS 1 Page)",
    flag: "🇺🇸",
    pageSize: "Lettre US",
    photoAllowed: false,
    photoGuidance: "Aucune photo, aucun âge, aucun état civil (conformité EEOC stricte).",
    maxPages: "1 page (2 pages si cadre senior)",
    atsTips: [
      "Chaque point d'expérience suit la formule : Action + Outil + Impact mesurable.",
      "Inclure les mots-clés exacts de l'annonce pour passer les filtres Greenhouse / Lever.",
      "Format une colonne sobre sans graphiques ni barres de progression.",
    ],
    headerOrder: "Name · Contact · Summary · Skills · Experience · Education",
    dateNotice: "Format MMM YYYY",
  },
  australie: {
    code: "australie",
    label: "Format Australie & Nouvelle-Zélande",
    flag: "🇦🇺",
    pageSize: "A4",
    photoAllowed: false,
    photoGuidance: "Pas de photo, pas de date de naissance ni statut familial (anti-discrimination).",
    maxPages: "2 à 3 pages (détail technique apprécié)",
    atsTips: [
      "Préciser le code métier ANZSCO et les licences/habilitations techniques (White Card, électrique, etc.).",
      "Indiquer clairement le niveau d'anglais (IELTS / PTE Academic).",
      "Décrire les réalisations concrètes et projets industriels ou de santé.",
    ],
    headerOrder: "Name · Contact · Career Summary · Key Skills · Employment History · Qualifications",
    dateNotice: "Format MMM YYYY",
  },
  "royaume-uni": {
    code: "royaume-uni",
    label: "Format Royaume-Uni (UK CV Standard)",
    flag: "🇬🇧",
    pageSize: "A4",
    photoAllowed: false,
    photoGuidance: "Photo déconseillée (égalité des chances UK) ; 2 pages maximum.",
    maxPages: "2 pages",
    atsTips: [
      "Mettre en évidence la mention « Right to Work / Seeking Skilled Worker Sponsorship (CoS) ».",
      "Quantifier l'impact de chaque expérience avec des chiffres clairs.",
      "Mentionner le score IELTS UKVI ou l'enregistrement professionnel (NMC, GMC, etc.).",
    ],
    headerOrder: "Personal Details · Personal Statement · Key Skills · Work History · Education",
    dateNotice: "Format MMM YYYY",
  },
  portugal: {
    code: "portugal",
    label: "Format Portugal (Europass / Moderne A4)",
    flag: "🇵🇹",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Photo professionnelle neutre acceptée ; préciser les langues parlées (Portugais, Anglais, Français).",
    maxPages: "1 à 2 pages",
    atsTips: [
      "Indiquer la disponibilité pour s'installer au Portugal et le numéro NIF si déjà obtenu.",
      "Préciser les niveaux de langue CECRL (Français, Anglais, Portugais).",
      "Valoriser l'expérience en hôtellerie, BTP, logistique ou informatique.",
    ],
    headerOrder: "Identité · Langues CECRL · Résumé · Expériences · Formation",
    dateNotice: "Format MM/AAAA",
  },
  emirats: {
    code: "emirats",
    label: "Format Émirats / Dubaï (International Gulf CV)",
    flag: "🇦🇪",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Photo portrait professionnelle soignée recommandée ; indiquer la disponibilité et la nationalité si utile pour le quota visa.",
    maxPages: "2 pages",
    atsTips: [
      "Souligner l'expérience en environnement international multiculturel et l'anglais courant.",
      "Préciser que le diplôme est attesté ou prêt pour attestation MOFAIC.",
      "Mettre en avant le permis de conduire international si poste commercial ou terrain.",
    ],
    headerOrder: "Photo & Contact · Executive Summary · Core Skills · Experience · Education · Languages",
    dateNotice: "Format MMM YYYY",
  },
};

export const CV_STANDARD_SPECS_EN: Record<CvCountryStandard, CvStandardSpec> = {
  canada: {
    code: "canada",
    label: "Canada Format (North American ATS Resume)",
    flag: "🇨🇦",
    pageSize: "US Letter",
    photoAllowed: false,
    photoGuidance: "Never include a headshot, age, or marital status (strict anti-discrimination standard).",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Start every bullet with strong action verbs and measurable metrics (%, $, turnaround time).",
      "Align your job title with the official Canadian NOC 2021 TEER occupation title.",
      "Place core technical skills and official languages (English / French) near the top.",
    ],
    headerOrder: "Full Name · City/Country · Phone · Email · Summary · Core Skills · Experience · Education",
    dateNotice: "Format MMM YYYY (e.g., Jan 2023 - Present)",
  },
  lituanie: {
    code: "lituanie",
    label: "Lithuania / EU Format (Modern Europass)",
    flag: "🇱🇹",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Neutral professional headshot accepted, especially across manufacturing and logistics.",
    maxPages: "2 pages",
    atsTips: [
      "Explicitly state CEFR language levels (A1-C2) for English, French, or Lithuanian.",
      "Mention immediate availability and eligibility for an EU/Lithuanian work permit.",
      "List European-recognized tools, software stacks, licenses, or safety certifications.",
    ],
    headerOrder: "Identity · CEFR Languages · Profile · Work Experience · Education · Certifications",
    dateNotice: "Format MM/YYYY",
  },
  france: {
    code: "france",
    label: "France Format (Clean & Concise 1-2 Pages)",
    flag: "🇫🇷",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Optional neutral headshot; omit family details.",
    maxPages: "1 page (or 2 if 7+ years experience)",
    atsTips: [
      "Use a clear target job title matching the employer posting.",
      "State degree equivalence (Bachelor's / Master's) to qualify for Talent Residence Permit thresholds.",
      "Highlight autonomy, measurable deliverables, and industry-standard tools.",
    ],
    headerOrder: "Target Title · Contact · Profile · Skills · Work Experience · Education",
    dateNotice: "Format MMM YYYY",
  },
  cameroun: {
    code: "cameroun",
    label: "Cameroon & Central Africa Format",
    flag: "🇨🇲",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Professional portrait photo welcomed; include city and notice period.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Highlight official diplomas, vocational certificates, and field internships.",
      "Include a clear Bilingual section (English / French), highly valued in Douala and Yaounde.",
      "Add 'References available upon request' at the bottom.",
    ],
    headerOrder: "Contact · Objective · Education · Work Experience · Skills · Languages · References",
    dateNotice: "Format MMM YYYY",
  },
  allemagne: {
    code: "allemagne",
    label: "Germany Format (Structured Lebenslauf)",
    flag: "🇩🇪",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Clean studio headshot strongly valued in German CV culture.",
    maxPages: "2 pages",
    atsTips: [
      "Explain any employment gaps clearly; use strict reverse-chronological dates.",
      "Note Anabin / ZAB degree recognition status if already completed.",
      "Clearly specify German (A2/B1/B2) and English CEFR proficiency.",
    ],
    headerOrder: "Personal Details · Profile · Work Experience · Education · Languages & Certifications",
    dateNotice: "Format MM/YYYY",
  },
  chine: {
    code: "chine",
    label: "China Format (International & Z-Visa)",
    flag: "🇨🇳",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Professional headshot recommended; state nationality and post-graduation years.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Category B Z-Visa requires a Bachelor's degree plus 2 years verifiable work history: list exact dates.",
      "Feature global credentials (TEFL, PMP, AWS, engineering) and HSK/English scores.",
      "Emphasize cross-border project delivery and geographic mobility.",
    ],
    headerOrder: "Photo & Details · Z-Visa Eligibility · Summary · Experience · Degrees · Languages",
    dateNotice: "Format YYYY.MM",
  },
  russie: {
    code: "russie",
    label: "Russia Format (Specialist & HQS)",
    flag: "🇷🇺",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Standard professional headshot recommended along with relocation readiness.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Detail exact technical specialty (engineering, IT, healthcare, logistics, trade).",
      "List spoken languages (Russian, English, French) and large-scale industrial project delivery.",
      "State relocation readiness for Moscow, Saint Petersburg, or Kazan.",
    ],
    headerOrder: "Details & Mobility · Target Role · Key Experience · Degrees · Languages",
    dateNotice: "Format MM.YYYY",
  },
  usa: {
    code: "usa",
    label: "USA Format (1-Page ATS Resume)",
    flag: "🇺🇸",
    pageSize: "US Letter",
    photoAllowed: false,
    photoGuidance: "Zero photos, zero age, zero marital status (strict EEOC compliance).",
    maxPages: "1 page (2 pages for senior executives)",
    atsTips: [
      "Follow Action + Tool + Quantified Impact on every bullet point.",
      "Mirror exact keywords from the posting to pass Greenhouse and Lever parsers.",
      "Stick to a single-column layout without skill bars or graphics.",
    ],
    headerOrder: "Name · Contact · Summary · Skills · Experience · Education",
    dateNotice: "Format MMM YYYY",
  },
  australie: {
    code: "australie",
    label: "Australia & New Zealand Format",
    flag: "🇦🇺",
    pageSize: "A4",
    photoAllowed: false,
    photoGuidance: "No headshot, date of birth, or marital status (anti-discrimination compliance).",
    maxPages: "2 to 3 pages (technical project detail expected)",
    atsTips: [
      "Include your ANZSCO occupation code and local trade/safety licenses.",
      "State English test scores (IELTS / PTE Academic) clearly.",
      "Detail measurable industrial, mining, tech, or healthcare outcomes.",
    ],
    headerOrder: "Name · Contact · Career Summary · Key Skills · Employment History · Qualifications",
    dateNotice: "Format MMM YYYY",
  },
  "royaume-uni": {
    code: "royaume-uni",
    label: "United Kingdom Format (UK Standard CV)",
    flag: "🇬🇧",
    pageSize: "A4",
    photoAllowed: false,
    photoGuidance: "No photo recommended (UK Equality Act standards); strictly max 2 pages.",
    maxPages: "2 pages",
    atsTips: [
      "Include 'Seeking Skilled Worker Sponsorship (CoS)' clearly in your headline or summary.",
      "Quantify achievements using metrics, revenue saved, or team KPIs.",
      "Note IELTS UKVI score or UK regulatory registration (NMC, GMC, etc.).",
    ],
    headerOrder: "Personal Details · Personal Statement · Key Skills · Work History · Education",
    dateNotice: "Format MMM YYYY",
  },
  portugal: {
    code: "portugal",
    label: "Portugal Format (Modern Europass A4)",
    flag: "🇵🇹",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Neutral professional photo accepted; state spoken languages clearly.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "State relocation availability and NIF tax number if already issued.",
      "List CEFR levels for English, Portuguese, and French.",
      "Highlight hospitality, construction, logistics, or tech experience.",
    ],
    headerOrder: "Identity · CEFR Languages · Summary · Work Experience · Education",
    dateNotice: "Format MM/YYYY",
  },
  emirats: {
    code: "emirats",
    label: "UAE / Dubai Format (International Gulf CV)",
    flag: "🇦🇪",
    pageSize: "A4",
    photoAllowed: true,
    photoGuidance: "Polished professional portrait recommended; state notice period and nationality for visa quota clarity.",
    maxPages: "2 pages",
    atsTips: [
      "Emphasize multicultural international teamwork and fluent business English.",
      "Mention MOFAIC degree attestation status or readiness.",
      "Note clean international driving license if applying for field or commercial roles.",
    ],
    headerOrder: "Photo & Contact · Executive Summary · Core Skills · Experience · Education · Languages",
    dateNotice: "Format MMM YYYY",
  },
};

export function getCvStandardSpecs(
  locale: Locale = "fr"
): Record<CvCountryStandard, CvStandardSpec> {
  return locale === "en" ? CV_STANDARD_SPECS_EN : CV_STANDARD_SPECS;
}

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
  locale?: Locale;
}

export interface GeneratedCvOutput {
  atsScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  optimizedHeadline: string;
  optimizedSummary: string;
  prioritizedSkills: string[];
  coverLetter: string;
  standardTips: string[];
}

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

/**
 * Calcule l'adéquation ATS et fabrique un CV aligné sur le format du pays et l'offre ciblée.
 */
export function buildTailoredCv(input: CvGenerationInput): GeneratedCvOutput {
  const isEn = input.locale === "en";
  const spec = getCvStandardSpecs(input.locale ?? "fr")[input.standardCountry];
  const job = input.targetJob ?? null;

  const userCorpus = normalizeToken(
    [
      input.headline,
      input.summary,
      ...input.skills,
      ...input.experiences.flatMap((e) => [e.role, ...e.achievements]),
      ...input.languages.map((l) => l.name),
    ].join(" ")
  );

  let atsScore = 68;
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  if (job) {
    const jobKeywords = Array.from(
      new Set([...job.keywords, ...job.languages, job.sector])
    ).filter(Boolean);

    for (const kw of jobKeywords) {
      if (userCorpus.includes(normalizeToken(kw))) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }

    const ratio =
      jobKeywords.length > 0 ? matchedKeywords.length / jobKeywords.length : 0.6;
    const baseDetailBonus =
      (input.experiences.length >= 2 ? 8 : 4) +
      (input.skills.length >= 5 ? 7 : 3) +
      (input.summary.trim().length >= 80 ? 5 : 2);
    atsScore = Math.min(98, Math.max(54, Math.round(48 + ratio * 34 + baseDetailBonus)));
  } else {
    const completenessBonus =
      (input.experiences.length >= 1 ? 10 : 0) +
      (input.skills.length >= 4 ? 10 : 5) +
      (input.education.length >= 1 ? 6 : 0) +
      (input.languages.length >= 1 ? 4 : 0);
    atsScore = Math.min(94, 64 + completenessBonus);
  }

  // Réordonner les compétences pour placer les mots-clés de l'offre en premier
  const prioritizedSkills = [...input.skills].sort((a, b) => {
    const aMatched = matchedKeywords.some(
      (k) => normalizeToken(k) === normalizeToken(a)
    );
    const bMatched = matchedKeywords.some(
      (k) => normalizeToken(k) === normalizeToken(b)
    );
    if (aMatched && !bMatched) return -1;
    if (!aMatched && bMatched) return 1;
    return 0;
  });

  const optimizedHeadline = isEn
    ? job
      ? `${input.headline || job.title} | Targeted for ${job.title}`
      : input.headline || "Skilled Professional Open to International Relocation"
    : job
      ? `${input.headline || job.title} | Candidature ciblée ${job.title}`
      : input.headline || "Professionnel qualifié disponible à l'international";

  const optimizedSummary = isEn
    ? job
      ? `${input.summary.trim()} Profile tailored for ${job.title} at ${job.company} (${job.city}), highlighting ${
          matchedKeywords.length > 0
            ? matchedKeywords.slice(0, 4).join(", ")
            : prioritizedSkills.slice(0, 4).join(", ")
        } and formatted to ${spec.label}.`.trim()
      : input.summary.trim()
    : job
      ? `${input.summary.trim()} Profil aligné sur le poste de ${job.title} chez ${job.company} (${job.city}), avec maîtrise opérationnelle de ${
          matchedKeywords.length > 0
            ? matchedKeywords.slice(0, 4).join(", ")
            : prioritizedSkills.slice(0, 4).join(", ")
        } et conformité au standard ${spec.label}.`.trim()
      : input.summary.trim();

  const coverLetter = isEn
    ? job
      ? `Subject: Application for ${job.title} - ${input.fullName}\n\nDear Hiring Team,\n\nYour opening for ${job.title} at ${job.company} (${job.city}) aligns directly with my background as a ${input.headline || "specialist"}. Across my recent roles (${input.experiences[0]?.role ?? "in industry"}), I have built hands-on expertise in ${prioritizedSkills.slice(0, 5).join(", ")}.\n\nI am immediately available to proceed with ${job.contractType}${job.visaSponsorship ? " and visa sponsorship" : ""} formalities and would welcome the chance to discuss how I can contribute to your team.\n\nSincerely,\n${input.fullName}\n${input.phone} | ${input.email}`
      : `Subject: Speculative Application - ${input.headline}\n\nDear Hiring Team,\n\nWith proven experience as a ${input.headline} and strong proficiency in ${prioritizedSkills.slice(0, 5).join(", ")}, I am eager to bring immediate value to your international operations.\n\nMy resume follows the ${spec.label} standard, and I am available for an interview at your convenience.\n\nSincerely,\n${input.fullName}\n${input.phone} | ${input.email}`
    : job
      ? `Objet : Candidature au poste de ${job.title} - ${input.fullName}\n\nMadame, Monsieur,\n\nVotre offre pour le poste de ${job.title} chez ${job.company} (${job.city}) correspond directement à mon parcours de ${input.headline || "spécialiste"}. Au cours de mes expériences (${input.experiences[0]?.role ?? "en entreprise"}), j'ai développé des compétences directement mobilisables : ${prioritizedSkills.slice(0, 5).join(", ")}.\n\nDisponible pour entamer les démarches liées au contrat (${job.contractType})${job.visaSponsorship ? " et au parrainage visa" : ""}, je serais ravi d'échanger avec votre équipe lors d'un entretien.\n\nCordialement,\n${input.fullName}\n${input.phone} | ${input.email}`
      : `Objet : Candidature spontanée - ${input.headline}\n\nMadame, Monsieur,\n\nFort d'une expérience confirmée en ${input.headline} et doté des compétences suivantes : ${prioritizedSkills.slice(0, 5).join(", ")}, je souhaite mettre mon expertise au service de vos équipes.\n\nMon dossier respecte le standard professionnel attendu (${spec.label}) et je reste disponible pour un entretien.\n\nCordialement,\n${input.fullName}\n${input.phone} | ${input.email}`;

  return {
    atsScore,
    matchedKeywords,
    missingKeywords,
    optimizedHeadline,
    optimizedSummary,
    prioritizedSkills,
    coverLetter,
    standardTips: spec.atsTips,
  };
}
