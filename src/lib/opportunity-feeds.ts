import { INITIAL_OPPORTUNITIES } from "@/db/seed-opportunities";
import type {
  OpenStatus,
  OpportunityCategory,
  OpportunityRecord,
} from "@/types/domain";

export interface WeeklyOpportunitySyncResult {
  opportunities: OpportunityRecord[];
  liveDiscoveredCount: number;
  refreshedCatalogCount: number;
  sourceBreakdown: Record<string, number>;
  categoryBreakdown: Record<string, number>;
  errors: string[];
}

const REQUEST_TIMEOUT_MS = 4500;
const FEED_USER_AGENT = "NichotWeeklySync/1.0 (+https://www.nichot.com)";

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": FEED_USER_AGENT,
      },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (${url})`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

function slugify(input: string, maxLen = 48): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLen);
}

function classifyOpportunityCategory(text: string): OpportunityCategory {
  const lower = text.toLowerCase();
  if (/(scholarship|fellowship|bourse|chevening|commonwealth|daad|csc|grant|funding)/i.test(lower)) {
    return "bourse";
  }
  if (/(business|trade|investor|conference|canton|company|freelance|affaires|commerce)/i.test(lower)) {
    return "affaires";
  }
  if (/(student|study|university|academic|campus|tuition|etude|universit)/i.test(lower)) {
    return "etudes";
  }
  return "visiteur";
}

function resolveSeasonalStatus(
  opp: OpportunityRecord,
  monthZeroIndexed: number
): { status: OpenStatus; intakeWindowLabel: string; intakeWindowLabelEn: string } {
  const m = monthZeroIndexed + 1; // 1..12

  if (opp.slug === "bourse-gouvernementale-chine-csc") {
    const isOpen = m === 12 || (m >= 1 && m <= 3);
    return {
      status: isOpen ? "ouvert" : "selectif",
      intakeWindowLabel: isOpen
        ? "Campagne active (Décembre à Mars) - Dépôt Type A/B en cours"
        : "Préparation prochaine campagne (ouverture annuelle Décembre - Mars)",
      intakeWindowLabelEn: isOpen
        ? "Active window (December to March) - Type A/B filing open"
        : "Preparing next round (annual window opens December to March)",
    };
  }

  if (opp.slug === "bourse-france-excellence-eiffel") {
    const isOpen = m >= 10 || m === 1;
    return {
      status: isOpen ? "ouvert" : "selectif",
      intakeWindowLabel: isOpen
        ? "Campagne active (Octobre à Janvier) - Nominations universités ouvertes"
        : "Résultats / préparation campagne suivante (ouverture Octobre)",
      intakeWindowLabelEn: isOpen
        ? "Active window (October to January) - University nominations open"
        : "Review / preparation for next October nomination round",
    };
  }

  if (opp.slug === "bourse-allemagne-daad-epos") {
    const isOpen = m >= 8 && m <= 11;
    return {
      status: isOpen ? "ouvert" : "selectif",
      intakeWindowLabel: isOpen
        ? "Appels DAAD EPOS ouverts (Août à Novembre)"
        : "Sélection en cours / préparation des appels d'Août à Novembre",
      intakeWindowLabelEn: isOpen
        ? "DAAD EPOS calls open (August to November)"
        : "Selection in progress / prepare documents for August-November calls",
    };
  }

  if (opp.slug === "bourse-royaume-uni-chevening-commonwealth") {
    const isOpen = m >= 8 && m <= 11;
    return {
      status: isOpen ? "ouvert" : "selectif",
      intakeWindowLabel: isOpen
        ? "Campagne Chevening ouverte (Août à Novembre)"
        : "Entretiens en cours / prochaine ouverture annuelle en Août",
      intakeWindowLabelEn: isOpen
        ? "Chevening window open (August to November)"
        : "Interviews / next annual round opens in August",
    };
  }

  if (opp.slug === "etudes-france-campus-france") {
    const isOpen = m >= 10 || m <= 3;
    return {
      status: isOpen ? "ouvert" : "selectif",
      intakeWindowLabel: isOpen
        ? "Campagne Études en France ouverte (Octobre à Mars)"
        : "Inscriptions complémentaires / préparation rentrée suivante (Octobre)",
      intakeWindowLabelEn: isOpen
        ? "Etudes en France campaign open (October to March)"
        : "Late admissions / prepare for next October Campus France round",
    };
  }

  if (opp.slug === "visa-affaires-chine-visa-m-sourcing") {
    const nextFair = m >= 5 && m <= 10 ? "Foire d'Automne (Octobre)" : "Foire de Printemps (Avril)";
    const nextFairEn = m >= 5 && m <= 10 ? "Autumn Session (October)" : "Spring Session (April)";
    return {
      status: "ouvert",
      intakeWindowLabel: `Ouvert toute l'année (prochain pic : ${nextFair})`,
      intakeWindowLabelEn: `Open year-round (next major peak: ${nextFairEn})`,
    };
  }

  return {
    status: opp.status,
    intakeWindowLabel: opp.intakeWindowLabel,
    intakeWindowLabelEn: opp.intakeWindowLabelEn,
  };
}

