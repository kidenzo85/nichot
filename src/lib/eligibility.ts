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
  verdictLabel: "Très favorable" | "Favorable avec préparation" | "À renforcer";
  strengths: string[];
  actionItems: string[];
}

/**
 * Évalue en 60 secondes la compatibilité d'un profil avec un programme d'immigration donné.
 */
export function evaluateProgramEligibility(
  program: ImmigrationProgramRecord,
  input: EligibilityInput
): EligibilityResult {
  let score = 35;
  const strengths: string[] = [];
  const actionItems: string[] = [];

  // Âge
  if (input.age >= 21 && input.age <= 35) {
    score += 18;
    strengths.push("Tranche d'âge optimale (21 à 35 ans) pour les grilles à points.");
  } else if (input.age <= 45) {
    score += 10;
    strengths.push("Âge compatible avec les programmes basés sur un contrat de travail.");
  } else {
    score += 4;
    actionItems.push("Privilégier les voies par contrat d'employeur ou expertise rare.");
  }

  // Expérience
  if (input.experienceYears >= 3) {
    score += 20;
    strengths.push(`${input.experienceYears} ans d'expérience vérifiable : atout majeur.`);
  } else if (input.experienceYears >= 1) {
    score += 12;
    strengths.push("Première expérience professionnelle acquise (1 à 2 ans).");
  } else {
    actionItems.push("Acquérir au moins 12 mois d'expérience continue dans votre métier.");
  }

  // Diplôme
  if (input.educationLevel === "master_plus") {
    score += 16;
    strengths.push("Diplôme Bac+5 / Master valorisé pour les visas qualifiés et Entrée Express.");
  } else if (input.educationLevel === "licence") {
    score += 13;
    strengths.push("Niveau Licence / Bac+3 conforme à la majorité des permis de travail.");
  } else if (input.educationLevel === "bac2") {
    score += 8;
    actionItems.push("Faire valoir les certifications techniques et l'expérience pratique.");
  } else {
    score += 4;
    actionItems.push("Cibler les secteurs en tension acceptant les qualifications professionnelles.");
  }

  // Langues
  if (input.languageLevel === "bilingue" || input.languageLevel === "courant") {
    score += 15;
    strengths.push("Maîtrise linguistique solide pour passer les tests officiels (TEF / IELTS).");
  } else if (input.languageLevel === "intermediaire") {
    score += 8;
    actionItems.push("Viser le niveau B2 certifié pour maximiser vos points ou convaincre un recruteur.");
  } else {
    actionItems.push("Démarrer une remise à niveau linguistique ciblée (anglais ou langue du pays).");
  }

  // Offre d'emploi
  const isWorkContractProgram =
    program.category.toLowerCase().includes("contrat") ||
    program.slug.includes("lituanie") ||
    program.slug.includes("chine") ||
    program.slug.includes("russie");

  if (input.hasJobOffer) {
    score += 15;
    strengths.push("Promesse d'embauche ou offre active : accélère nettement le visa.");
  } else if (isWorkContractProgram) {
    score -= 10;
    actionItems.push("Postuler d'abord aux offres parrainées sur Nichot avec un CV adapté au pays.");
  } else {
    actionItems.push("Préparer un CV au format du pays pour décrocher des entretiens en parallèle.");
  }

  const finalScore = Math.min(97, Math.max(22, score));
  const verdictLabel =
    finalScore >= 75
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
