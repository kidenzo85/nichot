import type { Locale } from "@/lib/i18n/config";
import type {
  CvAccentColorId,
  CvCountryStandard,
  CvLanguageCode,
  CvLanguageItem,
  CvMode,
  CvProgramMeta,
  CvTemplateId,
  JobRecord,
} from "@/types/domain";

export interface CvAccentPalette {
  id: CvAccentColorId;
  label: string;
  primary: string;
  secondary: string;
  softBg: string;
  softBorder: string;
  onPrimary: string;
}

export const CV_ACCENT_COLORS: Record<CvAccentColorId, CvAccentPalette> = {
  navy: {
    id: "navy",
    label: "Bleu Officiel",
    primary: "#0F2A4A",
    secondary: "#0D9488",
    softBg: "#F0F9FF",
    softBorder: "#BAE6FD",
    onPrimary: "#FFFFFF",
  },
  emerald: {
    id: "emerald",
    label: "Vert Émeraude",
    primary: "#0F766E",
    secondary: "#0F2A4A",
    softBg: "#F0FDFA",
    softBorder: "#99F6E4",
    onPrimary: "#FFFFFF",
  },
  royal: {
    id: "royal",
    label: "Bleu Moderne",
    primary: "#1D4ED8",
    secondary: "#0F2A4A",
    softBg: "#EFF6FF",
    softBorder: "#BFDBFE",
    onPrimary: "#FFFFFF",
  },
  burgundy: {
    id: "burgundy",
    label: "Bordeaux Cadre",
    primary: "#881337",
    secondary: "#1E293B",
    softBg: "#FFF1F2",
    softBorder: "#FECDD3",
    onPrimary: "#FFFFFF",
  },
  slate: {
    id: "slate",
    label: "Anthracite Sobre",
    primary: "#1E293B",
    secondary: "#0D9488",
    softBg: "#F8FAFC",
    softBorder: "#CBD5E1",
    onPrimary: "#FFFFFF",
  },
};

export interface CvTemplateSpec {
  id: CvTemplateId;
  name: string;
  tagline: string;
  badge: string;
  category: "official" | "modern";
  supportsPhoto: boolean;
  supportsAccentColor: boolean;
  isAtsStrict: boolean;
  recommendedForLabel: string;
  previewKind:
    | "single-ats"
    | "us-executive"
    | "uk-clean"
    | "europass"
    | "lebenslauf"
    | "intl-visa"
    | "sidebar-left"
    | "banner-top"
    | "swiss-minimal"
    | "soft-sidebar";
}

export const CV_TEMPLATES: Record<CvTemplateId, CvTemplateSpec> = {
  "canadien-ats": {
    id: "canadien-ats",
    name: "Canada ATS Officiel",
    tagline: "1 colonne stricte, sans photo, format Lettre US accepté par IRCC et les ATS canadiens.",
    badge: "Officiel Canada",
    category: "official",
    supportsPhoto: false,
    supportsAccentColor: false,
    isAtsStrict: true,
    recommendedForLabel: "Entrée Express, Arrima Québec, Mobilité Francophone",
    previewKind: "single-ats",
  },
  "usa-ats": {
    id: "usa-ats",
    name: "US Executive ATS (1 Page)",
    tagline: "Format Harvard / ATS américain ultra-épuré, sans photo, orienté résultats chiffrés.",
    badge: "Officiel USA",
    category: "official",
    supportsPhoto: false,
    supportsAccentColor: false,
    isAtsStrict: true,
    recommendedForLabel: "Visas H-1B, L-1, EB-3 et recrutements américains",
    previewKind: "us-executive",
  },
  "uk-anz-standard": {
    id: "uk-anz-standard",
    name: "Standard UK / Australie / NZ",
    tagline: "Format A4 sans photo ni âge, avec statut droit au travail, licences et références.",
    badge: "Officiel Commonwealth",
    category: "official",
    supportsPhoto: false,
    supportsAccentColor: true,
    isAtsStrict: true,
    recommendedForLabel: "Skilled Worker UK, Australie 482, Nouvelle-Zélande AEWV",
    previewKind: "uk-clean",
  },
  "europass-ue": {
    id: "europass-ue",
    name: "Europass Moderne UE",
    tagline: "Mise en page européenne A4 avec tableau des niveaux de langues CECRL et permis UE.",
    badge: "Officiel Europe UE",
    category: "official",
    supportsPhoto: true,
    supportsAccentColor: false,
    isAtsStrict: true,
    recommendedForLabel: "Lituanie MIGRIS, Portugal Visa Travail, Europe",
    previewKind: "europass",
  },
  "allemagne-lebenslauf": {
    id: "allemagne-lebenslauf",
    name: "Lebenslauf Tabulaire Allemagne",
    tagline: "Chronologie inversée en deux colonnes avec dates MM/AAAA, équivalence Anabin/ZAB et signature.",
    badge: "Officiel Allemagne",
    category: "official",
    supportsPhoto: true,
    supportsAccentColor: true,
    isAtsStrict: true,
    recommendedForLabel: "Chancenkarte, Carte Bleue UE et employeurs allemands",
    previewKind: "lebenslauf",
  },
  "international-visa": {
    id: "international-visa",
    name: "Exécutif International Visa",
    tagline: "Cadre structuré avec fiche éligibilité visa, diplôme apostillé/MOFAIC et mobilité.",
    badge: "Officiel Asie / Golfe",
    category: "official",
    supportsPhoto: true,
    supportsAccentColor: true,
    isAtsStrict: true,
    recommendedForLabel: "Chine Visa Z, Dubaï & Émirats, Russie HQS",
    previewKind: "intl-visa",
  },
  "moderne-colonne": {
    id: "moderne-colonne",
    name: "Moderne Bicolonne",
    tagline: "Colonne latérale élégante avec photo soignée, compétences et langues bien mises en valeur.",
    badge: "Populaire",
    category: "modern",
    supportsPhoto: true,
    supportsAccentColor: true,
    isAtsStrict: false,
    recommendedForLabel: "Cameroun, Gabon, Côte d'Ivoire, Sénégal, France",
    previewKind: "sidebar-left",
  },
  "executif-prestige": {
    id: "executif-prestige",
    name: "Exécutif Prestige",
    tagline: "Grand en-tête coloré pleine largeur, idéal pour profils confirmés, cadres et managers.",
    badge: "Cadres & Seniors",
    category: "modern",
    supportsPhoto: true,
    supportsAccentColor: true,
    isAtsStrict: false,
    recommendedForLabel: "Passeport Talent France, postes seniors et direction",
    previewKind: "banner-top",
  },
  "epure-suisse": {
    id: "epure-suisse",
    name: "Épuré Minimaliste",
    tagline: "Design contemporain très lisible, barre d'accent fine et espacement équilibré.",
    badge: "Épuré & Rapide",
    category: "modern",
    supportsPhoto: true,
    supportsAccentColor: true,
    isAtsStrict: true,
    recommendedForLabel: "Tous secteurs, compatible lecture humaine et logiciels RH",
    previewKind: "swiss-minimal",
  },
  "creatif-impact": {
    id: "creatif-impact",
    name: "Impact Structuré",
    tagline: "Panneau latéral doux et jalons chronologiques nets pour démarquer ton parcours.",
    badge: "Design Soigné",
    category: "modern",
    supportsPhoto: true,
    supportsAccentColor: true,
    isAtsStrict: false,
    recommendedForLabel: "Commerce, Tech, Finance, Projets et Candidatures locales",
    previewKind: "soft-sidebar",
  },
};

