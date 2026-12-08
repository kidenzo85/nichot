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
  },
};

const PROOF_OF_FUNDS_BASE_EUR: Record<string, number> = {
  "canada-entree-express": 10310,
  "canada-arrima-quebec": 2900,
  "allemagne-chancenkarte": 13092,
  "portugal-visa-recherche-emploi": 2610,
  "royaume-uni-skilled-worker": 1480,
};

/**
 * Calcule une estimation transparente du coût complet d'un départ autonome par programme.
 */
export function simulateImmigrationCost(
  program: ImmigrationProgramRecord,
  input: CostSimulationInput,
  locale: Locale = "fr"
): CostSimulationResult {
  const isEn = locale === "en";
  const adults = input.familyType === "solo" ? 1 : 2;
  const children = input.familyType === "famille" ? Math.max(1, input.childrenCount) : 0;
  const totalTravelers = adults + children;

  // Frais gouvernementaux (base adulte + 85% conjoint + 30% par enfant)
  const officialMultiplier = adults === 2 ? 1.85 + children * 0.3 : 1 + children * 0.3;
  const officialFeesEur = Math.round(program.estimatedCostEur * officialMultiplier);

  // Tests de langue + équivalence/traductions/apostille + visite médicale
  const languageTestEur = input.hasLanguageTest ? 0 : adults * 280;
  const diplomaAndTranslationsEur = input.hasDiplomaEval ? 90 : adults * 260;
  const medicalAndPoliceEur = totalTravelers * 180;
  const preparationFeesEur =
    languageTestEur + diplomaAndTranslationsEur + medicalAndPoliceEur;

  // Billet d'avion + assurance voyage + 1er mois installation
  const unitFlight =
    FLIGHT_ESTIMATE_BY_ZONE_AND_DEST[input.departureZone]?.[program.countrySlug] ??
    800;
  const flightsEur = Math.round(unitFlight * (adults + children * 0.75));
  const insuranceEur = totalTravelers * 120;
  const firstMonthBufferEur =
    program.countrySlug === "emirats" || input.hasJobOffer ? 750 : 1200 + children * 300;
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

  // Comparaison réaliste avec honoraires d'agences privées classiques (2 500 € à 5 500 €)
  const estimatedAgencyFeeEur =
    program.countrySlug === "canada" || program.countrySlug === "australie"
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
    {
      label: isEn
        ? "Language tests (IELTS / TEF) & credential evaluation"
        : "Tests de langue (TEF / IELTS) & équivalence diplômes",
      amountEur: languageTestEur + diplomaAndTranslationsEur,
      note:
        input.hasLanguageTest && input.hasDiplomaEval
          ? isEn
            ? "Already completed: only certified translations/copies are estimated."
            : "Déjà effectués : seuls les frais de traduction/copie sont comptés."
          : isEn
            ? "Approved tests, WES/Anabin/apostille evaluations & certified translations."
            : "Tests agréés, WES/Anabin/apostilles et traductions certifiées.",
    },
    {
      label: isEn
        ? "Panel physician medical exam & police clearance"
        : "Visite médicale réglementaire & casiers judiciaires",
      amountEur: medicalAndPoliceEur,
      note: isEn
        ? "Designated medical clinics and official criminal record certificates."
        : "Centres médicaux désignés et légalisations.",
    },
  ];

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
