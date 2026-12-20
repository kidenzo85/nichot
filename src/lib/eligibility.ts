import type { Locale } from "@/lib/i18n/config";
import type { ImmigrationProgramRecord } from "@/types/domain";

export interface EligibilityInput {
  age: number;
  experienceYears: number;
  educationLevel: "secondaire" | "bac2" | "licence" | "master_plus";
  languageLevel: "debutant" | "intermediaire" | "courant" | "bilingue";
  hasJobOffer: boolean;
}

export interface EligibilityResult {
  score: number;
  verdictLabel:
    | "Très favorable"
    | "Favorable avec préparation"
    | "À renforcer"
    | "Highly favorable"
    | "Favorable with preparation"
    | "Needs strengthening";
  strengths: string[];
  actionItems: string[];
}

/**
 * Évalue en 60 secondes la compatibilité d'un profil avec un programme d'immigration donné.
 */
export function evaluateProgramEligibility(
  program: ImmigrationProgramRecord,
  input: EligibilityInput,
  locale: Locale = "fr"
): EligibilityResult {
  const isEn = locale === "en";
  let score = 35;
  const strengths: string[] = [];
  const actionItems: string[] = [];

  // Âge
  if (input.age >= 21 && input.age <= 35) {
    score += 18;
    strengths.push(
      isEn
        ? "Optimal age bracket (21 to 35) for points-based immigration systems."
        : "Tranche d'âge optimale (21 à 35 ans) pour les grilles à points."
    );
  } else if (input.age <= 45) {
    score += 10;
    strengths.push(
      isEn
        ? "Eligible age for employer-sponsored and job-offer pathways."
        : "Âge compatible avec les programmes basés sur un contrat de travail."
    );
  } else {
    score += 4;
    actionItems.push(
      isEn
        ? "Prioritize employer-sponsored contracts or specialized senior talent tracks."
        : "Privilégier les voies par contrat d'employeur ou expertise rare."
    );
  }

  // Expérience
  if (input.experienceYears >= 3) {
    score += 20;
    strengths.push(
      isEn
        ? `${input.experienceYears} years of verifiable experience: major advantage.`
        : `${input.experienceYears} ans d'expérience vérifiable : atout majeur.`
    );
  } else if (input.experienceYears >= 1) {
    score += 12;
    strengths.push(
      isEn
        ? "Initial professional experience secured (1 to 2 years)."
        : "Première expérience professionnelle acquise (1 à 2 ans)."
    );
  } else {
    actionItems.push(
      isEn
        ? "Gain at least 12 months of continuous experience in your occupation."
        : "Acquérir au moins 12 mois d'expérience continue dans votre métier."
    );
  }

  // Diplôme
  if (input.educationLevel === "master_plus") {
    score += 16;
    strengths.push(
      isEn
        ? "Master's degree highly valued for skilled worker visas and Express Entry."
        : "Diplôme Bac+5 / Master valorisé pour les visas qualifiés et Entrée Express."
    );
  } else if (input.educationLevel === "licence") {
    score += 13;
    strengths.push(
      isEn
        ? "Bachelor's degree meets the threshold for most skilled work permits."
        : "Niveau Licence / Bac+3 conforme à la majorité des permis de travail."
    );
  } else if (input.educationLevel === "bac2") {
    score += 8;
    actionItems.push(
      isEn
        ? "Highlight technical certifications and documented hands-on experience."
        : "Faire valoir les certifications techniques et l'expérience pratique."
    );
  } else {
    score += 4;
    actionItems.push(
      isEn
        ? "Target shortage occupations that accept vocational or trade credentials."
        : "Cibler les secteurs en tension acceptant les qualifications professionnelles."
    );
  }

  // Langues
  if (input.languageLevel === "bilingue" || input.languageLevel === "courant") {
    score += 15;
    strengths.push(
      isEn
        ? "Strong language proficiency for official tests (IELTS / TEF)."
        : "Maîtrise linguistique solide pour passer les tests officiels (TEF / IELTS)."
    );
  } else if (input.languageLevel === "intermediaire") {
    score += 8;
    actionItems.push(
      isEn
        ? "Aim for certified B2 level to boost CRS points or secure employer trust."
        : "Viser le niveau B2 certifié pour maximiser vos points ou convaincre un recruteur."
    );
  } else {
    actionItems.push(
      isEn
        ? "Start structured language training (English or destination language)."
        : "Démarrer une remise à niveau linguistique ciblée (anglais ou langue du pays)."
    );
  }

  // Offre d'emploi
  const isWorkContractProgram =
    program.category.toLowerCase().includes("contrat") ||
    [
      "lituanie",
      "chine",
      "russie",
      "royaume-uni",
      "australie",
      "nouvelle-zelande",
      "usa",
      "france-passeport-talent",
      "pays-bas",
      "irlande",
      "suisse",
      "belgique",
      "luxembourg",
      "emirats",
    ].some((token) => program.slug.includes(token));

  if (input.hasJobOffer) {
    score += 15;
    strengths.push(
      isEn
        ? "Active job offer or signed contract significantly accelerates visa processing."
        : "Promesse d'embauche ou offre active : accélère nettement le visa."
    );
  } else if (isWorkContractProgram) {
    score -= 10;
    actionItems.push(
      isEn
        ? "Apply first to visa-sponsored jobs on Nichot with a country-matched resume."
        : "Postuler d'abord aux offres parrainées sur Nichot avec un CV adapté au pays."
    );
  } else {
    actionItems.push(
      isEn
        ? "Prepare an ATS resume matching local standards to run interviews in parallel."
        : "Préparer un CV au format du pays pour décrocher des entretiens en parallèle."
    );
  }

  const finalScore = Math.min(97, Math.max(22, score));
  const verdictLabel = isEn
    ? finalScore >= 75
      ? "Highly favorable"
      : finalScore >= 55
        ? "Favorable with preparation"
        : "Needs strengthening"
    : finalScore >= 75
      ? "Très favorable"
      : finalScore >= 55
        ? "Favorable avec préparation"
        : "À renforcer";

  return {
    score: finalScore,
    verdictLabel,
    strengths,
    actionItems,
  };
}
