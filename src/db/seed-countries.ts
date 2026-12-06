import type { CountryRecord, ImmigrationProgramRecord } from "@/types/domain";

const NOW_ISO = new Date().toISOString();

export const INITIAL_COUNTRIES: CountryRecord[] = [
  {
    id: "country-canada",
    slug: "canada",
    name: "Canada",
    flagEmoji: "🇨🇦",
    countryCode: "CA",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Destination numéro un des travailleurs qualifiés francophones grâce à Entrée Express, Mobilité Francophone et aux programmes provinciaux.",
    heroHighlight: "Tirages réguliers ciblant les profils francophones et métiers en tension",
    averageSalaryMonthly: "3 400 € à 6 200 € brut / mois",
    processingSpeedLabel: "3 à 8 mois selon le programme",
    officialPortalUrl: "https://www.canada.ca/fr/immigration-refugies-citoyennete.html",
    languageRequirements: "Français (TEF/TCF Canada) ou Anglais (IELTS/CELPIP)",
    cvStandardCode: "canada",
    cvStandardNotes:
      "Format Lettre US, sans photo ni âge, axé sur les résultats chiffrés et compatible ATS.",
    seoTitle: "Travailler et immigrer au Canada en 2026 : Programmes et Offres",
    seoDescription:
      "Découvrez les programmes d'immigration au Canada (Entrée Express, Contrat de travail EIMT, Arrima), les délais, coûts exacts et offres avec visa.",
    isFeatured: true,
    sortOrder: 1,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-lituanie",
    slug: "lituanie",
    name: "Lituanie",
    flagEmoji: "🇱🇹",
    countryCode: "LT",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Pôle européen en forte croissance dans la tech, la logistique et l'industrie avec des procédures de permis de travail parmi les plus rapides de l'UE.",
    heroHighlight: "Forte demande en transport, informatique, ingénierie et industrie",
    averageSalaryMonthly: "1 900 € à 4 200 € brut / mois",
    processingSpeedLabel: "1 à 3 mois (procédure accélérée MIGRIS)",
    officialPortalUrl: "https://www.migracija.lt/",
    languageRequirements: "Anglais professionnel (B1-B2) ; lituanien non exigé au départ dans la tech/logistique",
    cvStandardCode: "lituanie",
    cvStandardNotes:
      "Format Europass moderne A4 avec niveaux de langues CECRL et disponibilité clairement indiquée.",
    seoTitle: "Travailler en Lituanie en 2026 : Permis de travail, Visa et Emplois",
    seoDescription:
      "Guide complet pour décrocher un emploi et un permis de travail en Lituanie via MIGRIS et la Carte Bleue UE. Offres ouvertes aux étrangers.",
    isFeatured: true,
    sortOrder: 2,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-france",
    slug: "france",
    name: "France",
    flagEmoji: "🇫🇷",
    countryCode: "FR",
    region: "occident",
    openStatus: "selectif",
    summary:
      "Marché accessible via le Passeport Talent pour les profils qualifiés et via l'introduction de salarié dans les métiers en tension.",
    heroHighlight: "Exemption d'opposabilité de l'emploi pour les profils Passeport Talent",
    averageSalaryMonthly: "2 400 € à 5 000 € brut / mois",
    processingSpeedLabel: "2 à 4 mois après promesse d'embauche",
    officialPortalUrl: "https://france-visas.gouv.fr/",
    languageRequirements: "Français courant (B1-C1) selon le poste",
    cvStandardCode: "france",
    cvStandardNotes:
      "CV sobre d'une page (ou 2 pour profils seniors), photo facultative, diplômes Bac+3/Bac+5 valorisés.",
    seoTitle: "Immigrer et travailler en France : Passeport Talent et Visa Salarié",
    seoDescription:
      "Tout savoir sur les procédures de travail en France : seuils salariaux Passeport Talent, autorisation de travail et offres ouvertes.",
    isFeatured: true,
    sortOrder: 3,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-allemagne",
    slug: "allemagne",
    name: "Allemagne",
    flagEmoji: "🇩🇪",
    countryCode: "DE",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Première économie européenne ouverte grâce à la nouvelle Chancenkarte (Carte des Chances) permettant de venir chercher un emploi sur place.",
    heroHighlight: "Nouveau système à points Chancenkarte et seuils abaissés pour la Carte Bleue UE",
    averageSalaryMonthly: "3 200 € à 5 800 € brut / mois",
    processingSpeedLabel: "2 à 5 mois",
    officialPortalUrl: "https://www.make-it-in-germany.com/fr/",
    languageRequirements: "Allemand A1/B1 ou Anglais B2 (système à points flexible)",
    cvStandardCode: "allemagne",
    cvStandardNotes:
      "Lebenslauf structuré chronologiquement sans trou dans le parcours, mention des équivalences diplômes.",
    seoTitle: "Travailler en Allemagne : Chancenkarte, Carte Bleue UE et Emplois",
    seoDescription:
      "Explorez les opportunités d'emploi et les programmes d'immigration en Allemagne : Chancenkarte, Carte Bleue et offres avec parrainage visa.",
    isFeatured: true,
    sortOrder: 4,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-chine",
    slug: "chine",
    name: "Chine",
    flagEmoji: "🇨🇳",
    countryCode: "CN",
    region: "asie",
    openStatus: "selectif",
    summary:
      "Hub économique mondial offrant des postes très rémunérateurs dans l'enseignement, l'ingénierie, le commerce international et le numérique.",
    heroHighlight: "Visa Z structuré par catégories A, B et C avec packages logement fréquents",
    averageSalaryMonthly: "2 300 € à 5 500 € net / mois",
    processingSpeedLabel: "1,5 à 3 mois avec employeur sponsor",
    officialPortalUrl: "https://www.visaforchina.cn/",
    languageRequirements: "Anglais courant obligatoire ; chinois HSK apprécié mais non systématique",
    cvStandardCode: "chine",
    cvStandardNotes:
      "Photo professionnelle recommandée, dates exactes des 2 ans d'expérience post-diplôme indispensables pour le Visa Z.",
    seoTitle: "Travailler en Chine en 2026 : Visa Z, Catégories et Offres d'emploi",
    seoDescription:
      "Comment obtenir un Visa Z en Chine : critères par points (catégories A et B), documents légaux, salaires et offres internationales.",
    isFeatured: true,
    sortOrder: 5,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-russie",
    slug: "russie",
    name: "Russie",
    flagEmoji: "🇷🇺",
    countryCode: "RU",
    region: "nouveaux-horizons",
    openStatus: "sur-quota",
    summary:
      "Nouvel horizon professionnel ouvert aux ingénieurs, médecins, techniciens industriels, cadres commerciaux et spécialistes qualifiés.",
    heroHighlight: "Voie rapide Spécialiste Hautement Qualifié (HQS / ВКС) sans quota régional",
    averageSalaryMonthly: "1 600 € à 4 000 € / mois (plus selon spécialité HQS)",
    processingSpeedLabel: "1 à 3 mois pour le statut HQS",
    officialPortalUrl: "https://electronic-visa.kdmid.ru/",
    languageRequirements: "Anglais ou Français selon entreprise ; bases de russe utiles pour les visas standards",
    cvStandardCode: "russie",
    cvStandardNotes:
      "CV détaillé avec photo sobre, précision des diplômes techniques et disponibilité géographique.",
    seoTitle: "Travailler en Russie en 2026 : Visa HQS, Quotas et Nouveaux Horizons",
    seoDescription:
      "Guide pratique des opportunités de travail en Russie : permis Spécialiste Hautement Qualifié (HQS), métiers hors-quota et démarches officielles.",
    isFeatured: true,
    sortOrder: 6,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-usa",
    slug: "usa",
    name: "États-Unis",
    flagEmoji: "🇺🇸",
    countryCode: "US",
    region: "occident",
    openStatus: "selectif",
    summary:
      "Marché offrant les salaires les plus élevés au monde dans la tech, la santé et l'ingénierie via parrainage employeur (H-1B, L-1, EB-3).",
    heroHighlight: "Rémunérations élevées avec parcours vers la carte verte (EB-2 / EB-3)",
    averageSalaryMonthly: "4 800 € à 9 500 € brut / mois",
    processingSpeedLabel: "3 à 12 mois selon tirage ou voie directe",
    officialPortalUrl: "https://www.uscis.gov/",
    languageRequirements: "Anglais professionnel courant indispensable",
    cvStandardCode: "usa",
    cvStandardNotes:
      "Resume strictement d'une page, zéro photo, métriques d'impact quantifiées sur chaque poste.",
    seoTitle: "Travailler aux États-Unis : Visas H-1B, EB-3 et Offres sponsorisées",
    seoDescription:
      "Comprenez les visas de travail américains (H-1B, L-1, EB-3), les coûts et créez un Resume format USA optimisé ATS.",
    isFeatured: false,
    sortOrder: 7,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-cameroun",
    slug: "cameroun",
    name: "Cameroun",
    flagEmoji: "🇨🇲",
    countryCode: "CM",
    region: "afrique",
    openStatus: "ouvert",
    summary:
      "Pôle économique d'Afrique centrale proposant des offres locales qualifiées à Douala, Yaoundé et Kribi, tout en servant de tremplin vers l'international.",
    heroHighlight: "Opportunités locales en BTP, télécoms, banque, logistique portuaire et IT",
    averageSalaryMonthly: "250 000 à 1 500 000 FCFA / mois selon poste",
    processingSpeedLabel: "Recrutement direct sous 2 à 6 semaines",
    officialPortalUrl: "https://www.minfopra.gov.cm/",
    languageRequirements: "Français et/ou Anglais (bilinguisme fortement valorisé)",
    cvStandardCode: "cameroun",
    cvStandardNotes:
      "Format A4 complet valorisant les diplômes, attestations professionnelles, langues et références.",
    seoTitle: "Offres d'emploi au Cameroun et CV format Cameroun en 2026",
    seoDescription:
      "Trouvez des offres d'emploi qualifiées à Douala et Yaoundé ou préparez votre mobilité internationale depuis le Cameroun.",
    isFeatured: true,
    sortOrder: 8,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];

export const INITIAL_PROGRAMS: ImmigrationProgramRecord[] = [
  {
    id: "prog-ca-entree-express",
    countryId: "country-canada",
    countrySlug: "canada",
    slug: "canada-entree-express",
    name: "Entrée Express (Travailleurs Qualifiés)",
    category: "Entrée Express",
    status: "ouvert",
    shortSummary:
      "Système fédéral à points menant directement à la résidence permanente canadienne en 6 mois après invitation.",
    eligibilityCriteria: [
      "Au moins 1 an d'expérience continue à temps plein dans un métier qualifié (FEER 0, 1, 2 ou 3).",
      "Test de langue officiel valide (TEF Canada ou TCF Canada avec NCLC 7 minimum recommandé).",
      "Évaluation des diplômes étrangers (EDE via WES, ICES ou IQAS).",
      "Preuve de fonds suffisante (environ 14 690 $ CA pour une personne seule, sauf offre d'emploi valide).",
    ],
    requiredDocuments: [
      "Passeport valide au moins 6 mois",
      "Résultats officiels TEF/TCF Canada et/ou IELTS",
      "Rapport EDE (WES)",
      "Lettres de référence d'emploi détaillées (tâches, heures, salaire)",
      "Certificat de police et visite médicale",
    ],
    estimatedCostLabel: "1 525 $ CA (frais fédéraux) + tests/EDE (~1 100 € total)",
    estimatedCostEur: 1750,
    processingTimeLabel: "5 à 7 mois après dépôt complet",
    officialUrl: "https://www.canada.ca/fr/immigration-refugies-citoyennete/services/immigrer-canada/entree-express.html",
    isPaidGuide: true,
    guidePriceEur: 25,
    guidePriceXaf: 14900,
    steps: [
      {
        stepNumber: 1,
        title: "Passer les tests de langue officiels (TEF / TCF Canada)",
        description:
          "Inscrivez-vous dans un centre agréé pour obtenir au minimum NCLC 7 dans les 4 compétences. Les francophones obtiennent jusqu'à 50 points bonus.",
        tip: "Le passage du français + anglais B1 fait grimper le score CRS de plus de 60 points.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Faire évaluer vos diplômes (EDE via WES)",
        description:
          "Envoyez vos relevés et diplômes à WES pour obtenir l'équivalence canadienne indispensable avant la création du profil.",
        tip: "Demandez l'envoi sous pli scellé ou électronique directement depuis votre université pour gagner 3 semaines.",
        estimatedDays: 35,
        templateTitle: "Modèle de demande d'attestation d'authenticité académique",
        templateContent:
          "Objet : Demande de transmission officielle de relevés de notes pour Évaluation des Diplômes (WES)\n\nMonsieur le Doyen / Directeur académique,\n\nDans le cadre de ma démarche d'immigration officielle vers le Canada, je sollicite la certification et l'envoi officiel de mon diplôme et de mes relevés de notes portant le numéro de référence WES #[NUMERO].\n\nJe reste disponible pour couvrir les frais administratifs applicables.",
      },
      {
        stepNumber: 3,
        title: "Créer le profil Entrée Express dans le bassin IRCC",
        description:
          "Saisissez votre score CRS exact sans aucune erreur de code FEER (CNP) afin d'être éligible aux rondes d'invitations francophones.",
        tip: "Vérifiez que les tâches décrites sur vos attestations d'emploi correspondent à au moins 70 % de l'intitulé FEER choisi.",
        estimatedDays: 3,
      },
      {
        stepNumber: 4,
        title: "Rassembler les attestations d'emploi et preuves de fonds",
        description:
          "Une fois l'Invitation à présenter une demande (IPD) reçue, vous disposez de 60 jours pour téléverser chaque justificatif.",
        tip: "Chaque attestation doit mentionner le papier à en-tête, les tâches précises, le salaire annuel et le nombre d'heures hebdomadaires.",
        estimatedDays: 25,
        templateTitle: "Modèle d'attestation de travail conforme IRCC",
        templateContent:
          "ATTESTATION D'EMPLOI OFFICIELLE\n\nJe soussigné(e) [Nom du Directeur RH], certifie que [Votre Nom] a exercé les fonctions de [Titre du poste] du [Date début] au [Date fin] à temps plein (40 heures/semaine) pour une rémunération annuelle brute de [Montant].\n\nPrincipales responsabilités exercées :\n- [Tâche 1 alignée sur le code FEER]\n- [Tâche 2]\n- [Tâche 3]",
      },
      {
        stepNumber: 5,
        title: "Visite médicale, biométrie et validation du visa RP",
        description:
          "Effectuez l'examen médical chez un médecin désigné par IRCC, déposez vos empreintes biométriques et recevez votre confirmation de résidence permanente.",
        tip: "Gardez les reçus de paiement des frais et de biométrie dans le même dossier PDF.",
        estimatedDays: 60,
      },
    ],
    faq: [
      {
        question: "Faut-il obligatoirement une offre d'emploi pour Entrée Express ?",
        answer:
          "Non. Avec un bon score de français (NCLC 7+), un diplôme Bac+3 ou Master et 3 ans d'expérience, vous pouvez être tiré directement dans les rondes ciblées francophones sans offre d'emploi préalable.",
      },
      {
        question: "Combien d'argent faut-il montrer en preuve de fonds en 2026 ?",
        answer:
          "Pour une personne seule sans offre d'emploi au Canada, il faut justifier d'environ 14 690 $ CA (environ 6,5 millions FCFA ou 9 900 €) disponibles et liquides sur un compte bancaire.",
      },
    ],
    seoTitle: "Entrée Express Canada 2026 : Conditions, Score CRS, Coût et Étapes",
    seoDescription:
      "Guide complet Entrée Express Canada : calcul d'éligibilité, preuve de fonds en FCFA/EUR, modèles de lettres IRCC et checklist interactive.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-ca-contrat-travail",
    countryId: "country-canada",
    countrySlug: "canada",
    slug: "canada-contrat-travail-eimt",
    name: "Contrat de Travail & Permis Fermé (EIMT / Mobilité Francophone)",
    category: "Contrat de travail",
    status: "ouvert",
    shortSummary:
      "Obtenez un permis de travail grâce à une offre d'emploi d'un employeur canadien (avec EIMT ou dispense Mobilité Francophone hors Québec).",
    eligibilityCriteria: [
      "Offre d'emploi écrite d'un employeur canadien actif.",
      "Pour Mobilité Francophone (hors Québec) : niveau NCLC 5 en français (parlé et écouté) qui dispense l'employeur de l'EIMT.",
      "Compétences et diplômes correspondant au poste proposé.",
    ],
    requiredDocuments: [
      "Contrat de travail signé et numéro d'offre d'emploi",
      "EIMT approuvée ou attestation Mobilité Francophone",
      "CV au format canadien sans photo",
      "Preuves d'expérience passée (bulletins de paie / attestations)",
    ],
    estimatedCostLabel: "155 $ CA permis + 85 $ CA biométrie (~165 €)",
    estimatedCostEur: 165,
    processingTimeLabel: "6 à 14 semaines",
    officialUrl: "https://www.canada.ca/fr/immigration-refugies-citoyennete/services/travailler-canada/permis.html",
    isPaidGuide: true,
    guidePriceEur: 20,
    guidePriceXaf: 12900,
    steps: [
      {
        stepNumber: 1,
        title: "Adapter votre CV au standard ATS canadien",
        description:
          "Supprimez photo, âge et état civil, et alignez vos mots-clés sur les offres canadiennes qui recrutent à l'international.",
        tip: "Utilisez notre Studio CV en mode Canada pour générer un dossier prêt pour les recruteurs de Montréal, Ottawa ou Moncton.",
        estimatedDays: 3,
      },
      {
        stepNumber: 2,
        title: "Cibler les employeurs éligibles à Mobilité Francophone",
        description:
          "Postulez hors Québec (Nouveau-Brunswick, Ontario, Alberta, Colombie-Britannique) où l'employeur est dispensé d'EIMT si vous parlez français.",
        tip: "Mentionnez dès l'accroche de votre lettre que vous êtes éligible à la dispense EIMT Mobilité Francophone (code C16).",
        estimatedDays: 30,
        templateTitle: "Message de prise de contact pour recruteur canadien",
        templateContent:
          "Bonjour [Nom du recruteur],\n\nVotre offre pour le poste de [Poste] a retenu toute mon attention. Francophone qualifié avec [X] ans d'expérience, je suis éligible au programme Mobilité Francophone (code C16), qui vous dispense d'une procédure EIMT coûteuse et réduit les délais d'embauche.\n\nVous trouverez ci-joint mon CV au format canadien.",
      },
      {
        stepNumber: 3,
        title: "Récupérer le numéro d'offre dans le Portail des Employeurs",
        description:
          "L'employeur verse 230 $ CA de frais de conformité et vous transmet le numéro d'offre commençant par A.",
        tip: "Vérifiez l'existence légale de l'entreprise sur le registre fédéral avant tout paiement de frais de dossier.",
        estimatedDays: 10,
      },
      {
        stepNumber: 4,
        title: "Déposer la demande de permis de travail et la biométrie",
        description:
          "Soumettez votre dossier sur le compte IRCC puis passez au CRDV (VFS Global) pour la prise d'empreintes.",
        tip: "Joignez une lettre explicative claire résumant votre parcours et votre volonté de retour ou transition légale.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Puis-je partir au Canada sans payer 5 millions FCFA d'agence ?",
        answer:
          "Oui. Les frais officiels d'un permis de travail canadien sont de 240 $ CA au total (environ 110 000 FCFA). Un vrai employeur ne demande jamais d'argent pour fournir un contrat de travail.",
      },
    ],
    seoTitle: "Contrat de Travail Canada & Mobilité Francophone 2026",
    seoDescription:
      "Comment trouver un contrat de travail au Canada sans EIMT grâce à Mobilité Francophone : étapes, coûts réels et lettre type recruteur.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-ca-arrima-quebec",
    countryId: "country-canada",
    countrySlug: "canada",
    slug: "canada-arrima-quebec",
    name: "Programme Régulier des Travailleurs Qualifiés (Arrima Québec)",
    category: "Programme Provincial",
    status: "selectif",
    shortSummary:
      "Voie officielle du Québec pour sélectionner les candidats francophones qualifiés via le portail Arrima (CSQ puis Résidence Permanente).",
    eligibilityCriteria: [
      "Maîtrise du français oral niveau 7 minimum selon l'échelle québécoise.",
      "Diplôme et expérience professionnelle dans un secteur recherché au Québec.",
      "Déclaration d'intérêt active sur la plateforme Arrima (MIFI).",
    ],
    requiredDocuments: [
      "Attestation TEF/TCF Québec ou DALF",
      "Diplômes et relevés certifiés",
      "Attestations de travail et preuves de cotisations sociales",
      "Contrat de capacité d'autonomie financière signé",
    ],
    estimatedCostLabel: "895 $ CA (frais CSQ MIFI) + frais fédéraux ensuite",
    estimatedCostEur: 610,
    processingTimeLabel: "6 mois pour le CSQ puis traitement fédéral",
    officialUrl: "https://www.quebec.ca/immigration/travailler-quebec/travailleurs-qualifies/programme-regulier-travailleurs-qualifies",
    isPaidGuide: true,
    guidePriceEur: 22,
    guidePriceXaf: 13900,
    steps: [
      {
        stepNumber: 1,
        title: "Passer le TEF Québec ou TCF Québec",
        description:
          "Obtenez un niveau avancé à l'oral et à l'écrit pour maximiser votre pointage sur Arrima.",
        tip: "Les épreuves orales pèsent le plus lourd dans le barème québécois.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Déposer votre Déclaration d'Intérêt sur Arrima",
        description:
          "Le dépôt de profil sur Arrima est gratuit et valable 12 mois.",
        tip: "Mettez à jour votre profil dès qu'une offre d'emploi validée au Québec ou une nouvelle année d'expérience s'ajoute.",
        estimatedDays: 2,
      },
      {
        stepNumber: 3,
        title: "Soumettre la demande de CSQ après invitation",
        description:
          "Réglez les frais MIFI et transmettez les documents via Mon projet Québec.",
        tip: "Complétez le test des valeurs démocratiques québécoises dans les 60 jours suivant la demande.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Le dépôt sur Arrima est-il payant ?",
        answer:
          "Non, créer et soumettre sa Déclaration d'intérêt sur le portail Arrima est 100 % gratuit. Les frais officiels ne sont demandés qu'après réception d'une invitation à déposer le CSQ.",
      },
    ],
    seoTitle: "Arrima Québec 2026 : Déclaration d'intérêt, CSQ et Étapes",
    seoDescription:
      "Procédure complète pour immigrer au Québec via Arrima : tests de langue, points, délais du CSQ et liens officiels.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-lt-permis-travail",
    countryId: "country-lituanie",
    countrySlug: "lituanie",
    slug: "lituanie-permis-travail-migris",
    name: "Permis de Travail National & Carte Bleue UE (MIGRIS Lituanie)",
    category: "Contrat de travail",
    status: "ouvert",
    shortSummary:
      "Procédure dématérialisée rapide via le portail MIGRIS pour les profils IT, ingénierie, industrie, construction et transport international.",
    eligibilityCriteria: [
      "Contrat de travail ou engagement d'embauche d'une société enregistrée en Lituanie.",
      "Diplôme universitaire ou 1 à 3 ans d'expérience dans le métier concerné.",
      "Pour la Carte Bleue UE : salaire minimum supérieur au seuil annuel lituanien (1,2x ou 1,5x salaire moyen).",
    ],
    requiredDocuments: [
      "Numéro de lettre de médiation (Tarpininkavimo raštas) généré par l'employeur sur MIGRIS",
      "Passeport valide",
      "Casier judiciaire apostillé / légalisé",
      "Diplôme et attestation d'expérience professionnelle",
    ],
    estimatedCostLabel: "160 € (procédure standard) à 320 € (procédure urgente 15 jours)",
    estimatedCostEur: 160,
    processingTimeLabel: "15 à 45 jours via MIGRIS",
    officialUrl: "https://www.migracija.lt/",
    isPaidGuide: true,
    guidePriceEur: 22,
    guidePriceXaf: 13900,
    steps: [
      {
        stepNumber: 1,
        title: "Préparer votre CV Europass Lituanie et postuler",
        description:
          "Ciblez les entreprises de Vilnius, Kaunas et Klaipėda dans l'IT, la logistique et l'industrie.",
        tip: "Mettez votre niveau d'anglais (B1/B2) en évidence en haut du CV.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Obtenir le code de médiation employeur sur MIGRIS",
        description:
          "L'employeur lituanien soumet la lettre de médiation électronique sur migracija.lt et vous remet son numéro.",
        tip: "Vérifiez votre numéro de médiation directement sur le portail public MIGRIS.",
        estimatedDays: 7,
      },
      {
        stepNumber: 3,
        title: "Soumettre le dossier et réserver le créneau biométrique (VFS / Ambassade)",
        description:
          "Remplissez votre demande de Permis de Séjour Temporaire (TRP) en ligne et déposez les originaux légalisés.",
        tip: "Choisissez l'option urgente si votre contrat démarre sous moins de 6 semaines.",
        estimatedDays: 30,
      },
    ],
    faq: [
      {
        question: "Faut-il parler lituanien pour obtenir un permis de travail en Lituanie ?",
        answer:
          "Non, pour la majorité des postes en technologie, logistique internationale et production industrielle, l'anglais professionnel suffit pour obtenir le permis de travail initial.",
      },
    ],
    seoTitle: "Permis de Travail Lituanie MIGRIS 2026 : Délais, Coûts et Guide",
    seoDescription:
      "Étapes exactes pour obtenir un permis de travail ou une Carte Bleue UE en Lituanie via MIGRIS sans erreur de dossier.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-fr-passeport-talent",
    countryId: "country-france",
    countrySlug: "france",
    slug: "france-passeport-talent",
    name: "Passeport Talent (Salarié Qualifié / Carte Bleue Européenne)",
    category: "Carte Bleue / Talent",
    status: "selectif",
    shortSummary:
      "Titre de séjour pluriannuel jusqu'à 4 ans sans besoin d'autorisation de travail préalable pour les diplômés qualifiés.",
    eligibilityCriteria: [
      "Contrat de travail français de plus de 3 mois (ou 12 mois pour la Carte Bleue UE).",
      "Diplôme de niveau Master (ou équivalent Bac+3 + 5 ans d'expérience pour Carte Bleue UE).",
      "Rémunération annuelle brute au moins égale au seuil légal en vigueur.",
    ],
    requiredDocuments: [
      "Contrat de travail ou promesse d'embauche détaillée",
      "Diplôme Master ou preuves de 5 ans d'expérience qualifiée",
      "Passeport et justificatif de domicile ou réservation",
      "Formulaire France-Visas validé",
    ],
    estimatedCostLabel: "99 € visa + 225 € timbre fiscal OFII à la remise du titre",
    estimatedCostEur: 324,
    processingTimeLabel: "3 à 8 semaines",
    officialUrl: "https://france-visas.gouv.fr/",
    isPaidGuide: true,
    guidePriceEur: 25,
    guidePriceXaf: 14900,
    steps: [
      {
        stepNumber: 1,
        title: "Vérifier l'éligibilité salariale et diplôme",
        description:
          "Confirmez que votre promesse d'embauche dépasse le seuil du Passeport Talent concerné et que le contrat dure plus de 3 mois.",
        tip: "L'employeur n'a aucune démarche d'autorisation de travail DREETS à faire pour le Passeport Talent : précisez-le en entretien !",
        estimatedDays: 3,
      },
      {
        stepNumber: 2,
        title: "Remplir la demande sur France-Visas",
        description:
          "Sélectionnez le motif 'Passeport Talent' et imprimez le récépissé avec la liste exacte des pièces.",
        tip: "Joignez une notice explicative montrant que le poste remplit les seuils légaux.",
        estimatedDays: 5,
      },
      {
        stepNumber: 3,
        title: "Dépôt TLScontact / VFS / Consulat et validation ANEF en France",
        description:
          "Après l'obtention du visa long séjour (VLS-TS ou visa D), sollicitez votre carte pluriannuelle de 4 ans sur le portail ANEF.",
        tip: "Votre conjoint(e) obtient automatiquement un Passeport Talent Famille donnant le droit de travailler en France.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Quelle est la différence entre Passeport Talent et Visa Salarié classique ?",
        answer:
          "Le Passeport Talent dispense l'employeur de demander une autorisation de travail préalable et donne un titre valable jusqu'à 4 ans avec droit au travail pour le conjoint.",
      },
    ],
    seoTitle: "Passeport Talent France 2026 : Seuils, Procédure France-Visas et Étapes",
    seoDescription:
      "Guide complet Passeport Talent France et Carte Bleue UE : seuils de salaire, pièces justificatives et checklist ANEF.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-de-chancenkarte",
    countryId: "country-allemagne",
    countrySlug: "allemagne",
    slug: "allemagne-chancenkarte",
    name: "Chancenkarte (Carte des Chances Allemagne)",
    category: "Carte Bleue / Talent",
    status: "ouvert",
    shortSummary:
      "Visa de recherche d'emploi d'un an permettant d'entrer en Allemagne sans contrat préalable et de travailler jusqu'à 20 h/semaine dès l'arrivée.",
    eligibilityCriteria: [
      "Diplôme universitaire (minimum 2 ans) reconnu ou reconnu dans le pays d'origine (vérification ZAB).",
      "Langue : Allemand A1 OU Anglais B2 minimum.",
      "Système à 6 points (ou reconnaissance complète du diplôme) + preuve de ressources pour 12 mois.",
    ],
    requiredDocuments: [
      "Diplôme + attestation ZAB / Anabin",
      "Certificat d'anglais B2 ou d'allemand A1/B1",
      "Compte bloqué (Sperrkonto) ou prise en charge financière",
      "CV Lebenslauf format Allemagne",
    ],
    estimatedCostLabel: "75 € frais de visa (+ compte bloqué ~12 324 € ou garant)",
    estimatedCostEur: 75,
    processingTimeLabel: "4 à 10 semaines",
    officialUrl: "https://digital.diplo.de/",
    isPaidGuide: true,
    guidePriceEur: 25,
    guidePriceXaf: 14900,
    steps: [
      {
        stepNumber: 1,
        title: "Vérifier votre diplôme sur la base Anabin",
        description:
          "Contrôlez si votre université et votre diplôme sont classés H+ sur Anabin ou demandez une attestation ZAB en ligne.",
        tip: "Un diplôme reconnu directement vous dispense du calcul des 6 points.",
        estimatedDays: 21,
      },
      {
        stepNumber: 2,
        title: "Ouvrir le compte bloqué (Sperrkonto) et déposer sur le portail consulaire",
        description:
          "Préparez votre preuve de fonds ou un engagement financier officiel (Verpflichtungserklärung) et déposez le dossier.",
        tip: "Une promesse d'embauche à temps partiel en Allemagne peut réduire le montant bloqué exigé.",
        estimatedDays: 20,
      },
    ],
    faq: [
      {
        question: "Peut-on convertir la Chancenkarte en titre de travail dès qu'on trouve un emploi ?",
        answer:
          "Oui. Dès que vous signez un contrat qualifié en Allemagne, vous convertissez la Chancenkarte en permis de travail ou Carte Bleue UE directement auprès de l'Ausländerbehörde.",
      },
    ],
    seoTitle: "Chancenkarte Allemagne 2026 : Calcul de points, Anabin et Visa",
    seoDescription:
      "Comment obtenir la Carte des Chances (Chancenkarte) pour travailler en Allemagne : critères, Anabin, compte bloqué et étapes.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-cn-visa-z",
    countryId: "country-chine",
    countrySlug: "chine",
    slug: "chine-visa-z-permis-travail",
    name: "Visa Z & Permis de Travail Étranger en Chine (Catégories A/B)",
    category: "Visa Spécialiste",
    status: "selectif",
    shortSummary:
      "Voie légale obligatoire pour exercer en Chine dans l'ingénierie, l'enseignement international, le commerce ou la tech.",
    eligibilityCriteria: [
      "Casier judiciaire vierge légalisé/apostillé.",
      "Licence / Bac+3 minimum et au moins 2 ans d'expérience post-diplôme (ou 60+ points catégorie B).",
      "Lettre de notification de permis de travail (Work Permit Notice) fournie par l'employeur chinois.",
    ],
    requiredDocuments: [
      "Work Permit Notification Letter (émis par le bureau SAFEA)",
      "Diplôme apostillé / légalisé",
      "Casier judiciaire apostillé de moins de 6 mois",
      "Certificat médical standard",
    ],
    estimatedCostLabel: "120 € à 220 € (visa + légalisations)",
    estimatedCostEur: 180,
    processingTimeLabel: "4 à 8 semaines",
    officialUrl: "https://www.visaforchina.cn/",
    isPaidGuide: true,
    guidePriceEur: 25,
    guidePriceXaf: 14900,
    steps: [
      {
        stepNumber: 1,
        title: "Légaliser / Apostiller le diplôme et le casier judiciaire",
        description:
          "La Chine a rejoint la Convention Apostille : faites apostiller vos originaux avant la soumission employeur.",
        tip: "Vérifiez les attestations de vos 2 ans d'expérience : les dates doivent être postérieures à la date d'obtention de votre diplôme.",
        estimatedDays: 20,
      },
      {
        stepNumber: 2,
        title: "Obtenir la Work Permit Notification Letter via l'employeur",
        description:
          "Votre employeur dépose vos pièces scannées sur le portail gouvernemental chinois et reçoit l'autorisation en 10 à 15 jours ouvrés.",
        tip: "Ne voyagez jamais en Chine avec un visa touristique ou d'affaires pour travailler : seul le Visa Z converti en permis de résidence sous 30 jours est légal.",
        estimatedDays: 15,
      },
    ],
    faq: [
      {
        question: "Comment calculer ses points pour la catégorie B du Visa Z en Chine ?",
        answer:
          "Vous obtenez des points selon le salaire proposé, le niveau de diplôme, les années d'expérience, l'âge, le niveau de chinois HSK et la localisation de l'emploi. 60 points suffisent pour la catégorie B.",
      },
    ],
    seoTitle: "Visa Z Chine 2026 : Conditions Catégorie B, Apostille et Emplois",
    seoDescription:
      "Procédure officielle du Visa Z pour travailler en Chine : calcul des points, Work Permit Notice, apostille et offres avec logement.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-ru-hqs",
    countryId: "country-russie",
    countrySlug: "russie",
    slug: "russie-specialiste-hqs-vks",
    name: "Permis Spécialiste Hautement Qualifié (HQS / ВКС Russie)",
    category: "Visa Spécialiste",
    status: "sur-quota",
    shortSummary:
      "Statut privilégié exempté de quotas régionaux donnant droit à un permis de travail et titre de séjour jusqu'à 3 ans pour les profils qualifiés.",
    eligibilityCriteria: [
      "Contrat de travail signé avec une entreprise russe éligible (rémunération minimale légale HQS).",
      "Expertise avérée en ingénierie, IT, médecine, finance, logistique ou industrie.",
      "Absence d'interdiction d'entrée et conformité sanitaire.",
    ],
    requiredDocuments: [
      "Contrat de travail HQS signé",
      "Invitation officielle délivrée par le MVD",
      "Passeport valide au moins 3 ans pour la durée complète du titre",
      "Traductions notariées en russe des diplômes",
    ],
    estimatedCostLabel: "150 € à 280 € (visa + traductions notariées)",
    estimatedCostEur: 220,
    processingTimeLabel: "14 à 30 jours ouvrés après dépôt employeur",
    officialUrl: "https://electronic-visa.kdmid.ru/",
    isPaidGuide: true,
    guidePriceEur: 25,
    guidePriceXaf: 14900,
    steps: [
      {
        stepNumber: 1,
        title: "Signer le contrat HQS et déclencher l'invitation MVD par l'employeur",
        description:
          "L'employeur dépose la demande auprès du ministère de l'Intérieur (MVD) avec dispense de quota.",
        tip: "Vérifiez que le contrat mentionne bien les conditions de couverture médicale volontaire obligatoire dès le premier jour.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Retirer le visa de travail HQS au consulat puis enregistrer la biométrie",
        description:
          "Une fois entré en Russie, complétez la visite médicale, l'enregistrement migratoire sous 7 jours ouvrés et la carte de travail.",
        tip: "Le statut HQS permet également l'entrée de la famille proche et un taux fiscal favorable.",
        estimatedDays: 15,
      },
    ],
    faq: [
      {
        question: "Quelle est la différence entre le visa travail standard sous quota et le statut HQS en Russie ?",
        answer:
          "Le visa standard dépend de quotas annuels et d'un examen de langue/histoire russe. Le statut Spécialiste Hautement Qualifié (HQS) est hors quota, beaucoup plus rapide et valable jusqu'à 3 ans.",
      },
    ],
    seoTitle: "Travailler en Russie 2026 : Visa HQS (ВКС) et Permis sans Quota",
    seoDescription:
      "Guide complet sur les procédures de travail en Russie : statut Spécialiste Hautement Qualifié (HQS), invitation MVD et secteurs qui recrutent.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];