/**
 * Rafraîchit le catalogue structuré (Études, Bourses, Visa Visiteur, Visa d'Affaires)
 * avec les fenêtres d'ouverture saisonnières actuelles.
 */
export function refreshSeasonalOpportunityCatalog(now = new Date()): OpportunityRecord[] {
  const nowIso = now.toISOString();
  const month = now.getUTCMonth();

  return INITIAL_OPPORTUNITIES.map((opp) => {
    const seasonal = resolveSeasonalStatus(opp, month);
    return {
      ...opp,
      status: seasonal.status,
      intakeWindowLabel: seasonal.intakeWindowLabel,
      intakeWindowLabelEn: seasonal.intakeWindowLabelEn,
      syncedAt: nowIso,
      updatedAt: nowIso,
    };
  });
}

// ---------------------------------------------------------------------------
// Flux 1 : GOV.UK Official Content Search (UK Study, Visitor, Business, Scholarships)
// ---------------------------------------------------------------------------
interface GovUkSearchResult {
  title?: string;
  description?: string;
  link?: string;
  public_timestamp?: string;
}

const GOV_UK_ALLOWED_PATHS = [
  "/student-visa",
  "/standard-visitor",
  "/graduate-visa",
  "/chevening",
  "/commonwealth-scholarships",
  "/youth-mobility",
];

