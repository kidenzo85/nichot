import type { Locale } from "@/lib/i18n/config";
import type { ImmigrationProgramRecord } from "@/types/domain";

export type FamilyProfileType = "solo" | "couple" | "famille";
export type DepartureZoneType =
  | "afrique_centrale"
  | "afrique_ouest"
  | "europe"
  | "international";

export interface CostSimulationInput {
  familyType: FamilyProfileType;
  childrenCount: number;
  departureZone: DepartureZoneType;
  hasLanguageTest: boolean;
  hasDiplomaEval: boolean;
  hasJobOffer: boolean;
  includeFlightAndHousing: boolean;
}

export interface CostLineItem {
  label: string;
  amountEur: number;
  note: string;
}

export interface CostSimulationResult {
  officialFeesEur: number;
  preparationFeesEur: number;
  travelAndHousingEur: number;
  proofOfFundsEur: number;
  totalCashRequiredEur: number;
  totalWithProofOfFundsEur: number;
  estimatedAgencyFeeEur: number;
  savingsWithNichotEur: number;
  lineItems: CostLineItem[];
}

const FLIGHT_ESTIMATE_BY_ZONE_AND_DEST: Record<
  DepartureZoneType,
  Record<string, number>
> = {
  afrique_centrale: {
    canada: 980,
    usa: 1050,
    australie: 1350,
    "nouvelle-zelande": 1450,
    france: 720,
    allemagne: 760,
    lituanie: 820,
    portugal: 740,
    "royaume-uni": 790,
    chine: 990,
    russie: 880,
    emirats: 680,
    espagne: 710,
    "pays-bas": 750,
    irlande: 810,
    suisse: 760,
    belgique: 720,
    luxembourg: 740,
  },
  afrique_ouest: {
    canada: 920,
    usa: 990,
    australie: 1320,
    "nouvelle-zelande": 1420,
    france: 650,
    allemagne: 710,
    lituanie: 780,
    portugal: 640,
    "royaume-uni": 730,
    chine: 960,
    russie: 860,
    emirats: 650,
    espagne: 610,
    "pays-bas": 690,
    irlande: 750,
    suisse: 700,
    belgique: 670,
    luxembourg: 690,
  },
  europe: {
    canada: 580,
    usa: 620,
    australie: 1120,
    "nouvelle-zelande": 1220,
    france: 140,
    allemagne: 160,
    lituanie: 180,
    portugal: 150,
    "royaume-uni": 170,
    chine: 740,
    russie: 420,
    emirats: 480,
    espagne: 140,
    "pays-bas": 145,
    irlande: 165,
    suisse: 160,
    belgique: 120,
    luxembourg: 135,
  },
  international: {
    canada: 680,
    usa: 650,
    australie: 980,
    "nouvelle-zelande": 1080,
    france: 620,
    allemagne: 640,
    lituanie: 680,
    portugal: 620,
    "royaume-uni": 640,
    chine: 720,
    russie: 680,
    emirats: 590,
    espagne: 600,
    "pays-bas": 620,
    irlande: 650,
    suisse: 650,
    belgique: 610,
    luxembourg: 620,
  },
};

const PROOF_OF_FUNDS_BASE_EUR: Record<string, number> = {
  "canada-entree-express": 10310,
  "canada-arrima-quebec": 2900,
  "allemagne-chancenkarte": 13092,
  "portugal-visa-recherche-emploi": 2610,
  "royaume-uni-skilled-worker": 1480,
  "espagne-carte-bleue-nomade": 2400,
  "pays-bas-kennismigrant": 1200,
  "irlande-critical-skills": 2200,
  "etudes-canada-permis-caq": 13500,
  "etudes-france-campus-france": 7380,
  "etudes-allemagne-visa-etudiant": 11904,
};

export interface ProgramPreparationConfig {
  languageRequirement: "mandatory" | "conditional" | "none";
  languageTestEur: number;
  languageAppliesToSpouse: boolean;
  languageCheckboxLabel: { fr: string; en: string };
  credentialRequirement: "mandatory" | "conditional" | "none";
  credentialPendingEur: number;
  credentialDoneResidualEur: number;
  credentialAppliesToSpouse: boolean;
  credentialCheckboxLabel: { fr: string; en: string };
  lineItemTitle: { fr: string; en: string };
  lineItemNotePending: { fr: string; en: string };
  lineItemNoteDone: { fr: string; en: string };
}

