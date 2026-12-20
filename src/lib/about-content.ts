/**
 * Contenu partagé de la page « À propos » :
 * une seule source pour l'affichage ET les données structurées (JSON-LD),
 * afin que le texte visible et le balisage ne divergent jamais.
 */

export interface AboutFaqItem {
  question: string;
  answer: string;
}

export interface AboutStep {
  name: string;
  text: string;
}

export const ABOUT_LAST_REVIEWED = "2026-12-13";

export const ABOUT_FAQ: AboutFaqItem[] = [
  {
    question: "Qu'est-ce que Nichot ?",
    answer:
      "Nichot est une plateforme gratuite d'orientation professionnelle internationale. Elle regroupe des offres d'emploi locales et internationales, des fiches pays avec les programmes officiels d'immigration, des procédures guidées étape par étape et un studio de CV adapté aux normes de chaque pays.",
  },
  {
    question: "Nichot est-il gratuit ?",
    answer:
      "La consultation des offres, des fiches pays, des guides et le test d'éligibilité sont 100 % gratuits. Des packs optionnels existent pour débloquer les checklists complètes (Pass Horizon, 39 € pour 3 mois), générer plus de CV (Pass CV Pro, dès 8 €) ou obtenir une relecture humaine (79 €).",
  },
  {
    question: "Dans quels pays Nichot peut-il m'aider ?",
    answer:
      "Nichot couvre 22 pays : Canada, France, Allemagne, Royaume-Uni, États-Unis, Suisse, Belgique, Luxembourg, Espagne, Pays-Bas, Irlande, Portugal, Lituanie, Australie, Nouvelle-Zélande, Émirats arabes unis, Chine, Russie, Cameroun, Gabon, Sénégal et Côte d'Ivoire, avec salaires, délais et programmes officiels.",
  },
  {
    question: "Nichot garantit-il un visa ou un emploi ?",
    answer:
      "Non. Aucune plateforme sérieuse ne peut garantir un visa : seules les autorités du pays décident. Nichot t'explique les démarches officielles, t'aide à préparer un dossier solide et te montre les offres qui recrutent. Nous ne vendons jamais de visa ni de contrat fictif.",
  },
  {
    question: "Comment Nichot vérifie-t-il ses informations ?",
    answer:
      "Les fiches et procédures s'appuient sur les portails gouvernementaux officiels. Un moteur de synchronisation met à jour automatiquement les offres et les statuts d'ouverture des programmes à intervalle régulier. L'heure de la dernière mise à jour est affichée en haut de chaque page.",
  },
  {
    question: "Comment fonctionne le générateur de CV ?",
    answer:
      "Tu choisis un pays (par exemple Canada sans photo, Europass pour la Lituanie, format français) ou une offre précise. Le studio adapte la mise en page et les mots-clés, calcule un score de compatibilité ATS et propose une lettre d'accompagnement ainsi qu'un export PDF propre.",
  },
  {
    question: "Puis-je utiliser Nichot depuis mon téléphone ?",
    answer:
      "Oui. Nichot est conçu d'abord pour le téléphone, avec de gros boutons et des phrases simples, puis s'adapte à la tablette et à l'ordinateur. Aucune installation n'est nécessaire.",
  },
  {
    question: "Comment éviter les arnaques aux offres d'emploi à l'étranger ?",
    answer:
      "Ne paie jamais pour obtenir un contrat de travail. Vérifie que l'employeur existe sur un registre officiel et que l'offre figure sur un portail gouvernemental. Nichot publie un guide dédié pour vérifier une offre avant d'envoyer tes documents.",
  },
];

export const ABOUT_STEPS: AboutStep[] = [
  {
    name: "Fais le test gratuit",
    text: "Réponds à quelques questions simples. En 60 secondes, tu vois les pays et programmes qui te correspondent.",
  },
  {
    name: "Prépare ton dossier",
    text: "Suis la liste d'étapes du programme choisi et crée ton CV au format exact du pays visé.",
  },
  {
    name: "Postule et suis tes démarches",
    text: "Candidate aux offres, coche tes étapes dans Mon espace et retrouve tout au même endroit.",
  },
];

import type { Locale } from "@/lib/i18n/config";
import type { PlatformPricingConfig } from "@/types/domain";