export interface CvStandardSpec {
  code: CvCountryStandard;
  label: string;
  shortLabel: string;
  flag: string;
  regionGroup: "occident" | "europe" | "asie" | "afrique";
  pageSize: "Lettre US" | "US Letter" | "A4";
  photoAllowed: boolean;
  photoPolicy: "forbidden" | "optional" | "recommended";
  photoGuidance: string;
  forbidPersonalData: boolean;
  maxPages: string;
  atsTips: string[];
  headerOrder: string;
  dateNotice: string;
  strictModePolicy: "imposed" | "guided" | "flexible";
  defaultLanguage: CvLanguageCode;
  supportedLanguages: CvLanguageCode[];
  recommendedTemplateId: CvTemplateId;
  allowedTemplatesInStrictMode: CvTemplateId[];
  allowedTemplatesInFreeMode: CvTemplateId[];
  defaultLanguagePresets: CvLanguageItem[];
  showReferencesFooter: boolean;
}

export const CV_STANDARD_SPECS: Record<CvCountryStandard, CvStandardSpec> = {
  canada: {
    code: "canada",
    label: "Format Canada (ATS Nord-Américain)",
    shortLabel: "Canada",
    flag: "🇨🇦",
    regionGroup: "occident",
    pageSize: "Lettre US",
    photoAllowed: false,
    photoPolicy: "forbidden",
    photoGuidance:
      "Photo, âge et état civil strictement interdits au Canada (règle anti-discrimination).",
    forbidPersonalData: true,
    maxPages: "1 à 2 pages",
    atsTips: [
      "Utiliser des verbes d'action et des résultats chiffrés (%, $, délais).",
      "Aligner l'intitulé du poste avec la classification CNP / FEER canadienne.",
      "Placer les compétences clés et langues officielles (TEF/TCF NCLC, IELTS CLB) en haut.",
    ],
    headerOrder:
      "Nom complet · Ville/Pays · Téléphone · Courriel · Résumé · Compétences · Expériences · Études",
    dateNotice: "Format Mois Année (ex: Jan. 2023 - Présent)",
    strictModePolicy: "imposed",
    defaultLanguage: "fr",
    supportedLanguages: ["fr", "en"],
    recommendedTemplateId: "canadien-ats",
    allowedTemplatesInStrictMode: ["canadien-ats"],
    allowedTemplatesInFreeMode: ["canadien-ats", "epure-suisse", "usa-ats"],
    defaultLanguagePresets: [
      { name: "Français", level: "Avancé (NCLC 8 / TEF Canada)" },
      { name: "Anglais", level: "Intermédiaire avancé (CLB 7)" },
    ],
    showReferencesFooter: false,
  },
  usa: {
    code: "usa",
    label: "Format États-Unis (Resume ATS 1 Page)",
    shortLabel: "USA",
    flag: "🇺🇸",
    regionGroup: "occident",
    pageSize: "Lettre US",
    photoAllowed: false,
    photoPolicy: "forbidden",
    photoGuidance:
      "Aucune photo, aucun âge, aucun état civil (conformité EEOC stricte).",
    forbidPersonalData: true,
    maxPages: "1 page (2 pages si cadre senior)",
    atsTips: [
      "Chaque point d'expérience suit la formule : Action + Outil + Impact mesurable.",
      "Inclure les mots-clés exacts de l'annonce pour passer les filtres Greenhouse / Lever.",
      "Format une colonne sobre sans graphiques ni barres de progression.",
    ],
    headerOrder: "Name · Contact · Summary · Skills · Experience · Education",
    dateNotice: "Format MMM YYYY",
    strictModePolicy: "imposed",
    defaultLanguage: "en",
    supportedLanguages: ["en", "fr"],
    recommendedTemplateId: "usa-ats",
    allowedTemplatesInStrictMode: ["usa-ats"],
    allowedTemplatesInFreeMode: ["usa-ats", "canadien-ats", "epure-suisse"],
    defaultLanguagePresets: [
      { name: "English", level: "Fluent / Professional (C1)" },
      { name: "French", level: "Native / Bilingual" },
    ],
    showReferencesFooter: false,
  },
  "royaume-uni": {
    code: "royaume-uni",
    label: "Format Royaume-Uni (UK CV Standard)",
    shortLabel: "UK",
    flag: "🇬🇧",
    regionGroup: "occident",
    pageSize: "A4",
    photoAllowed: false,
    photoPolicy: "forbidden",
    photoGuidance:
      "Photo interdite (égalité des chances UK) ; maximum 2 pages en anglais.",
    forbidPersonalData: true,
    maxPages: "2 pages",
    atsTips: [
      "Mettre en évidence la mention « Seeking Skilled Worker Sponsorship (CoS) ».",
      "Quantifier l'impact de chaque expérience avec des chiffres clairs.",
      "Mentionner le score IELTS UKVI ou l'enregistrement professionnel (NMC, GMC, etc.).",
    ],
    headerOrder: "Personal Details · Personal Statement · Key Skills · Work History · Education",
    dateNotice: "Format MMM YYYY",
    strictModePolicy: "imposed",
    defaultLanguage: "en",
    supportedLanguages: ["en", "fr"],
    recommendedTemplateId: "uk-anz-standard",
    allowedTemplatesInStrictMode: ["uk-anz-standard"],
    allowedTemplatesInFreeMode: ["uk-anz-standard", "epure-suisse", "usa-ats"],
    defaultLanguagePresets: [
      { name: "English", level: "IELTS UKVI 6.5 / Upper-Intermediate (B2)" },
      { name: "French", level: "Native / Fluent (C2)" },
    ],
    showReferencesFooter: false,
  },
  australie: {
    code: "australie",
    label: "Format Australie (Skilled / Visa 482)",
    shortLabel: "Australie",
    flag: "🇦🇺",
    regionGroup: "occident",
    pageSize: "A4",
    photoAllowed: false,
    photoPolicy: "forbidden",
    photoGuidance:
      "Pas de photo, pas de date de naissance ni statut familial (anti-discrimination).",
    forbidPersonalData: true,
    maxPages: "2 à 3 pages (détail technique apprécié)",
    atsTips: [
      "Préciser le code métier ANZSCO et les licences techniques (White Card, électrique, etc.).",
      "Indiquer clairement le niveau d'anglais (IELTS / PTE Academic).",
      "Décrire les réalisations concrètes et projets industriels ou de santé.",
    ],
    headerOrder:
      "Name · Contact · Career Summary · Key Skills · Employment History · Qualifications",
    dateNotice: "Format MMM YYYY",
    strictModePolicy: "imposed",
    defaultLanguage: "en",
    supportedLanguages: ["en", "fr"],
    recommendedTemplateId: "uk-anz-standard",
    allowedTemplatesInStrictMode: ["uk-anz-standard"],
    allowedTemplatesInFreeMode: ["uk-anz-standard", "epure-suisse", "canadien-ats"],
    defaultLanguagePresets: [
      { name: "English", level: "IELTS 6.0 / PTE Academic" },
      { name: "French", level: "Native / Fluent" },
    ],
    showReferencesFooter: false,
  },
  "nouvelle-zelande": {
    code: "nouvelle-zelande",
    label: "Format Nouvelle-Zélande (AEWV & Green List)",
    shortLabel: "Nlle-Zélande",
    flag: "🇳🇿",
    regionGroup: "occident",
    pageSize: "A4",
    photoAllowed: false,
    photoPolicy: "forbidden",
    photoGuidance:
      "Aucune photo ni âge ou état civil (loi néo-zélandaise sur les droits humains).",
    forbidPersonalData: true,
    maxPages: "2 à 3 pages",
    atsTips: [
      "Mettre en avant le métier Green List ou code ANZSCO et l'éligibilité visa AEWV.",
      "Décrire précisément les tâches terrain et outils maîtrisés (vérifiés lors du Job Check).",
      "Indiquer les qualifications vérifiables, fiches de paie disponibles et score IELTS.",
    ],
    headerOrder:
      "Name · Contact · Profile · Core Skills & Licences · Work History · Education · Referees",
    dateNotice: "Format MMM YYYY",
    strictModePolicy: "imposed",
    defaultLanguage: "en",
    supportedLanguages: ["en", "fr"],
    recommendedTemplateId: "uk-anz-standard",
    allowedTemplatesInStrictMode: ["uk-anz-standard"],
    allowedTemplatesInFreeMode: ["uk-anz-standard", "epure-suisse", "canadien-ats"],
    defaultLanguagePresets: [
      { name: "English", level: "IELTS 5.5+ / Operational" },
      { name: "French", level: "Native / Fluent" },
    ],
    showReferencesFooter: false,
  },
  lituanie: {
    code: "lituanie",
    label: "Format Lituanie / Union Européenne (Europass Moderne)",
    shortLabel: "Lituanie",
    flag: "🇱🇹",
    regionGroup: "europe",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "optional",
    photoGuidance:
      "Photo professionnelle neutre acceptée dans le modèle Europass UE (facultative).",
    forbidPersonalData: false,
    maxPages: "2 pages",
    atsTips: [
      "Mentionner explicitement les niveaux de langue CECRL (A1 à C2) en anglais et français.",
      "Indiquer la disponibilité immédiate et l'éligibilité au permis de travail UE (MIGRIS).",
      "Décrire les outils, logiciels, permis ou habilitations techniques reconnus en Europe.",
    ],
    headerOrder:
      "Identité · Langues CECRL · Profil · Expérience professionnelle · Formation · Certifications",
    dateNotice: "Format MM/AAAA",
    strictModePolicy: "imposed",
    defaultLanguage: "en",
    supportedLanguages: ["en", "fr"],
    recommendedTemplateId: "europass-ue",
    allowedTemplatesInStrictMode: ["europass-ue"],
    allowedTemplatesInFreeMode: [
      "europass-ue",
      "epure-suisse",
      "moderne-colonne",
      "executif-prestige",
    ],
    defaultLanguagePresets: [
      { name: "English", level: "B2 (CEFR)" },
      { name: "French", level: "C1/C2 (CEFR)" },
    ],
    showReferencesFooter: false,
  },
  portugal: {
    code: "portugal",
    label: "Format Portugal (Europass / Moderne A4)",
    shortLabel: "Portugal",
    flag: "🇵🇹",
    regionGroup: "europe",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "optional",
    photoGuidance:
      "Photo professionnelle neutre acceptée ; préciser les langues parlées (Français, Anglais, Portugais).",
    forbidPersonalData: false,
    maxPages: "1 à 2 pages",
    atsTips: [
      "Indiquer la disponibilité pour s'installer au Portugal et l'inscription IEFP / NIF.",
      "Préciser les niveaux de langue CECRL (Français, Anglais, Portugais).",
      "Valoriser l'expérience en hôtellerie, BTP, logistique ou informatique.",
    ],
    headerOrder: "Identité · Langues CECRL · Résumé · Expériences · Formation",
    dateNotice: "Format MM/AAAA",
    strictModePolicy: "imposed",
    defaultLanguage: "fr",
    supportedLanguages: ["fr", "en"],
    recommendedTemplateId: "europass-ue",
    allowedTemplatesInStrictMode: ["europass-ue"],
    allowedTemplatesInFreeMode: [
      "europass-ue",
      "epure-suisse",
      "moderne-colonne",
      "executif-prestige",
    ],
    defaultLanguagePresets: [
      { name: "Français", level: "C1 (CECRL)" },
      { name: "Anglais", level: "B2 (CECRL)" },
      { name: "Portugais", level: "A2 / Notions" },
    ],
    showReferencesFooter: false,
  },
  allemagne: {
    code: "allemagne",
    label: "Format Allemagne (Lebenslauf Structuré)",
    shortLabel: "Allemagne",
    flag: "🇩🇪",
    regionGroup: "europe",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "recommended",
    photoGuidance:
      "Photo professionnelle sobre fortement appréciée dans le Lebenslauf tabulaire allemand.",
    forbidPersonalData: false,
    maxPages: "2 pages",
    atsTips: [
      "Aucune période vide sans explication ; chronologie inversée rigoureuse (MM/AAAA).",
      "Préciser l'équivalence Anabin / ZAB du diplôme si déjà vérifiée.",
      "Indiquer clairement le niveau d'allemand (A2/B1/B2) et d'anglais.",
    ],
    headerOrder:
      "Données personnelles · Profil · Expériences (Dates à gauche) · Formation · Langues & Certifications",
    dateNotice: "Format MM/AAAA",
    strictModePolicy: "imposed",
    defaultLanguage: "en",
    supportedLanguages: ["en", "fr"],
    recommendedTemplateId: "allemagne-lebenslauf",
    allowedTemplatesInStrictMode: ["allemagne-lebenslauf"],
    allowedTemplatesInFreeMode: [
      "allemagne-lebenslauf",
      "europass-ue",
      "epure-suisse",
      "executif-prestige",
    ],
    defaultLanguagePresets: [
      { name: "English", level: "B2 (CEFR)" },
      { name: "Deutsch", level: "A2 / B1 (Goethe)" },
      { name: "French", level: "C2 (Native)" },
    ],
    showReferencesFooter: false,
  },
  france: {
    code: "france",
    label: "Format France (Sobre & Synthétique)",
    shortLabel: "France",
    flag: "🇫🇷",
    regionGroup: "europe",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "optional",
    photoGuidance:
      "Photo sobre facultative sur fond neutre ; design soigné accepté sur 1 page (ou 2 si senior).",
    forbidPersonalData: false,
    maxPages: "1 page (ou 2 si +7 ans d'expérience)",
    atsTips: [
      "Mettre un titre de poste clair correspondant exactement à la fiche visée.",
      "Préciser le niveau de diplôme (Bac+2, Bac+3, Bac+5 / Master) pour les seuils Passeport Talent.",
      "Valoriser l'autonomie, les résultats mesurables et la maîtrise des outils métiers.",
    ],
    headerOrder: "Titre du poste · Coordonnées · Accroche · Compétences · Expériences · Formation",
    dateNotice: "Format Mois Année",
    strictModePolicy: "guided",
    defaultLanguage: "fr",
    supportedLanguages: ["fr", "en"],
    recommendedTemplateId: "executif-prestige",
    allowedTemplatesInStrictMode: [
      "executif-prestige",
      "epure-suisse",
      "moderne-colonne",
    ],
    allowedTemplatesInFreeMode: [
      "moderne-colonne",
      "executif-prestige",
      "epure-suisse",
      "creatif-impact",
      "europass-ue",
    ],
    defaultLanguagePresets: [
      { name: "Français", level: "Courant (C1 / C2)" },
      { name: "Anglais", level: "Professionnel (B2)" },
    ],
    showReferencesFooter: false,
  },
  chine: {
    code: "chine",
    label: "Format Chine (International & Visa Z)",
    shortLabel: "Chine",
    flag: "🇨🇳",
    regionGroup: "asie",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "recommended",
    photoGuidance:
      "Photo portrait professionnelle recommandée ; préciser la nationalité et les dates exactes post-diplôme.",
    forbidPersonalData: false,
    maxPages: "1 à 2 pages",
    atsTips: [
      "Le Visa Z exige souvent un Bac+3/Licence + 2 ans d'expérience vérifiable : mettez les dates exactes.",
      "Mettre en avant les certifications internationales (TEFL, PMP, AWS, ingénierie) et le niveau HSK/Anglais.",
      "Rédiger avec des résultats clairs, projets internationaux et mobilité géographique.",
    ],
    headerOrder: "Photo & Identité · Éligibilité Visa Z · Résumé · Expérience · Diplômes · Langues",
    dateNotice: "Format AAAA.MM",
    strictModePolicy: "imposed",
    defaultLanguage: "en",
    supportedLanguages: ["en", "fr"],
    recommendedTemplateId: "international-visa",
    allowedTemplatesInStrictMode: ["international-visa"],
    allowedTemplatesInFreeMode: [
      "international-visa",
      "executif-prestige",
      "epure-suisse",
      "moderne-colonne",
    ],
    defaultLanguagePresets: [
      { name: "English", level: "Fluent / Business (C1)" },
      { name: "French", level: "Native / Fluent" },
    ],
    showReferencesFooter: false,
  },
  russie: {
    code: "russie",
    label: "Format Russie (Spécialiste & HQS)",
    shortLabel: "Russie",
    flag: "🇷🇺",
    regionGroup: "asie",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "recommended",
    photoGuidance:
      "Photo professionnelle standard recommandée avec mention de mobilité et de spécialisation HQS.",
    forbidPersonalData: false,
    maxPages: "1 à 2 pages",
    atsTips: [
      "Décrire précisément la spécialité technique (ingénierie, IT, médecine, logistique, commerce).",
      "Indiquer les langues parlées (Russe, Anglais, Français) et l'expérience sur projets d'envergure.",
      "Souligner la disponibilité pour relocalisation à Moscou, Saint-Pétersbourg ou Kazan.",
    ],
    headerOrder: "Identité & Mobilité · Poste ciblé · Expériences clés · Diplômes · Langues",
    dateNotice: "Format MM.AAAA",
    strictModePolicy: "imposed",
    defaultLanguage: "en",
    supportedLanguages: ["en", "fr"],
    recommendedTemplateId: "international-visa",
    allowedTemplatesInStrictMode: ["international-visa"],
    allowedTemplatesInFreeMode: [
      "international-visa",
      "executif-prestige",
      "epure-suisse",
      "moderne-colonne",
    ],
    defaultLanguagePresets: [
      { name: "English", level: "Professional (B2)" },
      { name: "Français", level: "Courant (C1)" },
    ],
    showReferencesFooter: false,
  },
  emirats: {
    code: "emirats",
    label: "Format Émirats / Dubaï (International Gulf CV)",
    shortLabel: "Dubaï / ÉAU",
    flag: "🇦🇪",
    regionGroup: "asie",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "recommended",
    photoGuidance:
      "Photo portrait professionnelle soignée recommandée ; indiquer la disponibilité et la nationalité si utile.",
    forbidPersonalData: false,
    maxPages: "2 pages",
    atsTips: [
      "Souligner l'expérience en environnement international multiculturel et l'anglais courant.",
      "Préciser que le diplôme est attesté ou prêt pour attestation MOFAIC.",
      "Mettre en avant le permis de conduire international si poste commercial ou terrain.",
    ],
    headerOrder:
      "Photo & Contact · Executive Summary · Core Skills · Experience · Education · Languages",
    dateNotice: "Format MMM YYYY",
    strictModePolicy: "imposed",
    defaultLanguage: "en",
    supportedLanguages: ["en", "fr"],
    recommendedTemplateId: "international-visa",
    allowedTemplatesInStrictMode: ["international-visa"],
    allowedTemplatesInFreeMode: [
      "international-visa",
      "executif-prestige",
      "epure-suisse",
      "moderne-colonne",
    ],
    defaultLanguagePresets: [
      { name: "English", level: "Fluent / Business (C1)" },
      { name: "French", level: "Native / Fluent" },
    ],
    showReferencesFooter: false,
  },
  cameroun: {
    code: "cameroun",
    label: "Format Cameroun & Afrique Francophone",
    shortLabel: "Cameroun",
    flag: "🇨🇲",
    regionGroup: "afrique",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "recommended",
    photoGuidance:
      "Photo professionnelle appréciée ; plusieurs modèles modernes au choix pour te démarquer.",
    forbidPersonalData: false,
    maxPages: "1 à 2 pages",
    atsTips: [
      "Mettre en avant les diplômes officiels, certifications (SYSCOHADA, HSE, etc.) et missions clés.",
      "Inclure une rubrique Langues (Français / Anglais) très demandée à Douala et Yaoundé.",
      "Ajouter la mention « Références professionnelles disponibles sur demande » en pied de page.",
    ],
    headerOrder:
      "Identité & Contact · Profil · Compétences · Expériences · Formations · Langues · Références",
    dateNotice: "Format Mois Année",
    strictModePolicy: "flexible",
    defaultLanguage: "fr",
    supportedLanguages: ["fr", "en"],
    recommendedTemplateId: "moderne-colonne",
    allowedTemplatesInStrictMode: [
      "moderne-colonne",
      "executif-prestige",
      "epure-suisse",
      "creatif-impact",
    ],
    allowedTemplatesInFreeMode: [
      "moderne-colonne",
      "executif-prestige",
      "epure-suisse",
      "creatif-impact",
      "europass-ue",
      "canadien-ats",
    ],
    defaultLanguagePresets: [
      { name: "Français", level: "Courant / Langue de travail" },
      { name: "Anglais", level: "Professionnel (B2)" },
    ],
    showReferencesFooter: true,
  },
  gabon: {
    code: "gabon",
    label: "Format Gabon & Zone CEMAC",
    shortLabel: "Gabon",
    flag: "🇬🇦",
    regionGroup: "afrique",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "recommended",
    photoGuidance:
      "Photo professionnelle appréciée ; modèles modernes et cadres au choix sur 1 à 2 pages.",
    forbidPersonalData: false,
    maxPages: "1 à 2 pages",
    atsTips: [
      "Mettre en avant les habilitations techniques (HSE, transit SYDONIA/GUCE, industrie, mines).",
      "Préciser la mobilité sur Libreville, Owendo, Port-Gentil ou Moanda.",
      "Mentionner clairement les réalisations chiffrées, diplômes et références disponibles.",
    ],
    headerOrder:
      "Identité & Contact · Profil · Compétences & Habilitations · Expériences · Formations · Langues",
    dateNotice: "Format Mois Année",
    strictModePolicy: "flexible",
    defaultLanguage: "fr",
    supportedLanguages: ["fr", "en"],
    recommendedTemplateId: "moderne-colonne",
    allowedTemplatesInStrictMode: [
      "moderne-colonne",
      "executif-prestige",
      "epure-suisse",
      "creatif-impact",
    ],
    allowedTemplatesInFreeMode: [
      "moderne-colonne",
      "executif-prestige",
      "epure-suisse",
      "creatif-impact",
      "europass-ue",
      "canadien-ats",
    ],
    defaultLanguagePresets: [
      { name: "Français", level: "Courant / Langue de travail" },
      { name: "Anglais", level: "Professionnel (B2)" },
    ],
    showReferencesFooter: true,
  },
  "cote-divoire": {
    code: "cote-divoire",
    label: "Format Côte d'Ivoire (Abidjan & UEMOA)",
    shortLabel: "Côte d'Ivoire",
    flag: "🇨🇮",
    regionGroup: "afrique",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "recommended",
    photoGuidance:
      "Photo sobre appréciée ; design moderne et résultats chiffrés adaptés aux grands groupes à Abidjan.",
    forbidPersonalData: false,
    maxPages: "1 à 2 pages",
    atsTips: [
      "Mettre en avant les indicateurs de performance, gestion de projets et outils numériques.",
      "Préciser les certifications métiers (SYSCOHADA, Cloud, PMO, Qualité) et l'anglais.",
      "Indiquer la disponibilité et les références disponibles sur demande.",
    ],
    headerOrder:
      "Identité & Contact · Profil · Compétences · Expériences · Formations · Langues",
    dateNotice: "Format Mois Année",
    strictModePolicy: "flexible",
    defaultLanguage: "fr",
    supportedLanguages: ["fr", "en"],
    recommendedTemplateId: "executif-prestige",
    allowedTemplatesInStrictMode: [
      "executif-prestige",
      "moderne-colonne",
      "epure-suisse",
      "creatif-impact",
    ],
    allowedTemplatesInFreeMode: [
      "moderne-colonne",
      "executif-prestige",
      "epure-suisse",
      "creatif-impact",
      "europass-ue",
      "canadien-ats",
    ],
    defaultLanguagePresets: [
      { name: "Français", level: "Courant / Langue de travail" },
      { name: "Anglais", level: "Professionnel (B2)" },
    ],
    showReferencesFooter: true,
  },
  senegal: {
    code: "senegal",
    label: "Format Sénégal (Dakar, Diamniadio & UEMOA)",
    shortLabel: "Sénégal",
    flag: "🇸🇳",
    regionGroup: "afrique",
    pageSize: "A4",
    photoAllowed: true,
    photoPolicy: "recommended",
    photoGuidance:
      "Photo soignée recommandée ; mise en page structurée valorisant diplômes, normes ISO/BPF et résultats.",
    forbidPersonalData: false,
    maxPages: "1 à 2 pages",
    atsTips: [
      "Valoriser les certifications qualité, gestion industrielle, finance ou technologies numériques.",
      "Indiquer clairement les expériences récentes avec verbes d'action et résultats mesurés.",
      "Préciser le niveau de français, d'anglais et la disponibilité sur Dakar ou Diamniadio.",
    ],
    headerOrder:
      "Identité & Contact · Profil · Compétences · Expériences · Formations · Langues",
    dateNotice: "Format Mois Année",
    strictModePolicy: "flexible",
    defaultLanguage: "fr",
    supportedLanguages: ["fr", "en"],
    recommendedTemplateId: "epure-suisse",
    allowedTemplatesInStrictMode: [
      "epure-suisse",
      "moderne-colonne",
      "executif-prestige",
      "creatif-impact",
    ],
    allowedTemplatesInFreeMode: [
      "moderne-colonne",
      "executif-prestige",
      "epure-suisse",
      "creatif-impact",
      "europass-ue",
      "canadien-ats",
    ],
    defaultLanguagePresets: [
      { name: "Français", level: "Courant / Langue de travail" },
      { name: "Anglais", level: "Professionnel (B2)" },
    ],
    showReferencesFooter: true,
  },
};