export async function fetchGovUkOpportunities(now = new Date()): Promise<OpportunityRecord[]> {
  const nowIso = now.toISOString();
  const data = await fetchJsonWithTimeout<{ results?: GovUkSearchResult[] }>(
    "https://www.gov.uk/api/search.json?q=student+visa+standard+visitor+scholarship+business&count=12"
  );

  const items = data.results ?? [];
  const results: OpportunityRecord[] = [];

  for (const item of items) {
    const link = (item.link ?? "").trim();
    const titleEn = (item.title ?? "").trim();
    if (!link || !titleEn) continue;
    if (!GOV_UK_ALLOWED_PATHS.some((prefix) => link.startsWith(prefix))) continue;

    const category = classifyOpportunityCategory(`${titleEn} ${item.description ?? ""}`);
    const slugPart = slugify(link.replace(/^\//, ""), 36);
    const officialUrl = link.startsWith("http") ? link : `https://www.gov.uk${link}`;
    const descEn = (item.description ?? "").trim() || `Official UK Government guidance for ${titleEn}.`;

    results.push({
      id: `ext-govuk-${slugPart}`,
      slug: `ext-uk-${slugPart}`,
      externalId: `govuk:${link}`,
      countrySlug: "royaume-uni",
      category,
      status: "ouvert",
      title: `Royaume-Uni (Officiel GOV.UK) : ${titleEn}`,
      titleEn: `United Kingdom (Official GOV.UK): ${titleEn}`,
      shortSummary: `Mise à jour officielle GOV.UK : ${descEn}`,
      shortSummaryEn: descEn,
      fundingOrBudgetLabel:
        category === "bourse"
          ? "Bourse officielle / financement UK vérifié"
          : "Barème officiel GOV.UK en vigueur",
      fundingOrBudgetLabelEn:
        category === "bourse"
          ? "Official UK scholarship funding"
          : "Official GOV.UK current fee schedule",
      estimatedCostEur: category === "bourse" ? 0 : 140,
      intakeWindowLabel: "Actualisé hebdomadairement via GOV.UK",
      intakeWindowLabelEn: "Updated weekly via GOV.UK",
      processingTimeLabel: "3 à 8 semaines selon voie",
      processingTimeLabelEn: "3 to 8 weeks depending on route",
      eligibilityCriteria: [
        "Critères vérifiés directement sur le portail gouvernemental britannique GOV.UK.",
        "Passeport valide et justificatifs adaptés au motif du séjour.",
      ],
      eligibilityCriteriaEn: [
        "Eligibility verified directly via the official UK Government portal GOV.UK.",
        "Valid passport and supporting documents matching your travel purpose.",
      ],
      requiredDocuments: [
        "Passeport valide",
        "Justificatifs officiels listés sur GOV.UK",
      ],
      requiredDocumentsEn: [
        "Valid passport",
        "Official supporting documents listed on GOV.UK",
      ],
      arrivalSupportNote:
        "À l'arrivée au Royaume-Uni : conserve ton eVisa / justificatif électronique GOV.UK accessible hors ligne pour le passage eGate ou contrôle frontière.",
      arrivalSupportNoteEn:
        "On arrival in the UK: keep your GOV.UK eVisa share code and digital confirmation accessible offline for border inspection.",
      steps: [
        {
          stepNumber: 1,
          title: "Consulter les critères officiels actualisés sur GOV.UK",
          description: descEn,
          tip: "Vérifie toujours l'éligibilité eVisa avant de réserver ton vol.",
          estimatedDays: 7,
        },
      ],
      stepsEn: [
        {
          stepNumber: 1,
          title: "Review updated official criteria on GOV.UK",
          description: descEn,
          tip: "Always confirm digital eVisa requirements prior to booking flights.",
          estimatedDays: 7,
        },
      ],
      faq: [
        {
          question: "Cette opportunité provient-elle d'une source officielle britannique ?",
          answer:
            "Oui, elle est synchronisée chaque semaine directement depuis l'API publique de GOV.UK.",
        },
      ],
      faqEn: [
        {
          question: "Is this UK pathway sourced from an official government feed?",
          answer:
            "Yes, this entry is automatically refreshed weekly from the public GOV.UK Content Search API.",
        },
      ],
      officialUrl,
      sourceName: "GOV.UK Official Feed",
      seoTitle: `${titleEn} Royaume-Uni 2026 : Guide Officiel GOV.UK`.slice(0, 62),
      seoTitleEn: `UK ${titleEn} 2026 | Official GOV.UK Guidance`.slice(0, 62),
      seoDescription:
        `Information officielle GOV.UK pour ${titleEn} : conditions d'accès, pièces requises, frais et mise à jour hebdomadaire vérifiée.`.slice(
          0,
          158
        ),
      seoDescriptionEn:
        `Verified GOV.UK update for ${titleEn}: official requirements, fees, documents, and weekly automated status monitoring.`.slice(
          0,
          158
        ),
      isFeatured: false,
      isActive: true,
      syncedAt: nowIso,
      updatedAt: item.public_timestamp ? new Date(item.public_timestamp).toISOString() : nowIso,
    });
  }

  return results;
}

// ---------------------------------------------------------------------------
// Flux 2 : Open Canada Official Datasets & Guidance (Study, Scholarships, Visitor)
// ---------------------------------------------------------------------------
interface OpenCanadaPackage {
  id?: string;
  name?: string;
  title?: string;
  notes?: string;
  metadata_modified?: string;
}

export async function fetchOpenCanadaOpportunities(now = new Date()): Promise<OpportunityRecord[]> {
  const nowIso = now.toISOString();
  const data = await fetchJsonWithTimeout<{
    success?: boolean;
    result?: { results?: OpenCanadaPackage[] };
  }>(
    "https://open.canada.ca/data/en/api/3/action/package_search?q=international+scholarships+study+permit&rows=4"
  );

  const packages = data.result?.results ?? [];
  const results: OpportunityRecord[] = [];

  for (const pkg of packages.slice(0, 2)) {
    const id = (pkg.id ?? pkg.name ?? "").trim();
    const titleEn = (pkg.title ?? "").trim();
    if (!id || !titleEn) continue;

    const category = classifyOpportunityCategory(`${titleEn} ${pkg.notes ?? ""}`);
    const slugPart = slugify(pkg.name || titleEn, 48);
    const notesClean = (pkg.notes ?? "").replace(/\s+/g, " ").trim().slice(0, 260);
    const officialUrl = `https://open.canada.ca/data/en/dataset/${encodeURIComponent(id)}`;

    results.push({
      id: `ext-ca-${id.slice(0, 14)}`,
      slug: `ext-ca-${slugPart}`,
      externalId: `opencanada:${id}`,
      countrySlug: "canada",
      category,
      status: "ouvert",
      title: `Canada (Données Ouvertes IRCC / Affaires Mondiales) : ${titleEn.slice(0, 56)}`,
      titleEn: `Canada (Official Open Portal): ${titleEn.slice(0, 56)}`,
      shortSummary:
        notesClean ||
        "Programme et données officielles du gouvernement du Canada actualisés chaque semaine.",
      shortSummaryEn:
        notesClean ||
        "Official Government of Canada dataset and mobility program updated weekly.",
      fundingOrBudgetLabel:
        category === "bourse"
          ? "Bourses & programmes Affaires mondiales Canada"
          : "Barème officiel IRCC Canada",
      fundingOrBudgetLabelEn:
        category === "bourse"
          ? "Global Affairs Canada scholarship & exchange funding"
          : "Official IRCC Canada fee schedule",
      estimatedCostEur: category === "bourse" ? 0 : 125,
      intakeWindowLabel: "Actualisé chaque semaine via Open Canada",
      intakeWindowLabelEn: "Refreshed weekly via Open Canada",
      processingTimeLabel: "Variable selon session",
      processingTimeLabelEn: "Varies by intake",
      eligibilityCriteria: [
        "Critères publiés sur le portail officiel du gouvernement du Canada.",
      ],
      eligibilityCriteriaEn: [
        "Criteria published on the official Government of Canada portal.",
      ],
      requiredDocuments: ["Passeport valide", "Pièces académiques ou justificatifs d'affaires"],
      requiredDocumentsEn: ["Valid passport", "Academic transcripts or travel documents"],
      arrivalSupportNote:
        "Vérifie les conditions d'entrée actualisées sur canada.ca avant de réserver ton billet.",
      arrivalSupportNoteEn:
        "Confirm current entry requirements on canada.ca prior to booking your ticket.",
      steps: [
        {
          stepNumber: 1,
          title: "Consulter la fiche officielle du programme sur le portail Canada",
          description:
            notesClean || "Vérifie les dates d'ouverture et l'éligibilité par pays sur le portail officiel.",
          tip: "Compare toujours avec nos guides détaillés Permis d'Études et Visa Visiteur Canada.",
          estimatedDays: 7,
        },
      ],
      stepsEn: [
        {
          stepNumber: 1,
          title: "Inspect the official Canadian program record",
          description:
            notesClean || "Verify country eligibility and intake dates directly on canada.ca.",
          tip: "Cross-check with Nichot's Canada Study Permit and Visitor Visa checklists.",
          estimatedDays: 7,
        },
      ],
      faq: [
        {
          question: "D'où provient cette fiche canadienne ?",
          answer:
            "Elle est synchronisée automatiquement chaque semaine depuis l'API officielle Open Government Canada.",
        },
      ],
      faqEn: [
        {
          question: "Where is this Canadian opportunity sourced from?",
          answer:
            "It is automatically refreshed weekly from the official Open Government Canada API.",
        },
      ],
      officialUrl,
      sourceName: "Open Canada Official API",
      seoTitle: `Canada 2026 : ${titleEn.slice(0, 40)}`.slice(0, 62),
      seoTitleEn: `Canada 2026: ${titleEn.slice(0, 42)}`.slice(0, 62),
      seoDescription:
        `Données officielles Canada 2026 pour ${titleEn.slice(0, 65)} : accès direct, critères et suivi hebdomadaire sur Nichot.`.slice(
          0,
          158
        ),
      seoDescriptionEn:
        `Official 2026 Canada portal update for ${titleEn.slice(0, 65)}: requirements, direct link, and weekly sync on Nichot.`.slice(
          0,
          158
        ),
      isFeatured: false,
      isActive: true,
      syncedAt: nowIso,
      updatedAt: pkg.metadata_modified
        ? new Date(pkg.metadata_modified).toISOString()
        : nowIso,
    });
  }

  return results;
}

/**
 * Exécute la collecte hebdomadaire complète :
 * 1) Actualisation saisonnière des 16 opportunités structurées (Études, Bourses, Visiteur, Affaires)
 * 2) Récupération des flux officiels GOV.UK & Open Canada tolérante aux pannes
 */
export async function fetchWeeklyOpportunityUpdates(
  now = new Date()
): Promise<WeeklyOpportunitySyncResult> {
  const catalog = refreshSeasonalOpportunityCatalog(now);

  const collectors: Array<{ name: string; run: () => Promise<OpportunityRecord[]> }> = [
    { name: "GOV.UK", run: () => fetchGovUkOpportunities(now) },
    { name: "Open Canada", run: () => fetchOpenCanadaOpportunities(now) },
  ];

  const settled = await Promise.allSettled(collectors.map((c) => c.run()));
  const liveDiscovered: OpportunityRecord[] = [];
  const errors: string[] = [];

  for (let i = 0; i < settled.length; i += 1) {
    const collector = collectors[i];
    const outcome = settled[i];
    if (outcome.status === "rejected") {
      errors.push(`${collector.name}: ${String(outcome.reason)}`);
      continue;
    }
    liveDiscovered.push(...outcome.value);
  }

  const seenSlugs = new Set<string>();
  const combined: OpportunityRecord[] = [];
  const sourceBreakdown: Record<string, number> = {};
  const categoryBreakdown: Record<string, number> = {};

  for (const opp of [...catalog, ...liveDiscovered]) {
    if (seenSlugs.has(opp.slug)) continue;
    seenSlugs.add(opp.slug);
    combined.push(opp);
    sourceBreakdown[opp.sourceName] = (sourceBreakdown[opp.sourceName] ?? 0) + 1;
    categoryBreakdown[opp.category] = (categoryBreakdown[opp.category] ?? 0) + 1;
  }

  return {
    opportunities: combined,
    liveDiscoveredCount: liveDiscovered.length,
    refreshedCatalogCount: catalog.length,
    sourceBreakdown,
    categoryBreakdown,
    errors,
  };
}
