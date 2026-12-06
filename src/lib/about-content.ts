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

export const ABOUT_LAST_REVIEWED = "2026-12-06";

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
      "Nichot couvre le Canada, la Lituanie, la France, l'Allemagne, la Chine, la Russie, les États-Unis et le Cameroun. Chaque pays a une fiche avec les salaires moyens, les délais et les programmes officiels disponibles.",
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

interface AboutJsonLdInput {
  siteUrl: string;
  countriesCount: number;
  programsCount: number;
}

export function buildAboutJsonLd({ siteUrl, countriesCount, programsCount }: AboutJsonLdInput) {
  const orgId = `${siteUrl}/#organization`;
  const pageUrl = `${siteUrl}/a-propos`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: "Nichot",
        url: siteUrl,
        slogan: "Travail, visa et CV sur-mesure, sans intermédiaire",
        description:
          "Plateforme gratuite d'orientation professionnelle internationale : offres d'emploi locales et internationales, procédures officielles d'immigration guidées et générateur de CV par pays.",
        areaServed: ["CM", "CA", "LT", "FR", "DE", "CN", "RU", "US"],
        availableLanguage: "fr",
        knowsAbout: [
          "Immigration professionnelle",
          "Visa de travail",
          "Entrée Express Canada",
          "Passeport Talent France",
          "Carte Bleue européenne",
          "CV ATS",
          "Offres d'emploi internationales",
        ],
        makesOffer: [
          { "@type": "Offer", name: "Pass CV Pro", price: "8", priceCurrency: "EUR" },
          { "@type": "Offer", name: "Pass Horizon Tout-Accès (3 mois)", price: "39", priceCurrency: "EUR" },
          { "@type": "Offer", name: "Vérification Express Conseiller", price: "79", priceCurrency: "EUR" },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "Nichot",
        url: siteUrl,
        inLanguage: "fr",
        publisher: { "@id": orgId },
      },
      {
        "@type": "AboutPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: "À propos de Nichot : emploi à l'étranger, visa et CV sans intermédiaire",
        description: `Nichot analyse ${countriesCount} pays et ${programsCount} programmes officiels d'immigration, rassemble des offres d'emploi et génère des CV adaptés à chaque pays.`,
        inLanguage: "fr",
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
          { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "À propos", item: pageUrl },
        ],
      },
      {
        "@type": "HowTo",
        "@id": `${pageUrl}#howto`,
        name: "Comment utiliser Nichot pour préparer son projet de travail à l'étranger",
        step: ABOUT_STEPS.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.name,
          text: step.text,
        })),
      },
      {
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        mainEntity: ABOUT_FAQ.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      },
    ],
  };
}