export interface CvProgramSpec {
  programSlug: string;
  countryStandard: CvCountryStandard;
  imposedTemplateId: CvTemplateId;
  strictLock: boolean;
  recommendedLanguage: CvLanguageCode;
  badgeLabel: string;
  officialRequirements: string[];
  defaultWorkAuthLabel: string;
  metaFieldsToShow: (keyof CvProgramMeta)[];
  complianceExplanation: string;
}

export const CV_PROGRAM_SPECS: Record<string, CvProgramSpec> = {
  "canada-entree-express": {
    programSlug: "canada-entree-express",
    countryStandard: "canada",
    imposedTemplateId: "canadien-ats",
    strictLock: true,
    recommendedLanguage: "fr",
    badgeLabel: "Norme IRCC Entrée Express",
    officialRequirements: [
      "Format Lettre US strictement sans photo, âge ni situation familiale.",
      "Indiquer le code CNP / FEER visé et le volume horaire (30h+/semaine) pour prouver le temps plein.",
      "Mentionner les équivalences WES / EDE et scores TEF/TCF Canada (NCLC 7+).",
    ],
    defaultWorkAuthLabel: "Candidat Entrée Express (Bassin IRCC)",
    metaFieldsToShow: ["nocCode", "languageTestScore", "diplomaEquivalence", "weeklyHours"],
    complianceExplanation:
      "Le programme Entrée Express exige un format nord-américain sobre sans photo, avec heures hebdomadaires et adéquation exacte au code CNP / FEER.",
  },
  "canada-contrat-travail-eimt": {
    programSlug: "canada-contrat-travail-eimt",
    countryStandard: "canada",
    imposedTemplateId: "canadien-ats",
    strictLock: true,
    recommendedLanguage: "fr",
    badgeLabel: "Norme Mobilité Francophone C16",
    officialRequirements: [
      "CV canadien sans photo, orienté résultats chiffrés pour recruteurs hors Québec.",
      "Mettre en évidence la dispense EIMT Mobilité Francophone (code C16) et le niveau de français (NCLC 5+).",
      "Format Lettre US compatible avec les portails ATS canadiens (Workday, Taleo).",
    ],
    defaultWorkAuthLabel: "Éligible dispense EIMT Mobilité Francophone (Code C16)",
    metaFieldsToShow: ["nocCode", "languageTestScore", "workAuthStatus", "availability"],
    complianceExplanation:
      "Pour décrocher un contrat fermé ou Mobilité Francophone C16, les employeurs canadiens filtrent d'abord les CV au format Lettre US 1 colonne sans photo.",
  },
  "canada-arrima-quebec": {
    programSlug: "canada-arrima-quebec",
    countryStandard: "canada",
    imposedTemplateId: "canadien-ats",
    strictLock: true,
    recommendedLanguage: "fr",
    badgeLabel: "Norme Québec Arrima / MIFI",
    officialRequirements: [
      "Rédaction claire en français avec format nord-américain sans photo ni date de naissance.",
      "Valoriser les diplômes et expériences continues en lien avec le secteur demandé au Québec.",
      "Indiquer le niveau de français oral et écrit (TEF / TCF Québec).",
    ],
    defaultWorkAuthLabel: "Candidat Programme Régulier Québec (Arrima)",
    metaFieldsToShow: ["nocCode", "languageTestScore", "diplomaEquivalence", "weeklyHours"],
    complianceExplanation:
      "Au Québec, les recruteurs et dossiers Arrima attendent un CV québécois / canadien sans photo ni mention personnelle, rédigé en français.",
  },
  "lituanie-permis-travail-migris": {
    programSlug: "lituanie-permis-travail-migris",
    countryStandard: "lituanie",
    imposedTemplateId: "europass-ue",
    strictLock: true,
    recommendedLanguage: "en",
    badgeLabel: "Europass UE & MIGRIS",
    officialRequirements: [
      "Modèle Europass UE A4 avec tableau officiel des niveaux de langue CECRL (A1 à C2).",
      "Mentionner la disponibilité et l'éligibilité au permis de séjour temporaire MIGRIS / Carte Bleue UE.",
      "Rédaction recommandée en anglais professionnel pour les entreprises de Vilnius et Kaunas.",
    ],
    defaultWorkAuthLabel: "Ready for Lithuania TRP / EU Blue Card Sponsorship (MIGRIS)",
    metaFieldsToShow: ["workAuthStatus", "languageTestScore", "availability"],
    complianceExplanation:
      "Les employeurs lituaniens et la procédure MIGRIS s'appuient sur le standard Europass UE A4 avec grille de langues CECRL claire.",
  },
  "france-passeport-talent": {
    programSlug: "france-passeport-talent",
    countryStandard: "france",
    imposedTemplateId: "executif-prestige",
    strictLock: false,
    recommendedLanguage: "fr",
    badgeLabel: "Standard Passeport Talent",
    officialRequirements: [
      "Mettre en avant le diplôme Master (Bac+5) ou 5 ans d'expérience qualifiée pour justifier le seuil légal.",
      "Mentionner l'exemption d'autorisation de travail préalable DREETS (Passeport Talent).",
      "Présentation sobre 1 à 2 pages maximum format A4.",
    ],
    defaultWorkAuthLabel: "Éligible Passeport Talent (Exemption autorisation de travail DREETS)",
    metaFieldsToShow: ["diplomaEquivalence", "workAuthStatus", "availability"],
    complianceExplanation:
      "Pour le Passeport Talent, Nichot propose 3 modèles français sobres qui mettent en valeur votre niveau Bac+5 et l'exemption DREETS.",
  },
  "allemagne-chancenkarte": {
    programSlug: "allemagne-chancenkarte",
    countryStandard: "allemagne",
    imposedTemplateId: "allemagne-lebenslauf",
    strictLock: true,
    recommendedLanguage: "en",
    badgeLabel: "Lebenslauf Officiel Chancenkarte",
    officialRequirements: [
      "Format Lebenslauf tabulaire avec colonne dates MM/AAAA sans période vide inexpliquée.",
      "Préciser le statut de reconnaissance du diplôme sur la base Anabin (H+) ou ZAB.",
      "Indiquer clairement le niveau d'allemand (A1/B1) et d'anglais (B2).",
    ],
    defaultWorkAuthLabel: "Chancenkarte (Opportunity Card) / EU Blue Card Applicant",
    metaFieldsToShow: ["diplomaEquivalence", "languageTestScore", "workAuthStatus", "availability"],
    complianceExplanation:
      "Le Lebenslauf tabulaire allemand est la norme attendue par les autorités consulaires pour la Chancenkarte et les recruteurs en Allemagne.",
  },
  "chine-visa-z-permis-travail": {
    programSlug: "chine-visa-z-permis-travail",
    countryStandard: "chine",
    imposedTemplateId: "international-visa",
    strictLock: true,
    recommendedLanguage: "en",
    badgeLabel: "Norme Visa Z Chine (Cat. A/B)",
    officialRequirements: [
      "Prouver par dates exactes (AAAA.MM) les 2 ans minimum d'expérience post-diplôme (Licence+).",
      "Indiquer la nationalité, la mobilité et l'état de légalisation / apostille du diplôme.",
      "Rédaction en anglais recommandée pour les dossiers Work Permit Notification (SAFEA).",
    ],
    defaultWorkAuthLabel: "Eligible for China Work Permit & Z-Visa (Bachelor + 2y Post-Grad)",
    metaFieldsToShow: ["nationality", "diplomaEquivalence", "workAuthStatus", "availability"],
    complianceExplanation:
      "Les dossiers Visa Z en Chine vérifient strictement la chronologie post-diplôme (2 ans minimum), la nationalité et la disponibilité pour l'apostille.",
  },
  "russie-specialiste-hqs-vks": {
    programSlug: "russie-specialiste-hqs-vks",
    countryStandard: "russie",
    imposedTemplateId: "international-visa",
    strictLock: true,
    recommendedLanguage: "en",
    badgeLabel: "Norme HQS / BKS Russie",
    officialRequirements: [
      "Mettre en évidence la spécialité technique haute qualification (Ingénierie, IT, BTP, Santé).",
      "Indiquer la mobilité géographique (Moscou, Saint-Pétersbourg, Kazan) et les langues parlées.",
      "Préciser le niveau de diplôme prêt pour traduction notariée.",
    ],
    defaultWorkAuthLabel: "Eligible for Highly Qualified Specialist (HQS / BKS) Permit",
    metaFieldsToShow: ["nationality", "workAuthStatus", "availability"],
    complianceExplanation:
      "Le recrutement HQS hors quota exige un CV structuré mettant immédiatement en avant votre spécialité, vos diplômes et votre mobilité.",
  },
  "australie-skills-in-demand-482": {
    programSlug: "australie-skills-in-demand-482",
    countryStandard: "australie",
    imposedTemplateId: "uk-anz-standard",
    strictLock: true,
    recommendedLanguage: "en",
    badgeLabel: "Norme Australie Visa 482",
    officialRequirements: [
      "Format A4 australien sans photo, sans âge ni état civil, rédigé en anglais.",
      "Préciser le code métier ANZSCO, le score IELTS / PTE Academic et les licences techniques.",
      "Détailler les tâches techniques et équipements maîtrisés sur 2 à 3 pages si nécessaire.",
    ],
    defaultWorkAuthLabel: "Seeking Subclass 482 Skills in Demand Sponsorship",
    metaFieldsToShow: ["nocCode", "languageTestScore", "workAuthStatus", "drivingLicense"],
    complianceExplanation:
      "En Australie, la loi interdit la photo et exige un résumé détaillé en anglais avec code ANZSCO, licences et niveau d'anglais vérifié.",
  },
  "royaume-uni-skilled-worker": {
    programSlug: "royaume-uni-skilled-worker",
    countryStandard: "royaume-uni",
    imposedTemplateId: "uk-anz-standard",
    strictLock: true,
    recommendedLanguage: "en",
    badgeLabel: "Norme UK Skilled Worker (CoS)",
    officialRequirements: [
      "CV britannique A4 (2 pages max) strictement sans photo ni date de naissance.",
      "Afficher clairement « Seeking Skilled Worker Sponsorship (CoS) » et le score IELTS UKVI.",
      "Inclure les enregistrements professionnels requis (ex: NMC pour santé).",
    ],
    defaultWorkAuthLabel: "Seeking Skilled Worker Visa Sponsorship (CoS)",
    metaFieldsToShow: ["workAuthStatus", "languageTestScore", "diplomaEquivalence"],
    complianceExplanation:
      "Les entreprises britanniques agréées Sponsor Licence appliquent une politique stricte sans photo et attendent votre statut CoS et IELTS UKVI en haut du CV.",
  },
  "portugal-visa-recherche-emploi": {
    programSlug: "portugal-visa-recherche-emploi",
    countryStandard: "portugal",
    imposedTemplateId: "europass-ue",
    strictLock: true,
    recommendedLanguage: "fr",
    badgeLabel: "Norme Portugal IEFP / D3",
    officialRequirements: [
      "Format Europass / A4 avec grille CECRL des langues (Français, Anglais, Portugais).",
      "Indiquer la disponibilité pour installation rapide ou l'inscription IEFP / NIF.",
      "Valoriser les expériences concrètes en hôtellerie, logistique, BTP ou informatique.",
    ],
    defaultWorkAuthLabel: "Candidat Visa Recherche d'Emploi / D3 Portugal (IEFP)",
    metaFieldsToShow: ["workAuthStatus", "languageTestScore", "availability"],
    complianceExplanation:
      "Les dossiers consulaires portugais (IEFP) et employeurs locaux privilégient le format Europass A4 avec niveaux de langue CECRL précis.",
  },
  "nouvelle-zelande-aewv": {
    programSlug: "nouvelle-zelande-aewv",
    countryStandard: "nouvelle-zelande",
    imposedTemplateId: "uk-anz-standard",
    strictLock: true,
    recommendedLanguage: "en",
    badgeLabel: "Norme NZ AEWV / Green List",
    officialRequirements: [
      "CV néo-zélandais A4 sans photo ni mention d'âge, rédigé en anglais.",
      "Indiquer le code ANZSCO / Green List, le niveau IELTS et les habilitations vérifiables.",
      "Lister les réalisations concrètes vérifiables par fiches de paie ou attestations.",
    ],
    defaultWorkAuthLabel: "Eligible for Accredited Employer Work Visa (AEWV / Green List)",
    metaFieldsToShow: ["nocCode", "languageTestScore", "workAuthStatus", "drivingLicense"],
    complianceExplanation:
      "Immigration New Zealand et les employeurs accrédités AEWV imposent un CV sans photo en anglais détaillant compétences pratiques et ANZSCO.",
  },
  "emirats-visa-travail-green-visa": {
    programSlug: "emirats-visa-travail-green-visa",
    countryStandard: "emirats",
    imposedTemplateId: "international-visa",
    strictLock: true,
    recommendedLanguage: "en",
    badgeLabel: "Norme Émirats & Dubaï",
    officialRequirements: [
      "CV international en anglais avec photo portrait soignée et disponibilité immédiate.",
      "Préciser le statut de légalisation / attestation MOFAIC du diplôme.",
      "Mentionner la nationalité et le permis de conduire international si pertinent.",
    ],
    defaultWorkAuthLabel: "Available for Immediate UAE Relocation (MOFAIC Attestation Ready)",
    metaFieldsToShow: ["nationality", "diplomaEquivalence", "drivingLicense", "availability"],
    complianceExplanation:
      "Aux Émirats, les recruteurs recherchent un profil exécutif en anglais incluant photo sobre, disponibilité immédiate et préparation MOFAIC.",
  },
};