const DEFAULT_PREPARATION_CONFIG: ProgramPreparationConfig = {
  languageRequirement: "conditional",
  languageTestEur: 250,
  languageAppliesToSpouse: false,
  languageCheckboxLabel: {
    fr: "Test de langue officiel déjà passé (ou non exigé)",
    en: "Official language exam already passed (or not required)",
  },
  credentialRequirement: "conditional",
  credentialPendingEur: 140,
  credentialDoneResidualEur: 0,
  credentialAppliesToSpouse: false,
  credentialCheckboxLabel: {
    fr: "Diplômes déjà traduits, apostillés ou évalués",
    en: "Degrees already translated, apostilled, or evaluated",
  },
  lineItemTitle: {
    fr: "Tests de langue requis & légalisation / traductions",
    en: "Required language exams & document legalization",
  },
  lineItemNotePending: {
    fr: "Estimation des frais d'examen requis, légalisations et traductions certifiées selon le programme.",
    en: "Estimated required exam fees, document legalization, and certified translations for this pathway.",
  },
  lineItemNoteDone: {
    fr: "Déjà effectués : aucun frais supplémentaire de test ou de traduction à prévoir.",
    en: "Already completed: no additional exam or translation costs expected.",
  },
};

const PROGRAM_PREPARATION_CONFIGS: Record<string, ProgramPreparationConfig> = {
  "canada-entree-express": {
    languageRequirement: "mandatory",
    languageTestEur: 280,
    languageAppliesToSpouse: true,
    languageCheckboxLabel: {
      fr: "J'ai déjà passé mon test de langue (TEF / TCF / IELTS)",
      en: "Language exam already passed (IELTS / TEF / TCF)",
    },
    credentialRequirement: "mandatory",
    credentialPendingEur: 260,
    credentialDoneResidualEur: 90,
    credentialAppliesToSpouse: true,
    credentialCheckboxLabel: {
      fr: "J'ai déjà mon rapport d'équivalence EDE (WES / ICES / IQAS)",
      en: "Educational Credential Assessment already done (WES / ICES / IQAS)",
    },
    lineItemTitle: {
      fr: "Tests de langue (TEF / IELTS) & évaluation EDE (WES)",
      en: "Language tests (IELTS / TEF) & WES credential assessment",
    },
    lineItemNotePending: {
      fr: "TEF/TCF Canada ou IELTS agréé, rapport EDE (WES/ICES) et envois universitaires.",
      en: "Approved TEF/IELTS exam, WES/ICES ECA report, and university transcript dispatch.",
    },
    lineItemNoteDone: {
      fr: "Déjà effectués : seuls d'éventuels frais de copies ou traductions sont comptés.",
      en: "Already completed: only minor certified copies or translations are estimated.",
    },
  },
  "canada-contrat-travail-eimt": {
    languageRequirement: "conditional",
    languageTestEur: 280,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "J'ai déjà mon test de français NCLC 5+ (ou je pars via EIMT sans test)",
      en: "French test NCLC 5+ already passed (or applying via LMIA without exam)",
    },
    credentialRequirement: "none",
    credentialPendingEur: 0,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Aucune équivalence WES requise",
      en: "No WES evaluation required",
    },
    lineItemTitle: {
      fr: "Test de français Mobilité Francophone C16 (TEF / TCF)",
      en: "Francophone Mobility C16 French test (TEF / TCF)",
    },
    lineItemNotePending: {
      fr: "Requis pour la dispense EIMT (Code C16, demandeur principal). Aucune équivalence de diplôme exigée pour un permis fermé.",
      en: "Required for LMIA-exempt Francophone Mobility (C16, principal applicant). No credential evaluation required for a closed work permit.",
    },
    lineItemNoteDone: {
      fr: "Test déjà validé (ou EIMT sans test requis) : aucune équivalence de diplôme à prévoir.",
      en: "Test already passed (or LMIA route without exam): no credential evaluation required.",
    },
  },
  "canada-arrima-quebec": {
    languageRequirement: "mandatory",
    languageTestEur: 280,
    languageAppliesToSpouse: true,
    languageCheckboxLabel: {
      fr: "J'ai déjà passé le TEF / TCF Québec ou DALF",
      en: "TEF / TCF Quebec or DALF exam already passed",
    },
    credentialRequirement: "conditional",
    credentialPendingEur: 140,
    credentialDoneResidualEur: 60,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mes diplômes certifiés / évaluation MIFI sont déjà prêts",
      en: "Certified diplomas / MIFI evaluation already prepared",
    },
    lineItemTitle: {
      fr: "Tests de langue (TEF / TCF Québec) & pièces académiques",
      en: "Language tests (TEF / TCF Quebec) & certified diplomas",
    },
    lineItemNotePending: {
      fr: "TEF/TCF Québec agréé + copies certifiées conformes et traductions pour le CSQ (MIFI).",
      en: "Approved TEF/TCF Quebec exam + certified degree copies and translations for CSQ (MIFI).",
    },
    lineItemNoteDone: {
      fr: "Déjà effectués : seuls d'éventuels frais de copies certifiées sont comptés.",
      en: "Already completed: only minor certified copy fees are estimated.",
    },
  },
  "lituanie-permis-travail-migris": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue requis",
      en: "No language exam required",
    },
    credentialRequirement: "mandatory",
    credentialPendingEur: 130,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mon casier judiciaire et mon diplôme sont déjà apostillés et traduits",
      en: "Criminal record and degree already apostilled and translated",
    },
    lineItemTitle: {
      fr: "Apostille / légalisation & traductions certifiées",
      en: "Document apostille / legalization & certified translations",
    },
    lineItemNotePending: {
      fr: "Aucun test de langue requis par MIGRIS : uniquement apostille/légalisation du casier, du diplôme et traductions.",
      en: "No language exam required by MIGRIS: apostille/legalization of police record, degree, and translations only.",
    },
    lineItemNoteDone: {
      fr: "Pièces déjà apostillées et traduites : aucun frais supplémentaire.",
      en: "Documents already apostilled and translated: no extra preparation fee.",
    },
  },
  "france-passeport-talent": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue requis",
      en: "No language exam required",
    },
    credentialRequirement: "conditional",
    credentialPendingEur: 90,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mon diplôme est déjà en français (ou traduit / attesté ENIC-NARIC)",
      en: "Degree already in French (or sworn translation / ENIC-NARIC ready)",
    },
    lineItemTitle: {
      fr: "Traductions certifiées & attestation de diplôme",
      en: "Certified translations & degree attestation",
    },
    lineItemNotePending: {
      fr: "Aucun test de langue requis : traduction assermentée (si diplôme hors francophonie) ou avis ENIC-NARIC uniquement.",
      en: "No language exam required: sworn French translation (if non-French degree) or ENIC-NARIC statement only.",
    },
    lineItemNoteDone: {
      fr: "Diplôme déjà prêt en français : aucun frais de traduction ou d'équivalence.",
      en: "Degree documents already ready in French: no translation or evaluation fee.",
    },
  },
  "allemagne-chancenkarte": {
    languageRequirement: "mandatory",
    languageTestEur: 220,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "J'ai déjà un certificat Allemand A1+ ou Anglais B2+",
      en: "German A1+ or English B2+ certificate already obtained",
    },
    credentialRequirement: "mandatory",
    credentialPendingEur: 250,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mon diplôme est déjà reconnu H+ sur Anabin ou j'ai l'attestation ZAB",
      en: "Degree already verified H+ on Anabin or ZAB statement obtained",
    },
    lineItemTitle: {
      fr: "Test de langue (Allemand A1 / Anglais B2) & reconnaissance Anabin/ZAB",
      en: "Language test (German A1 / English B2) & Anabin/ZAB recognition",
    },
    lineItemNotePending: {
      fr: "Certificat A1/B2 requis + vérification Anabin (gratuite si H+) ou attestation ZAB (~208 €) et traductions.",
      en: "A1/B2 language certificate + Anabin check (free if H+) or ZAB comparability (~€208) and translations.",
    },
    lineItemNoteDone: {
      fr: "Test A1/B2 et reconnaissance Anabin/ZAB déjà validés : aucun frais supplémentaire.",
      en: "Language certificate and Anabin/ZAB recognition already completed.",
    },
  },
  "chine-visa-z-permis-travail": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue requis",
      en: "No language exam required",
    },
    credentialRequirement: "mandatory",
    credentialPendingEur: 160,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mon diplôme et mon casier sont déjà apostillés / légalisés et traduits",
      en: "Degree and police clearance already apostilled / legalized and translated",
    },
    lineItemTitle: {
      fr: "Apostille / légalisation du diplôme & traductions",
      en: "Degree apostille / legalization & certified translations",
    },
    lineItemNotePending: {
      fr: "Aucun test de langue requis : apostille La Haye (ou légalisation) du diplôme, du casier judiciaire et traductions.",
      en: "No language exam required: Hague Apostille (or legalization) of degree, police record, and translations only.",
    },
    lineItemNoteDone: {
      fr: "Diplôme et casier déjà apostillés et traduits : aucun frais supplémentaire.",
      en: "Degree and police clearance already apostilled and translated.",
    },
  },
  "russie-specialiste-hqs-vks": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue requis",
      en: "No language exam required",
    },
    credentialRequirement: "mandatory",
    credentialPendingEur: 120,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mes diplômes sont déjà traduits et notariés en russe",
      en: "Degrees already translated and notarized in Russian",
    },
    lineItemTitle: {
      fr: "Traductions notariées en russe des diplômes",
      en: "Notarized Russian degree translations",
    },
    lineItemNotePending: {
      fr: "Le statut HQS dispense de l'examen de langue russe : traductions notariées en russe des diplômes uniquement.",
      en: "HQS status waives the Russian language exam: notarized Russian translations only.",
    },
    lineItemNoteDone: {
      fr: "Traductions notariées en russe déjà prêtes : aucun frais supplémentaire.",
      en: "Notarized Russian translations already prepared.",
    },
  },
  "australie-skills-in-demand-482": {
    languageRequirement: "mandatory",
    languageTestEur: 270,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "J'ai déjà passé mon test d'anglais (IELTS / PTE Academic)",
      en: "English exam already passed (IELTS / PTE Academic)",
    },
    credentialRequirement: "conditional",
    credentialPendingEur: 180,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mes traductions / évaluations de compétences (si requises) sont prêtes",
      en: "Certified translations / skills assessment (if required) ready",
    },
    lineItemTitle: {
      fr: "Test d'anglais (IELTS / PTE) & évaluation des compétences",
      en: "English exam (IELTS / PTE) & skills assessment",
    },
    lineItemNotePending: {
      fr: "IELTS ou PTE Academic requis (demandeur principal) + traductions ou Skills Assessment selon le métier.",
      en: "IELTS or PTE Academic required (primary applicant) + translations or occupation skills assessment.",
    },
    lineItemNoteDone: {
      fr: "Test d'anglais et pièces académiques déjà prêts : aucun frais supplémentaire.",
      en: "English exam and qualification documents already completed.",
    },
  },
  "royaume-uni-skilled-worker": {
    languageRequirement: "mandatory",
    languageTestEur: 245,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "J'ai déjà l'IELTS for UKVI (B1+) ou une attestation Ecctis",
      en: "IELTS for UKVI (B1+) or Ecctis English statement already obtained",
    },
    credentialRequirement: "conditional",
    credentialPendingEur: 80,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mes justificatifs et traductions en anglais sont déjà prêts",
      en: "Supporting documents and English translations already ready",
    },
    lineItemTitle: {
      fr: "Test IELTS for UKVI (ou Ecctis) & traductions",
      en: "IELTS for UKVI test (or Ecctis) & translations",
    },
    lineItemNotePending: {
      fr: "Test IELTS agréé UKVI (demandeur principal) ou attestation Ecctis + traductions en anglais si nécessaires.",
      en: "UKVI-approved IELTS (primary applicant) or Ecctis statement + English translations if needed.",
    },
    lineItemNoteDone: {
      fr: "Preuve d'anglais UKVI et traductions déjà prêtes : aucun frais supplémentaire.",
      en: "UKVI English proof and translations already completed.",
    },
  },
  "portugal-visa-recherche-emploi": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue requis",
      en: "No language exam required",
    },
    credentialRequirement: "mandatory",
    credentialPendingEur: 110,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mon casier judiciaire et mes pièces sont déjà apostillés et traduits",
      en: "Criminal record and documents already apostilled and translated",
    },
    lineItemTitle: {
      fr: "Apostille du casier judiciaire & traductions",
      en: "Criminal record apostille & certified translations",
    },
    lineItemNotePending: {
      fr: "Aucun test de langue requis au Portugal : apostille et traduction certifiée des pièces consulaires uniquement.",
      en: "No language exam required in Portugal: apostille and certified translations of consular records only.",
    },
    lineItemNoteDone: {
      fr: "Pièces consulaires déjà apostillées et traduites : aucun frais supplémentaire.",
      en: "Consular documents already apostilled and translated.",
    },
  },
  "nouvelle-zelande-aewv": {
    languageRequirement: "conditional",
    languageTestEur: 250,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "J'ai déjà mon test d'anglais (IELTS / PTE) ou dispense ANZSCO",
      en: "English test (IELTS / PTE) already passed or ANZSCO-exempt",
    },
    credentialRequirement: "conditional",
    credentialPendingEur: 90,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mes traductions en anglais / pièces NZQA sont déjà prêtes",
      en: "English translations / NZQA qualification records already ready",
    },
    lineItemTitle: {
      fr: "Test d'anglais (IELTS / PTE) & traductions certifiées",
      en: "English test (IELTS / PTE) & certified translations",
    },
    lineItemNotePending: {
      fr: "IELTS/PTE selon catégorie ANZSCO (demandeur principal) + traductions ou IQA NZQA si nécessaire.",
      en: "IELTS/PTE per ANZSCO tier (primary applicant) + translations or NZQA IQA if needed.",
    },
    lineItemNoteDone: {
      fr: "Test d'anglais et traductions déjà prêts : aucun frais supplémentaire.",
      en: "English test and translations already completed.",
    },
  },
  "emirats-visa-travail-green-visa": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue requis",
      en: "No language exam required",
    },
    credentialRequirement: "mandatory",
    credentialPendingEur: 200,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mon diplôme est déjà légalisé / attesté (Affaires étrangères & MOFAIC)",
      en: "Degree already legalized / attested (Foreign Affairs & MOFAIC)",
    },
    lineItemTitle: {
      fr: "Attestation / légalisation de diplôme MOFAIC",
      en: "MOFAIC diploma attestation & embassy legalization",
    },
    lineItemNotePending: {
      fr: "Aucun test de langue requis aux Émirats : uniquement la légalisation du diplôme (Affaires étrangères, ambassade ÉAU, MOFAIC).",
      en: "No language exam required in the UAE: degree legalization only (Foreign Affairs, UAE Embassy, MOFAIC).",
    },
    lineItemNoteDone: {
      fr: "Diplôme déjà attesté MOFAIC : aucun frais de légalisation supplémentaire.",
      en: "Degree already MOFAIC-attested: no extra legalization fee.",
    },
  },
  "usa-visa-h1b-eb3": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue officiel exigé par l'USCIS",
      en: "No standardized USCIS language exam required",
    },
    credentialRequirement: "conditional",
    credentialPendingEur: 170,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mon évaluation académique US (WES / NACES) est déjà prête",
      en: "US academic credential evaluation (WES / NACES) already completed",
    },
    lineItemTitle: {
      fr: "Évaluation académique US & traductions certifiées",
      en: "US degree evaluation & certified English translations",
    },
    lineItemNotePending: {
      fr: "Évaluation US (si diplôme hors États-Unis) et traductions certifiées en anglais pour le dossier I-129 / DS-160.",
      en: "US academic equivalency (for non-US degrees) and certified English translations for I-129 / DS-160.",
    },
    lineItemNoteDone: {
      fr: "Évaluation académique et traductions en anglais déjà prêtes.",
      en: "Academic equivalency and English translations already ready.",
    },
  },
  "espagne-carte-bleue-nomade": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue exigé par l'UGE-CE",
      en: "No official language exam required by UGE-CE",
    },
    credentialRequirement: "mandatory",
    credentialPendingEur: 130,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mon casier judiciaire et mes pièces sont déjà apostillés et traduits en espagnol",
      en: "Criminal record and documents already apostilled and sworn-translated to Spanish",
    },
    lineItemTitle: {
      fr: "Apostille casier judiciaire & traduction jurée espagnol",
      en: "Criminal record apostille & sworn Spanish translation",
    },
    lineItemNotePending: {
      fr: "Aucun test d'espagnol exigé : uniquement apostille et traduction assermentée en espagnol des pièces.",
      en: "No Spanish language test required: Hague apostille and sworn Spanish translations only.",
    },
    lineItemNoteDone: {
      fr: "Apostille et traductions jurées espagnoles déjà prêtes.",
      en: "Apostille and sworn Spanish translations already ready.",
    },
  },
  "pays-bas-kennismigrant": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de néerlandais exigé (IND)",
      en: "No Dutch language test required (IND)",
    },
    credentialRequirement: "conditional",
    credentialPendingEur: 95,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mes actes et justificatifs sont déjà apostillés / traduits en anglais",
      en: "Civil status & records already apostilled / translated into English",
    },
    lineItemTitle: {
      fr: "Apostille & traductions certifiées en anglais (IND)",
      en: "Apostille & certified English translations (IND)",
    },
    lineItemNotePending: {
      fr: "Aucun test de langue requis par l'IND : uniquement légalisation/apostille éventuelle des actes civils et diplômes.",
      en: "No IND language exam required: apostille/legalization and English translations of civil/degree records only.",
    },
    lineItemNoteDone: {
      fr: "Pièces et traductions en anglais déjà prêtes.",
      en: "Documents and English translations already ready.",
    },
  },
  "irlande-critical-skills": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test officiel exigé par le DETE pour le permis",
      en: "No official language test mandated by DETE",
    },
    credentialRequirement: "conditional",
    credentialPendingEur: 85,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mes diplômes et justificatifs sont déjà traduits en anglais",
      en: "Degrees and supporting records already translated into English",
    },
    lineItemTitle: {
      fr: "Traductions certifiées en anglais (DETE / Visa D)",
      en: "Certified English translations (DETE / Visa D)",
    },
    lineItemNotePending: {
      fr: "Traductions certifiées en anglais des diplômes et lettres d'expérience pour le dossier EPOS / Visa D.",
      en: "Certified English translations of degrees and work history for EPOS / Visa D filing.",
    },
    lineItemNoteDone: {
      fr: "Pièces et traductions en anglais déjà prêtes.",
      en: "Documents and English translations already ready.",
    },
  },
  "suisse-permis-b": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue officiel requis au dépôt cantonal initial",
      en: "No mandatory initial cantonal language exam",
    },
    credentialRequirement: "conditional",
    credentialPendingEur: 100,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Mes diplômes et extraits sont déjà traduits / légalisés",
      en: "Degrees and civil records already translated / legalized",
    },
    lineItemTitle: {
      fr: "Légalisation et traductions certifiées (Canton / SEM)",
      en: "Document legalization & certified translations (Canton / SEM)",
    },
    lineItemNotePending: {
      fr: "Traductions certifiées et légalisation du casier judiciaire pour l'office cantonal et le visa D.",
      en: "Certified translations and legalized criminal record for cantonal & SEM approval.",
    },
    lineItemNoteDone: {
      fr: "Pièces cantonales déjà traduites et légalisées.",
      en: "Cantonal supporting documents already ready.",
    },
  },
  "belgique-permis-unique": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue requis (Permis Unique)",
      en: "No language exam required (Single Permit)",
    },
    credentialRequirement: "mandatory",
    credentialPendingEur: 135,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Casier judiciaire apostillé, certificat médical et traductions prêts",
      en: "Apostilled police record, medical certificate, and translations ready",
    },
    lineItemTitle: {
      fr: "Apostille casier, certificat médical agréé & traductions",
      en: "Police record apostille, approved medical & translations",
    },
    lineItemNotePending: {
      fr: "Légalisation / apostille du casier judiciaire, visite médicale consulaire agréée et traductions si hors français.",
      en: "Police clearance apostille, embassy-approved medical exam, and certified translations.",
    },
    lineItemNoteDone: {
      fr: "Casier apostillé et certificat médical déjà prêts.",
      en: "Apostilled police record and medical clearance already ready.",
    },
  },
  "luxembourg-carte-bleue": {
    languageRequirement: "none",
    languageTestEur: 0,
    languageAppliesToSpouse: false,
    languageCheckboxLabel: {
      fr: "Aucun test de langue officiel exigé (Carte Bleue UE)",
      en: "No mandatory official language test (EU Blue Card)",
    },
    credentialRequirement: "mandatory",
    credentialPendingEur: 110,
    credentialDoneResidualEur: 0,
    credentialAppliesToSpouse: false,
    credentialCheckboxLabel: {
      fr: "Casier judiciaire et diplômes déjà apostillés / légalisés",
      en: "Criminal record and degrees already apostilled / legalized",
    },
    lineItemTitle: {
      fr: "Apostille du casier judiciaire & copies certifiées",
      en: "Criminal record apostille & certified diploma copies",
    },
    lineItemNotePending: {
      fr: "Aucun examen linguistique exigé : uniquement apostille/légalisation des pièces et traductions certifiées si nécessaire.",
      en: "No language test required: apostille/legalization and certified translations if applicable.",
    },
    lineItemNoteDone: {
      fr: "Pièces officielles déjà apostillées et certifiées.",
      en: "Official documents already apostilled and certified.",
    },
  },
};

