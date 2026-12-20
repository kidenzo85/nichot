import type { Metadata } from "next";
import type { Locale } from "./config";
import { buildLanguageAlternates, getSiteUrl } from "./routes";

export type PageSeoKey =
  | "home"
  | "countries"
  | "jobs"
  | "procedures"
  | "opportunities"
  | "simulator"
  | "visaFree"
  | "multinationals"
  | "cvStudio"
  | "blog"
  | "pricing"
  | "about";

export interface PageKeywordSpec {
  primary: string;
  highTrafficLowComp: string[];
  longTail: string[];
  metaTitle: string;
  metaDescription: string;
}

export const SEO_KEYWORDS_BY_LOCALE: Record<
  Locale,
  Record<PageSeoKey, PageKeywordSpec>
> = {
  fr: {
    home: {
      primary: "offres emploi international visa",
      highTrafficLowComp: [
        "travail à l'étranger sans agence",
        "immigration professionnelle 2026",
        "immigrer au canada 2026",
      ],
      longTail: [
        "comment trouver un emploi à l'étranger avec visa sponsorisé",
        "travailler à l'étranger démarches officielles sans intermédiaire",
        "générateur cv format canada sans photo gratuit",
      ],
      metaTitle: "Nichot | Offres Emploi International Visa, Procédures & CV ATS",
      metaDescription:
        "Trouvez des offres d'emploi à l'étranger avec visa sponsorisé, suivez les démarches officielles sans agence et créez votre CV ATS par pays.",
    },
    countries: {
      primary: "pays ouverts immigration 2026",
      highTrafficLowComp: [
        "meilleurs pays pour travailler en 2026",
        "immigration travail facile",
        "travailler en lituanie pour les étrangers",
      ],
      longTail: [
        "quels pays recrutent des travailleurs étrangers en 2026",
        "pays ouverts aux francophones pour travailler et immigrer",
        "comparatif délais et salaires canada australie lituanie allemagne",
      ],
      metaTitle: "Pays Ouverts à l'Immigration 2026 : Délais, Salaires & Visas",
      metaDescription:
        "Comparez 22 pays ouverts en 2026 : Canada, France, Allemagne, Royaume-Uni, Suisse, Belgique, Espagne, Pays-Bas, Irlande, Australie et Lituanie.",
    },
    jobs: {
      primary: "offre emploi etranger francophone",
      highTrafficLowComp: [
        "offre emploi international francophone",
        "emploi avec parrainage visa",
        "offre emploi canada lituanie france",
      ],
      longTail: [
        "offres emploi avec visa sponsorisé canada europe australie 2026",
        "postuler à une offre d'emploi internationale avec cv adapté ats",
        "offres emploi local cameroun gabon côte d'ivoire sénégal",
      ],
      metaTitle: "Offres d'Emploi Internationales Visa & Emplois Locaux 2026",
      metaDescription:
        "Consultez nos offres d'emploi internationales avec parrainage visa et postes locaux vérifiés, puis générez en 1 clic un CV ATS ciblé.",
    },
    procedures: {
      primary: "procédure visa travail 2026",
      highTrafficLowComp: [
        "suivre dossier immigration seul",
        "programmes immigration officiels",
        "entrée express canada 2026",
      ],
      longTail: [
        "étapes officielles permis de travail canada france lituanie 2026",
        "comment faire sa demande de visa de travail sans agence coûteuse",
        "checklist documents officiels passeport talent migris chancenkarte",
      ],
      metaTitle: "Procédures Visa Travail 2026 : Étapes Officielles Sans Agence",
      metaDescription:
        "Suivez pas à pas 20 programmes officiels (Entrée Express, MIGRIS, Chancenkarte, Suisse, Irlande, Pays-Bas, Espagne, Visa 482) avec frais vérifiés.",
    },
    opportunities: {
      primary: "bourses etudes visa visiteur affaires 2026",
      highTrafficLowComp: [
        "visa visiteur dubai prix 2026",
        "visa affaires chine foire canton",
        "bourse chine csc france eiffel daad",
      ],
      longTail: [
        "comment partir etudier au canada france allemagne sans agence en 2026",
        "visa visiteur dubai et visa affaires chine demarches officielles",
        "bourses etudes 100 pourcent financees mises a jour chaque semaine",
      ],
      metaTitle: "Études, Bourses, Visiteur & Affaires 2026 | Nichot",
      metaDescription:
        "Explorez nos programmes officiels d'études, bourses financées, visas visiteur Dubaï/Canada et visas d'affaires Chine mis à jour chaque semaine.",
    },
    simulator: {
      primary: "cout immigration canada",
      highTrafficLowComp: [
        "simulateur cout immigration",
        "frais immigration canada entrée express",
        "budget départ étranger fcfa",
      ],
      longTail: [
        "combien coûte un projet d'immigration en fcfa et en euros en 2026",
        "calculer frais visa officiel test langue billet avion preuve de fonds",
        "comparatif budget réel immigration solo ou famille vs agence privée",
      ],
      metaTitle: "Simulateur Coût Immigration 2026 en FCFA, EUR, CAD & USD",
      metaDescription:
        "Calculez gratuitement le coût réel de votre départ : frais gouvernementaux, tests de langue, billet d'avion et preuve de fonds par pays.",
    },
    visaFree: {
      primary: "pays sans visa passeport camerounais",
      highTrafficLowComp: [
        "pays sans visa passeport ivoirien",
        "pays sans visa passeport gabonais",
        "pays sans visa passeport sénégalais",
      ],
      longTail: [
        "où voyager sans visa avec passeport camerounais ou gabonais en 2026",
        "liste complète pays avec visa à l'arrivée et e-visa par passeport",
        "destinations sans visa préalable pour prospection professionnelle",
      ],
      metaTitle: "Pays Sans Visa & Visa à l'Arrivée 2026 par Passeport",
      metaDescription:
        "Vérifiez selon votre passeport (Cameroun, Gabon, Côte d'Ivoire, Sénégal, RDC, Bénin, France) les pays accessibles sans visa ou en e-visa.",
    },
    multinationals: {
      primary: "multinationales qui recrutent 2026",
      highTrafficLowComp: [
        "grands projets recrutement afrique",
        "implantations entreprises industrielles",
        "emplois portuaire logistique cloud",
      ],
      longTail: [
        "nouvelles usines et multinationales qui recrutent au gabon cameroun",
        "grands projets industriels qui recrutent au canada australie émirats",
        "profils techniques recherchés par les implantations multinationales 2026",
      ],
      metaTitle: "Multinationales Qui S'Installent & Grands Recrutements 2026",
      metaDescription:
        "Suivez les implantations d'usines, ports et datacenters qui recrutent en Afrique, au Canada, en Australie et aux Émirats avec profils ciblés.",
    },
    cvStudio: {
      primary: "cv format canadien gratuit",
      highTrafficLowComp: [
        "cv format canada gratuit",
        "cv europass gratuit",
        "cv format canada immigration",
      ],
      longTail: [
        "générateur cv format canada sans photo compatible logiciels ats",
        "adapter son cv mot pour mot à une offre d'emploi internationale",
        "modèle cv europass lituanie france allemagne australie export pdf",
      ],
      metaTitle: "Studio CV Format Canadien Gratuit & CV ATS Multi-Pays",
      metaDescription:
        "Créez un CV conforme aux normes de 22 pays (Canada sans photo, Europass, Suisse, Royaume-Uni, Irlande, Pays-Bas, Espagne) avec score ATS inclus.",
    },
    blog: {
      primary: "guides immigration emploi 2026",
      highTrafficLowComp: [
        "coûts réels visa travail 2026",
        "vérifier contrat travail étranger",
        "conseils carrière internationale",
      ],
      longTail: [
        "comment vérifier un vrai contrat de travail au canada et éviter arnaques",
        "comparatif complet entrée express passeport talent chancenkarte migris",
        "guides pratiques salaires seuils officiels et démarches sans agence",
      ],
      metaTitle: "Guides Immigration, Salaires & CV ATS 2026 | Blog Nichot",
      metaDescription:
        "Guides chiffrés en FCFA et EUR : Entrée Express Canada, Lituanie MIGRIS, France Passeport Talent, Allemagne Chancenkarte et vérification contrat.",
    },
    pricing: {
      primary: "guide procédure immigration pas à pas",
      highTrafficLowComp: [
        "checklist dossier visa travail",
        "modèles lettres immigration officiels",
        "pass cv pro ats",
      ],
      longTail: [
        "débloquer checklist complète visa travail et crédits cv ats mobile money",
        "tarifs transparents accompagnement autonome immigration sans frais agence",
      ],
      metaTitle: "Tarifs & Packs Procédures Visa et Crédits CV ATS | Nichot",
      metaDescription:
        "Offres d'emploi et guides restent gratuits. Débloquez nos checklists officielles pas à pas et crédits CV ATS en FCFA ou EUR sans frais cachés.",
    },
    about: {
      primary: "plateforme emploi immigration sans agence",
      highTrafficLowComp: [
        "préparer immigration seul en autonomie",
        "informations officielles visa travail",
        "éviter arnaques agences immigration",
      ],
      longTail: [
        "qui est nichot équipe développeurs consultants immigration et rh",
        "comment nichot vérifie les sources officielles et flux d'offres emploi",
      ],
      metaTitle: "À Propos de Nichot | Emploi & Procédures Visa Sans Agence",
      metaDescription:
        "Découvrez l'équipe Nichot : développeurs, consultants immigration et experts RH réunis pour vous guider vers l'emploi à l'étranger sans agence.",
    },
  },
  en: {
    home: {
      primary: "visa sponsorship jobs abroad 2026",
      highTrafficLowComp: [
        "work abroad immigration guides",
        "international jobs with visa sponsorship",
        "easiest countries to get a work visa",
      ],
      longTail: [
        "how to get a work visa and job abroad without an agency",
        "official work permit costs and step by step checklists 2026",
        "country specific ats resume builder canada uk europe",
      ],
      metaTitle: "Nichot | Visa Sponsorship Jobs Abroad, Work Visas & ATS Resume",
      metaDescription:
        "Find international jobs with visa sponsorship, follow verified 2026 government work permit checklists DIY, and build country-compliant ATS resumes.",
    },
    countries: {
      primary: "easiest countries to get a work visa",
      highTrafficLowComp: [
        "work visa countries open 2026",
        "skilled immigration pathways",
        "how to work in lithuania",
      ],
      longTail: [
        "best countries to immigrate for skilled workers in 2026",
        "countries offering fast work permits for international professionals",
        "compare salaries visa fees processing times canada uk australia germany",
      ],
      metaTitle: "Easiest Countries to Get a Work Visa in 2026 | Nichot",
      metaDescription:
        "Compare 22 hiring countries in 2026: Canada, UK, USA, Germany, Switzerland, Belgium, Netherlands, Ireland, Spain, Portugal, Australia and Dubai.",
    },
    jobs: {
      primary: "jobs with visa sponsorship in europe",
      highTrafficLowComp: [
        "jobs with visa sponsorship in canada",
        "jobs with visa sponsorship in uk",
        "jobs with visa sponsorship in australia",
      ],
      longTail: [
        "visa sponsorship jobs abroad 2026 for tech healthcare logistics",
        "international relocation jobs and tailored ats resume matching",
        "verified local and international job openings by target country",
      ],
      metaTitle: "Jobs With Visa Sponsorship Abroad 2026 | UK, Canada & Europe",
      metaDescription:
        "Browse live international jobs with visa sponsorship across Canada, UK, Europe, Australia and Dubai, then tailor an ATS resume in one click.",
    },
    procedures: {
      primary: "work visa checklist step by step",
      highTrafficLowComp: [
        "diy immigration procedure guide",
        "official work permit process 2026",
        "canada express entry requirements",
      ],
      longTail: [
        "how to apply for canada express entry or uk skilled worker alone",
        "official government portals fees and documents for 20 work visas",
        "migris lithuania chancenkarte germany talent passport france checklists",
      ],
      metaTitle: "Work Visa Checklists 2026 : Official DIY Immigration Guides",
      metaDescription:
        "Check eligibility in 60 seconds and follow 20 official work visa checklists (Express Entry, Skilled Worker, EU Blue Card, Swiss B, 482) DIY.",
    },
    opportunities: {
      primary: "study abroad scholarships visitor business visa 2026",
      highTrafficLowComp: [
        "dubai visitor visa 60 days cost",
        "china business m visa canton fair",
        "fully funded scholarships 2026",
      ],
      longTail: [
        "how to apply for study permits and fully funded scholarships without agency",
        "dubai visitor visa job search rules and china m visa sourcing guide",
        "weekly updated study scholarship visitor and business pathways 2026",
      ],
      metaTitle: "Study, Scholarships, Visitor & Business Visas 2026",
      metaDescription:
        "Explore verified 2026 study permits, fully funded scholarships, Dubai and Canada visitor visas, and China business M-visas updated weekly.",
    },
    simulator: {
      primary: "immigration cost calculator",
      highTrafficLowComp: [
        "canada immigration fees calculator",
        "how much does express entry canada cost",
        "work visa budget estimator",
      ],
      longTail: [
        "how much does it cost to immigrate to canada uk australia in 2026",
        "calculate official visa fees language tests flight and proof of funds",
        "transparent diy relocation budget breakdown vs immigration agency fees",
      ],
      metaTitle: "Immigration Cost Calculator 2026: Fees, Flights & Funds",
      metaDescription:
        "Estimate your exact 2026 immigration budget in USD, CAD, EUR or XAF: official government fees, language tests, flights and proof of funds.",
    },
    visaFree: {
      primary: "visa free countries passport list",
      highTrafficLowComp: [
        "visa free countries passport ranking",
        "visa on arrival destinations 2026",
        "evisa eligible countries by passport",
      ],
      longTail: [
        "which countries can i visit without a visa by passport in 2026",
        "visa free and visa on arrival entry rules for business travel",
        "check stay limits entry fees and work permit rules by passport",
      ],
      metaTitle: "Visa-Free Countries & Visa on Arrival List 2026 by Passport",
      metaDescription:
        "Explore visa-free destinations, visa-on-arrival rules and e-visas by passport with stay limits, official entry fees and work permit rules.",
    },
    multinationals: {
      primary: "multinational expansion hiring projects 2026",
      highTrafficLowComp: [
        "global industrial hiring alerts",
        "major foreign investment jobs",
        "large scale engineering recruitment",
      ],
      longTail: [
        "multinational companies building plants ports and datacenters in 2026",
        "high volume technical recruitment projects in canada australia dubai africa",
        "target engineering logistics and tech roles before public job waves",
      ],
      metaTitle: "Multinational Expansion & Major Hiring Alerts 2026 | Nichot",
      metaDescription:
        "Track new factories, ports, energy projects and datacenters hiring in 2026 across Canada, Australia, UAE and Central & West Africa.",
    },
    cvStudio: {
      primary: "canada resume format 2026",
      highTrafficLowComp: [
        "european cv format",
        "ats resume builder by country",
        "canada vs europass resume rules",
      ],
      longTail: [
        "canada resume format without photo vs europass cv format rules",
        "how to tailor an ats resume to a foreign job posting in 2026",
        "free multi country resume generator and cover letter builder pdf",
      ],
      metaTitle: "Canada Resume Format 2026 & Multi-Country ATS CV Builder",
      metaDescription:
        "Generate ATS-ready resumes compliant with 22 country standards (Canada no-photo, UK, USA, Ireland, Switzerland, Belgium, EU Europass) plus letter.",
    },
    blog: {
      primary: "international work visa guides 2026",
      highTrafficLowComp: [
        "official immigration fees 2026",
        "how to check if a job offer is legit",
        "work abroad salary thresholds",
      ],
      longTail: [
        "canada express entry proof of funds lithuania migris germany opportunity card",
        "how to verify a foreign job offer and avoid overseas visa scams",
        "data backed 2026 immigration cost breakdowns and ats resume guides",
      ],
      metaTitle: "2026 Work Visa Guides, Official Fees & ATS Resume Blog | Nichot",
      metaDescription:
        "Read verified 2026 work visa guides with exact government fees, salary thresholds, ATS resume rules and job offer scam verification steps.",
    },
    pricing: {
      primary: "diy immigration toolkit pricing",
      highTrafficLowComp: [
        "ats resume builder credits",
        "work visa checklist access pass",
        "self service immigration guide pricing",
      ],
      longTail: [
        "affordable diy work visa checklists and ats resume credits 2026",
        "compare transparent self service toolkit pricing against agency retainers",
      ],
      metaTitle: "Pricing & DIY Work Visa Checklists and ATS Resume Packs | Nichot",
      metaDescription:
        "Job listings and country guides remain free. Unlock full step-by-step work visa checklists, letter templates and ATS resume credits.",
    },
    about: {
      primary: "transparent diy immigration platform",
      highTrafficLowComp: [
        "verified government visa guides",
        "international career mobility platform",
        "avoid immigration agency scams",
      ],
      longTail: [
        "how nichot combines software engineers immigration consultants and hr experts",
        "how nichot verifies government visa fees and international job feeds",
      ],
      metaTitle: "About Nichot | Verified DIY Work Visa & Global Job Platform",
      metaDescription:
        "Meet the Nichot team of software engineers, immigration consultants and HR specialists helping candidates relocate without expensive agencies.",
    },
  },
};

export function buildPageMetadata(
  pageKey: PageSeoKey,
  locale: Locale,
  frPath: string,
  enPath: string
): Metadata {
  const spec = SEO_KEYWORDS_BY_LOCALE[locale][pageKey];
  const siteUrl = getSiteUrl();
  const alternates = buildLanguageAlternates(frPath, enPath, locale, siteUrl);

  return {
    title: spec.metaTitle,
    description: spec.metaDescription,
    keywords: [spec.primary, ...spec.highTrafficLowComp, ...spec.longTail],
    alternates,
    openGraph: {
      type: "website",
      locale: locale === "en" ? "en_US" : "fr_FR",
      alternateLocale: locale === "en" ? ["fr_FR"] : ["en_US"],
      siteName: "Nichot",
      url: alternates.canonical,
      title: spec.metaTitle,
      description: spec.metaDescription,
    },
  };
}