export const ALL_COUNTRY_STANDARDS: CvCountryStandard[] = [
  "canada",
  "france",
  "cameroun",
  "gabon",
  "cote-divoire",
  "senegal",
  "lituanie",
  "allemagne",
  "royaume-uni",
  "usa",
  "australie",
  "nouvelle-zelande",
  "portugal",
  "emirats",
  "chine",
  "russie",
];

/**
 * Résout proprement n'importe quel slug pays vers son standard CV exact sans retomber à tort sur Canada.
 */
export function resolveCountryStandard(raw?: string | null): CvCountryStandard {
  if (!raw) return "canada";
  const normalized = raw.trim().toLowerCase();
  if (normalized in CV_STANDARD_SPECS) {
    return normalized as CvCountryStandard;
  }
  const aliases: Record<string, CvCountryStandard> = {
    uk: "royaume-uni",
    gb: "royaume-uni",
    us: "usa",
    ca: "canada",
    cm: "cameroun",
    ga: "gabon",
    ci: "cote-divoire",
    sn: "senegal",
    fr: "france",
    de: "allemagne",
    lt: "lituanie",
    pt: "portugal",
    ae: "emirats",
    dubai: "emirats",
    au: "australie",
    nz: "nouvelle-zelande",
    cn: "chine",
    ru: "russie",
  };
  return aliases[normalized] ?? "canada";
}