const VISITOR_OR_BUSINESS_PREP_CONFIG: ProgramPreparationConfig = {
  languageRequirement: "none",
  languageTestEur: 0,
  languageAppliesToSpouse: false,
  languageCheckboxLabel: {
    fr: "Aucun test de langue requis",
    en: "No language exam required",
  },
  credentialRequirement: "none",
  credentialPendingEur: 0,
  credentialDoneResidualEur: 0,
  credentialAppliesToSpouse: false,
  credentialCheckboxLabel: {
    fr: "Aucune équivalence de diplôme requise",
    en: "No degree evaluation required",
  },
  lineItemTitle: {
    fr: "Préparation voyage & assurance",
    en: "Travel prep & insurance",
  },
  lineItemNotePending: {
    fr: "Aucun test de langue ni équivalence de diplôme requis pour ce visa.",
    en: "No language exam or credential evaluation required for this visa.",
  },
  lineItemNoteDone: {
    fr: "Aucun test ni traduction requis.",
    en: "No exam or translation required.",
  },
};

export function getProgramPreparationConfig(
  programSlug: string
): ProgramPreparationConfig {
  if (PROGRAM_PREPARATION_CONFIGS[programSlug]) {
    return PROGRAM_PREPARATION_CONFIGS[programSlug];
  }
  if (
    programSlug.startsWith("visa-visiteur-") ||
    programSlug.startsWith("visa-affaires-")
  ) {
    return VISITOR_OR_BUSINESS_PREP_CONFIG;
  }
  if (programSlug.startsWith("bourse-")) {
    return {
      ...DEFAULT_PREPARATION_CONFIG,
      languageTestEur: 220,
      credentialPendingEur: 110,
      languageCheckboxLabel: {
        fr: "J'ai déjà mon test de langue ou j'en suis dispensé",
        en: "Language certificate already obtained or waived",
      },
      credentialCheckboxLabel: {
        fr: "Mes diplômes et relevés sont déjà traduits / notariés",
        en: "Degrees and transcripts already translated / notarized",
      },
    };
  }
  return DEFAULT_PREPARATION_CONFIG;
}