export const ABOUT_FAQ_EN: AboutFaqItem[] = [
  {
    question: "What is Nichot?",
    answer:
      "Nichot is an international career and work-visa guidance platform. It brings together local and sponsored international jobs, verified country immigration guides, step-by-step official visa checklists, and a country-compliant ATS resume builder.",
  },
  {
    question: "Is Nichot free to use?",
    answer:
      "Browsing jobs, country profiles, immigration guides, and taking the 60-second eligibility test are 100% free. Optional packs unlock full official checklists (Horizon Pass, €39 for 3 months), extra resumes (Resume Pro Pass, from €8), or human review (€79).",
  },
  {
    question: "Which countries does Nichot cover?",
    answer:
      "Nichot covers 22 corridors: Canada, France, Germany, UK, USA, Switzerland, Belgium, Luxembourg, Spain, Netherlands, Ireland, Portugal, Lithuania, Australia, New Zealand, UAE, China, Russia, Cameroon, Gabon, Senegal, and Ivory Coast with official programs and pay benchmarks.",
  },
  {
    question: "Does Nichot guarantee a visa or job offer?",
    answer:
      "No. No legitimate platform can guarantee a visa, as only national immigration authorities decide outcomes. Nichot helps you follow official steps accurately, verify legitimate employers, and prepare strong documents without middlemen or fake job offers.",
  },
  {
    question: "How does Nichot verify its information?",
    answer:
      "Country profiles and visa checklists cross-reference official government portals such as IRCC Canada, Make it in Germany, MIGRIS Lithuania, GOV.UK, and Service-Public. Automated sync checks keep jobs and program statuses current with timestamps shown on every page.",
  },
  {
    question: "How does the Resume Studio work?",
    answer:
      "You select a destination standard (for instance Canada US-Letter with no headshot, Lithuania/EU Europass, Germany Lebenslauf, or UK CV) or a target job. The studio adapts keywords, scores ATS compatibility, drafts a cover letter, and exports PDF.",
  },
  {
    question: "Can I use Nichot on my mobile phone?",
    answer:
      "Yes. Nichot is built mobile-first with large touch targets and clear language, scaling smoothly to tablets and desktop browsers without requiring any app installation.",
  },
  {
    question: "How can I avoid fake overseas job scams?",
    answer:
      "Never pay an employer or broker for a job contract. Verify company registration on official government portals and confirm that any visa sponsorship request matches official ministry channels before sharing identity documents.",
  },
];

export const ABOUT_STEPS_EN: AboutStep[] = [
  {
    name: "Run the free eligibility check",
    text: "Answer simple profile questions and see which destination countries and official visa pathways match your background in 60 seconds.",
  },
  {
    name: "Prepare a compliant file",
    text: "Follow the official step-by-step checklist for your chosen program and format your resume to exact local ATS standards.",
  },
  {
    name: "Apply and track milestones",
    text: "Apply directly to verified employers, track your procedure progress in My Account, and manage every document in one hub.",
  },
];

export function getAboutContent(
  locale: Locale = "fr",
  pricing?: PlatformPricingConfig | null
) {
  const baseFaq = locale === "en" ? ABOUT_FAQ_EN : ABOUT_FAQ;
  const steps = locale === "en" ? ABOUT_STEPS_EN : ABOUT_STEPS;
  if (!pricing) {
    return { faq: baseFaq, steps };
  }

  const cv = pricing.products.cv_pro;
  const horizon = pricing.products.horizon_pass;
  const expert = pricing.products.expert_review;
  const durationFr =
    horizon.durationMonths && horizon.durationMonths > 0
      ? ` pour ${horizon.durationMonths} mois`
      : "";
  const durationEn =
    horizon.durationMonths && horizon.durationMonths > 0
      ? ` for ${horizon.durationMonths} months`
      : "";

  const faq = baseFaq.map((item, idx) => {
    if (idx !== 1) return item;
    return {
      ...item,
      answer:
        locale === "en"
          ? `Browsing jobs, country profiles, immigration guides, and taking the 60-second eligibility test are 100% free. Optional packs unlock full official checklists (${horizon.labelEn}, €${horizon.eur}${durationEn}), extra resumes (${cv.labelEn}, from €${cv.eur}), or human review (€${expert.eur}).`
          : `La consultation des offres, des fiches pays, des guides et le test d'éligibilité sont 100 % gratuits. Des packs optionnels existent pour débloquer les checklists complètes (${horizon.labelFr}, ${horizon.eur} €${durationFr}), générer plus de CV (${cv.labelFr}, dès ${cv.eur} €) ou obtenir une relecture humaine (${expert.eur} €).`,
    };
  });
  return { faq, steps };
}