export interface TemplateContextResult {
  imposed: boolean;
  lockReason: string | null;
  recommendedTemplateId: CvTemplateId;
  templates: CvTemplateSpec[];
}

/**
 * Détermine quels modèles sont imposés ou librement sélectionnables selon le mode, le pays, le programme ou l'offre.
 */
export function getAvailableTemplatesForContext(params: {
  mode: CvMode;
  standardCountry: CvCountryStandard;
  programSlug?: string | null;
  targetJob?: JobRecord | null;
}): TemplateContextResult {
  const spec = CV_STANDARD_SPECS[params.standardCountry];
  const programSpec = params.programSlug ? CV_PROGRAM_SPECS[params.programSlug] : undefined;

  if (params.mode === "program") {
    if (programSpec) {
      if (programSpec.strictLock) {
        const imposedSpec = CV_TEMPLATES[programSpec.imposedTemplateId];
        return {
          imposed: true,
          lockReason: programSpec.complianceExplanation,
          recommendedTemplateId: programSpec.imposedTemplateId,
          templates: [imposedSpec],
        };
      }
      return {
        imposed: false,
        lockReason: programSpec.complianceExplanation,
        recommendedTemplateId: programSpec.imposedTemplateId,
        templates: spec.allowedTemplatesInStrictMode.map((id) => CV_TEMPLATES[id]),
      };
    }

    if (spec.strictModePolicy === "imposed") {
      return {
        imposed: true,
        lockReason: `Ce pays applique un modèle officiel strict (${CV_TEMPLATES[spec.recommendedTemplateId].name}).`,
        recommendedTemplateId: spec.recommendedTemplateId,
        templates: [CV_TEMPLATES[spec.recommendedTemplateId]],
      };
    }
  }

  if (params.mode === "job") {
    const isLocalOffer = params.targetJob?.jobScope === "local";
    if (!isLocalOffer && spec.strictModePolicy === "imposed") {
      const imposedSpec = CV_TEMPLATES[spec.recommendedTemplateId];
      return {
        imposed: true,
        lockReason: `Offre internationale en ${spec.shortLabel} : le modèle ${imposedSpec.name} est automatiquement imposé pour maximiser tes chances de sélection.`,
        recommendedTemplateId: spec.recommendedTemplateId,
        templates: [imposedSpec],
      };
    }

    return {
      imposed: false,
      lockReason: null,
      recommendedTemplateId: spec.recommendedTemplateId,
      templates: spec.allowedTemplatesInFreeMode.map((id) => CV_TEMPLATES[id]),
    };
  }

  return {
    imposed: false,
    lockReason: null,
    recommendedTemplateId: spec.recommendedTemplateId,
    templates: spec.allowedTemplatesInFreeMode.map((id) => CV_TEMPLATES[id]),
  };
}