function buildPreparationLineNote(
  prep: ProgramPreparationConfig,
  languageDone: boolean,
  credentialDone: boolean,
  isEn: boolean
): string {
  if (languageDone && credentialDone) {
    return isEn ? prep.lineItemNoteDone.en : prep.lineItemNoteDone.fr;
  }
  if (
    languageDone &&
    !credentialDone &&
    prep.languageRequirement !== "none" &&
    prep.credentialRequirement !== "none"
  ) {
    return isEn
      ? "Language test already validated: credential assessment / document legalization and translations remain."
      : "Test de langue déjà validé : il reste les frais de reconnaissance, légalisation ou traductions.";
  }
  if (
    !languageDone &&
    credentialDone &&
    prep.languageRequirement !== "none" &&
    prep.credentialRequirement !== "none"
  ) {
    return isEn
      ? "Credential dossier already completed: official language exam registration remains."
      : "Dossier académique déjà validé : il reste les frais d'inscription au test de langue officiel.";
  }
  return isEn ? prep.lineItemNotePending.en : prep.lineItemNotePending.fr;
}

/**
 * Calcule une estimation transparente du coût complet d'un départ autonome par programme.
 */
export function simulateImmigrationCost(
  program: Pick<
    ImmigrationProgramRecord,
    "slug" | "countrySlug" | "estimatedCostEur" | "guidePriceEur"
  >,
  input: CostSimulationInput,
  locale: Locale = "fr"
): CostSimulationResult {
  const isEn = locale === "en";
  const isShortStayOrBusiness =
    program.slug.startsWith("visa-visiteur-") ||
    program.slug.startsWith("visa-affaires-");
  const isScholarship = program.slug.startsWith("bourse-");
  const adults = input.familyType === "solo" ? 1 : 2;
  const children = input.familyType === "famille" ? Math.max(1, input.childrenCount) : 0;
  const totalTravelers = adults + children;

  // Frais gouvernementaux (base adulte + 85% conjoint + 30% par enfant)
  const officialMultiplier = adults === 2 ? 1.85 + children * 0.3 : 1 + children * 0.3;
  const officialFeesEur = Math.round(program.estimatedCostEur * officialMultiplier);

  // Tests de langue + équivalence/légalisation/traductions selon les règles réelles du programme
  const prep = getProgramPreparationConfig(program.slug);
  const languageApplicants = prep.languageAppliesToSpouse ? adults : 1;
  const credentialApplicants = prep.credentialAppliesToSpouse ? adults : 1;

  const languageDone = prep.languageRequirement === "none" || input.hasLanguageTest;
  const credentialDone = prep.credentialRequirement === "none" || input.hasDiplomaEval;

  const languageTestEur = languageDone ? 0 : languageApplicants * prep.languageTestEur;
  const diplomaAndTranslationsEur =
    prep.credentialRequirement === "none"
      ? 0
      : credentialApplicants *
        (input.hasDiplomaEval ? prep.credentialDoneResidualEur : prep.credentialPendingEur);
  const medicalAndPoliceEur = isShortStayOrBusiness ? 0 : totalTravelers * 180;
  const preparationFeesEur =
    languageTestEur + diplomaAndTranslationsEur + medicalAndPoliceEur;

  // Billet d'avion + assurance voyage + 1er mois installation
  const unitFlight =
    FLIGHT_ESTIMATE_BY_ZONE_AND_DEST[input.departureZone]?.[program.countrySlug] ??
    800;
  const flightsEur = isScholarship
    ? 0
    : Math.round(unitFlight * (adults + children * 0.75));
  const insuranceEur = isScholarship ? 0 : totalTravelers * (isShortStayOrBusiness ? 60 : 120);
  const firstMonthBufferEur = isScholarship
    ? 250
    : isShortStayOrBusiness
      ? 650
      : program.countrySlug === "emirats" || input.hasJobOffer
        ? 750
        : 1200 + children * 300;
  const travelAndHousingEur = input.includeFlightAndHousing
    ? flightsEur + insuranceEur + firstMonthBufferEur
    : 0;

  // Preuve de fonds officielle requise
  const baseProof = PROOF_OF_FUNDS_BASE_EUR[program.slug] ?? 0;
  const proofWaivedByOffer =
    input.hasJobOffer &&
    (program.slug === "canada-entree-express" ||
      program.slug === "royaume-uni-skilled-worker" ||
      program.slug === "canada-contrat-travail-eimt");
  const proofOfFundsEur = proofWaivedByOffer
    ? 0
    : baseProof > 0
      ? Math.round(baseProof * (adults === 2 ? 1.25 : 1) + children * 1800)
      : 0;

  const totalCashRequiredEur =
    officialFeesEur + preparationFeesEur + travelAndHousingEur;
  const totalWithProofOfFundsEur = totalCashRequiredEur + proofOfFundsEur;

  // Comparaison réaliste avec honoraires d'agences privées classiques (1 200 € à 3 800 €)
  const estimatedAgencyFeeEur = isShortStayOrBusiness
    ? 1200
    : program.countrySlug === "canada" || program.countrySlug === "australie"
      ? 3800
      : 2600;
  const savingsWithNichotEur = Math.max(
    0,
    estimatedAgencyFeeEur - program.guidePriceEur
  );

  const lineItems: CostLineItem[] = [
    {
      label: isEn
        ? "Official visa, filing & biometrics fees"
        : "Frais officiels de visa, dossier & biométrie",
      amountEur: officialFeesEur,
      note: isEn
        ? `For ${totalTravelers} traveler(s) based on official government fees.`
        : `Pour ${totalTravelers} personne(s) selon le barème officiel.`,
    },
  ];

  if (prep.languageRequirement !== "none" || prep.credentialRequirement !== "none") {
    lineItems.push({
      label: isEn ? prep.lineItemTitle.en : prep.lineItemTitle.fr,
      amountEur: languageTestEur + diplomaAndTranslationsEur,
      note: buildPreparationLineNote(prep, languageDone, credentialDone, isEn),
    });
  }

  if (medicalAndPoliceEur > 0) {
    lineItems.push({
      label: isEn
        ? "Panel physician medical exam & police clearance"
        : "Visite médicale réglementaire & casiers judiciaires",
      amountEur: medicalAndPoliceEur,
      note: isEn
        ? "Designated medical clinics and official criminal record certificates."
        : "Centres médicaux désignés et légalisations.",
    });
  }

  if (input.includeFlightAndHousing) {
    lineItems.push(
      {
        label: isEn
          ? "One-way flights & initial travel medical insurance"
          : "Billets d'avion & assurance visa initiale",
        amountEur: flightsEur + insuranceEur,
        note: isEn
          ? "Estimated one-way airfare from your departure region."
          : "Estimation aller simple selon votre zone de départ.",
      },
      {
        label: isEn
          ? "First-month settlement buffer (housing & local transit)"
          : "Fonds d'installation premier mois (logement & transport)",
        amountEur: firstMonthBufferEur,
        note: isEn
          ? "Recommended arrival cushion before your first paycheck."
          : "Coussin de sécurité conseillé à l'arrivée.",
      }
    );
  }

  return {
    officialFeesEur,
    preparationFeesEur,
    travelAndHousingEur,
    proofOfFundsEur,
    totalCashRequiredEur,
    totalWithProofOfFundsEur,
    estimatedAgencyFeeEur,
    savingsWithNichotEur,
    lineItems,
  };
}