interface AboutJsonLdInput {
  siteUrl: string;
  countriesCount: number;
  programsCount: number;
  locale?: Locale;
  pricing?: PlatformPricingConfig | null;
}

export function buildAboutJsonLd({
  siteUrl,
  countriesCount,
  programsCount,
  locale = "fr",
  pricing,
}: AboutJsonLdInput) {
  const isEn = locale === "en";
  const orgId = `${siteUrl}/#organization`;
  const pageUrl = isEn ? `${siteUrl}/en/about` : `${siteUrl}/a-propos`;
  const homeUrl = isEn ? `${siteUrl}/en` : siteUrl;
  const { faq, steps } = getAboutContent(locale, pricing);
  const cv = pricing?.products.cv_pro;
  const horizon = pricing?.products.horizon_pass;
  const expert = pricing?.products.expert_review;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: "Nichot",
        url: siteUrl,
        slogan: isEn
          ? "Jobs, official work visas, and ATS resumes without middlemen"
          : "Travail, visa et CV sur-mesure, sans intermédiaire",
        description: isEn
          ? "International career and work-visa orientation platform: local and sponsored international jobs, verified government visa checklists, cost calculator, and country-standard ATS resume builder."
          : "Plateforme gratuite d'orientation professionnelle internationale : offres d'emploi locales et internationales, procédures officielles d'immigration guidées et générateur de CV par pays.",
        areaServed: [
          "CM",
          "CA",
          "LT",
          "FR",
          "DE",
          "CN",
          "RU",
          "US",
          "AU",
          "NZ",
          "GB",
          "PT",
          "AE",
          "MA",
          "SN",
          "CI",
        ],
        availableLanguage: ["fr", "en"],
        knowsAbout: isEn
          ? [
              "Work visa immigration",
              "Canada Express Entry",
              "Germany Opportunity Card (Chancenkarte)",
              "UK Skilled Worker Visa",
              "France Talent Passport",
              "EU Blue Card Lithuania",
              "ATS Resume formatting",
              "Sponsored international jobs",
            ]
          : [
              "Immigration professionnelle",
              "Visa de travail",
              "Entrée Express Canada",
              "Passeport Talent France",
              "Carte Bleue européenne",
              "CV ATS",
              "Offres d'emploi internationales",
            ],
        makesOffer: [
          {
            "@type": "Offer",
            name: isEn ? (cv?.labelEn ?? "Resume Pro Pass") : (cv?.labelFr ?? "Pass CV Pro"),
            price: String(cv?.eur ?? 8),
            priceCurrency: "EUR",
          },
          {
            "@type": "Offer",
            name: isEn
              ? `${horizon?.labelEn ?? "Horizon All-Access Pass"} (${horizon?.durationMonths ?? 3} months)`
              : `${horizon?.labelFr ?? "Pass Horizon Tout-Accès"} (${horizon?.durationMonths ?? 3} mois)`,
            price: String(horizon?.eur ?? 39),
            priceCurrency: "EUR",
          },
          {
            "@type": "Offer",
            name: isEn
              ? (expert?.labelEn ?? "Advisor Express File Review")
              : (expert?.labelFr ?? "Vérification Express Conseiller"),
            price: String(expert?.eur ?? 79),
            priceCurrency: "EUR",
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "Nichot",
        url: siteUrl,
        inLanguage: ["fr", "en"],
        publisher: { "@id": orgId },
      },
      {
        "@type": "AboutPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: isEn
          ? "About Nichot: international jobs, work visas, and ATS resumes"
          : "À propos de Nichot : emploi à l'étranger, visa et CV sans intermédiaire",
        description: isEn
          ? `Nichot tracks ${countriesCount} destination countries and ${programsCount} official work-visa pathways, curates multi-country jobs, and formats country-compliant ATS resumes.`
          : `Nichot analyse ${countriesCount} pays et ${programsCount} programmes officiels d'immigration, rassemble des offres d'emploi et génère des CV adaptés à chaque pays.`,
        inLanguage: locale,
        dateModified: ABOUT_LAST_REVIEWED,
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": orgId },
        mainEntity: { "@id": orgId },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: [".speakable", "#about-title"],
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: isEn ? "Home" : "Accueil",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: isEn ? "About" : "À propos",
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "HowTo",
        "@id": `${pageUrl}#howto`,
        name: isEn
          ? "How to use Nichot to plan your international move and work visa"
          : "Comment utiliser Nichot pour préparer son projet de travail à l'étranger",
        step: steps.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.name,
          text: step.text,
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntity: faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
    ],
  };
}