type CvStandardEnOverride = Pick<
  CvStandardSpec,
  | "label"
  | "shortLabel"
  | "pageSize"
  | "photoGuidance"
  | "maxPages"
  | "atsTips"
  | "headerOrder"
  | "dateNotice"
>;

const CV_STANDARD_EN_OVERRIDES: Record<CvCountryStandard, CvStandardEnOverride> = {
  canada: {
    label: "Canada Format (North American ATS Resume)",
    shortLabel: "Canada",
    pageSize: "US Letter",
    photoGuidance:
      "Never include a headshot, age, or marital status (strict Canadian anti-discrimination standard).",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Use strong action verbs and measurable results (%, $, turnaround time).",
      "Align your job title with the official Canadian NOC / TEER classification.",
      "Place core skills and official languages (TEF/TCF NCLC, IELTS CLB) near the top.",
    ],
    headerOrder: "Full Name · City/Country · Phone · Email · Summary · Core Skills · Experience · Education",
    dateNotice: "Format MMM YYYY (e.g. Jan 2023 - Present)",
  },
  usa: {
    label: "United States Format (1-Page ATS Resume)",
    shortLabel: "USA",
    pageSize: "US Letter",
    photoGuidance: "Strictly no headshot, age, or marital status (EEOC compliance).",
    maxPages: "1 page (2 pages for senior executives)",
    atsTips: [
      "Format each bullet as Action + Tool + Measurable Impact.",
      "Mirror exact posting keywords to clear Greenhouse / Lever ATS filters.",
      "Clean single-column layout with zero charts or skill progress bars.",
    ],
    headerOrder: "Name · Contact · Summary · Skills · Experience · Education",
    dateNotice: "Format MMM YYYY",
  },
  "royaume-uni": {
    label: "United Kingdom Format (UK Standard CV)",
    shortLabel: "UK",
    pageSize: "A4",
    photoGuidance: "No photo allowed (UK Equality Act standards); max 2 pages in English.",
    maxPages: "2 pages",
    atsTips: [
      "State 'Seeking Skilled Worker Sponsorship (CoS)' clearly near the top.",
      "Quantify impact with clear percentages, budgets, or operational KPIs.",
      "Mention IELTS UKVI score or UK regulatory registration (NMC, GMC, etc.).",
    ],
    headerOrder: "Personal Details · Personal Statement · Key Skills · Work History · Education",
    dateNotice: "Format MMM YYYY",
  },
  australie: {
    label: "Australia Format (Skilled / Visa 482)",
    shortLabel: "Australia",
    pageSize: "A4",
    photoGuidance: "No headshot, date of birth, or family status (anti-discrimination).",
    maxPages: "2 to 3 pages (technical detail expected)",
    atsTips: [
      "Specify your ANZSCO code and trade licenses (White Card, electrical license, etc.).",
      "Clearly state English proficiency (IELTS / PTE Academic).",
      "Detail hands-on technical projects, equipment, and safety compliance.",
    ],
    headerOrder: "Name · Contact · Career Summary · Key Skills · Employment History · Qualifications",
    dateNotice: "Format MMM YYYY",
  },
  "nouvelle-zelande": {
    label: "New Zealand Format (AEWV & Green List)",
    shortLabel: "New Zealand",
    pageSize: "A4",
    photoGuidance: "No photo, age, or marital status (NZ Human Rights standards).",
    maxPages: "2 to 3 pages",
    atsTips: [
      "Highlight Green List occupation or ANZSCO code and AEWV eligibility.",
      "List verifiable tools, systems, and field duties checked during Job Check.",
      "Include verifiable qualifications, references, and IELTS score.",
    ],
    headerOrder: "Name · Contact · Profile · Core Skills & Licences · Work History · Education · Referees",
    dateNotice: "Format MMM YYYY",
  },
  lituanie: {
    label: "Lithuania / EU Format (Modern Europass)",
    shortLabel: "Lithuania",
    pageSize: "A4",
    photoGuidance: "Neutral professional headshot accepted (optional in Europass EU).",
    maxPages: "2 pages",
    atsTips: [
      "Explicitly state CEFR language levels (A1-C2) for English and French.",
      "Indicate immediate availability and eligibility for EU / MIGRIS work permits.",
      "List European-recognized tools, licenses, and technical certifications.",
    ],
    headerOrder: "Identity · CEFR Languages · Profile · Work Experience · Education · Certifications",
    dateNotice: "Format MM/YYYY",
  },
  portugal: {
    label: "Portugal Format (Modern Europass A4)",
    shortLabel: "Portugal",
    pageSize: "A4",
    photoGuidance: "Neutral professional photo accepted; clearly list spoken languages.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "State relocation availability and Portuguese NIF number if already issued.",
      "Specify CEFR levels (English, French, Portuguese).",
      "Highlight hospitality, construction, logistics, or software expertise.",
    ],
    headerOrder: "Identity · CEFR Languages · Summary · Work Experience · Education",
    dateNotice: "Format MM/YYYY",
  },
  allemagne: {
    label: "Germany Format (Structured Lebenslauf)",
    shortLabel: "Germany",
    pageSize: "A4",
    photoGuidance: "Clean studio headshot strongly valued in German tabular Lebenslauf.",
    maxPages: "2 pages",
    atsTips: [
      "Leave zero unexplained date gaps; use strict MM/YYYY tabular alignment.",
      "Note Anabin (H+) or ZAB degree equivalence status if available.",
      "Clearly state German (A2/B1/B2) and English proficiency.",
    ],
    headerOrder: "Personal Details · Profile · Work Experience (Dates left) · Education · Languages",
    dateNotice: "Format MM/YYYY",
  },
  france: {
    label: "France Format (Clean & Concise 1-2 Pages)",
    shortLabel: "France",
    pageSize: "A4",
    photoGuidance: "Optional clean portrait; polished layout accepted on 1-2 pages.",
    maxPages: "1 page (or 2 if 7+ years experience)",
    atsTips: [
      "Use a target job title matching the role exactly.",
      "Specify degree equivalence (Bachelor / Master) for Passeport Talent eligibility.",
      "Highlight autonomy, measurable deliverables, and industry tools.",
    ],
    headerOrder: "Job Title · Contact · Summary · Skills · Work Experience · Education",
    dateNotice: "Format MMM YYYY",
  },
  chine: {
    label: "China Format (International & Z-Visa)",
    shortLabel: "China",
    pageSize: "A4",
    photoGuidance: "Professional portrait recommended; state nationality and post-grad dates.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Z-Visa requires Bachelor's + 2 years verifiable post-graduation experience: use exact dates.",
      "Highlight international certifications (TEFL, PMP, AWS, Engineering) and English/HSK.",
      "Emphasize measurable results, cross-border projects, and mobility.",
    ],
    headerOrder: "Photo & Identity · Z-Visa Eligibility · Summary · Experience · Education · Languages",
    dateNotice: "Format YYYY.MM",
  },
  russie: {
    label: "Russia Format (Specialist & HQS)",
    shortLabel: "Russia",
    pageSize: "A4",
    photoGuidance: "Standard professional portrait recommended with relocation availability.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Detail exact technical specialty (Engineering, IT, Healthcare, Logistics, Trade).",
      "List spoken languages and large-scale project experience.",
      "Highlight readiness to relocate to Moscow, Saint Petersburg, or Kazan.",
    ],
    headerOrder: "Identity & Mobility · Target Role · Key Experience · Degrees · Languages",
    dateNotice: "Format MM.YYYY",
  },
  emirats: {
    label: "UAE / Dubai Format (International Gulf CV)",
    shortLabel: "Dubai / UAE",
    pageSize: "A4",
    photoGuidance: "Polished portrait recommended; state availability and nationality.",
    maxPages: "2 pages",
    atsTips: [
      "Emphasize multicultural teamwork and fluent business English.",
      "Specify MOFAIC degree attestation readiness.",
      "Mention international driving license for field or commercial roles.",
    ],
    headerOrder: "Photo & Contact · Executive Summary · Core Skills · Experience · Education · Languages",
    dateNotice: "Format MMM YYYY",
  },
  cameroun: {
    label: "Cameroon & Central Africa Format",
    shortLabel: "Cameroon",
    pageSize: "A4",
    photoGuidance: "Professional headshot appreciated; multiple modern templates available.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Highlight official diplomas, vocational certificates (SYSCOHADA, HSE), and field missions.",
      "Include clear Bilingual section (French / English), highly valued in Douala & Yaounde.",
      "Include 'References available upon request' at the bottom.",
    ],
    headerOrder: "Contact · Profile · Skills · Experience · Education · Languages · References",
    dateNotice: "Format MMM YYYY",
  },
  gabon: {
    label: "Gabon & CEMAC Format",
    shortLabel: "Gabon",
    pageSize: "A4",
    photoGuidance: "Professional portrait appreciated; modern and executive layouts available.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Highlight technical clearances (HSE, SYDONIA/GUCE customs transit, mining, industry).",
      "Specify mobility across Libreville, Owendo, Port-Gentil, or Moanda.",
      "Show quantified achievements, diplomas, and references.",
    ],
    headerOrder: "Contact · Profile · Skills & Clearances · Experience · Education · Languages",
    dateNotice: "Format MMM YYYY",
  },
  "cote-divoire": {
    label: "Ivory Coast (Abidjan & WAEMU) Format",
    shortLabel: "Ivory Coast",
    pageSize: "A4",
    photoGuidance: "Polished portrait appreciated; modern results-focused layout for Abidjan.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Highlight KPIs, project delivery, and digital tools.",
      "Specify domain certifications (SYSCOHADA, Cloud, PMO, Quality) and English.",
      "Indicate availability and references upon request.",
    ],
    headerOrder: "Contact · Profile · Skills · Experience · Education · Languages",
    dateNotice: "Format MMM YYYY",
  },
  senegal: {
    label: "Senegal (Dakar, Diamniadio & WAEMU) Format",
    shortLabel: "Senegal",
    pageSize: "A4",
    photoGuidance: "Clean portrait recommended; structured layout showcasing ISO/GMP and metrics.",
    maxPages: "1 to 2 pages",
    atsTips: [
      "Highlight quality standards, industrial operations, finance, or tech skills.",
      "State recent roles with action verbs and measurable deliverables.",
      "Indicate French/English fluency and availability in Dakar or Diamniadio.",
    ],
    headerOrder: "Contact · Profile · Skills · Experience · Education · Languages",
    dateNotice: "Format MMM YYYY",
  },
};

export const CV_STANDARD_SPECS_EN: Record<CvCountryStandard, CvStandardSpec> = Object.fromEntries(
  (Object.keys(CV_STANDARD_SPECS) as CvCountryStandard[]).map((code) => [
    code,
    {
      ...CV_STANDARD_SPECS[code],
      ...CV_STANDARD_EN_OVERRIDES[code],
    },
  ])
) as Record<CvCountryStandard, CvStandardSpec>;

export function getCvStandardSpecs(
  locale: Locale = "fr"
): Record<CvCountryStandard, CvStandardSpec> {
  return locale === "en" ? CV_STANDARD_SPECS_EN : CV_STANDARD_SPECS;
}
