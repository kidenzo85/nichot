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
  {
    id: "country-australie",
    slug: "australie",
    name: "Australie",
    flagEmoji: "🇦🇺",
    countryCode: "AU",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Forte pénurie de main-d'œuvre qualifiée et technique (BTP, santé, mines, électricité, IT) avec parrainage Skills in Demand (482) et résidence permanente.",
    heroHighlight: "Salaires élevés et listes prioritaires pour métiers techniques et santé",
    averageSalaryMonthly: "4 200 € à 7 800 € brut / mois",
    processingSpeedLabel: "2 à 6 mois selon visa",
    officialPortalUrl: "https://immi.homeaffairs.gov.au/",
    languageRequirements: "Anglais professionnel (IELTS 5.0 à 6.5 ou PTE Academic)",
    cvStandardCode: "australie",
    cvStandardNotes:
      "Format A4 clair sans photo ni âge, axé sur réalisations chiffrées et licences/certifications.",
    seoTitle: "Travailler et immigrer en Australie 2026 : Visa 482, 189 et Emplois",
    seoDescription:
      "Découvrez les visas de travail australiens (Skills in Demand 482, Skilled 189), salaires constatés, coûts et offres avec parrainage.",
    isFeatured: true,
    sortOrder: 9,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-royaume-uni",
    slug: "royaume-uni",
    name: "Royaume-Uni",
    flagEmoji: "🇬🇧",
    countryCode: "GB",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Recrutement international actif via le Skilled Worker Visa et Health and Care Visa auprès des milliers d'entreprises agréées Sponsor Licence.",
    heroHighlight: "Plus de 80 000 employeurs autorisés à parrainer des candidats étrangers",
    averageSalaryMonthly: "3 000 € à 6 400 € brut / mois",
    processingSpeedLabel: "3 à 8 semaines après CoS employeur",
    officialPortalUrl: "https://www.gov.uk/skilled-worker-visa",
    languageRequirements: "Anglais B1/B2 certifié (IELTS UKVI ou diplôme reconnu)",
    cvStandardCode: "royaume-uni",
    cvStandardNotes:
      "CV britannique sans photo ni date de naissance, max 2 pages, centré sur l'impact mesurable.",
    seoTitle: "Travailler au Royaume-Uni 2026 : Skilled Worker Visa et Offres Sponsorisées",
    seoDescription:
      "Procédure officielle UK Skilled Worker Visa : certificat de parrainage (CoS), frais IHS, seuils salariaux et offres ouvertes.",
    isFeatured: true,
    sortOrder: 10,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-portugal",
    slug: "portugal",
    name: "Portugal",
    flagEmoji: "🇵🇹",
    countryCode: "PT",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Accès européen facilité grâce au visa de recherche d'emploi (120 jours renouvelables), au visa travail qualifié D3 et aux besoins massifs en hôtellerie, BTP et tech.",
    heroHighlight: "Visa spécifique pour venir chercher un contrat sur place dans l'espace Schengen",
    averageSalaryMonthly: "1 400 € à 3 600 € brut / mois",
    processingSpeedLabel: "1 à 3 mois",
    officialPortalUrl: "https://vistos.mne.gov.pt/",
    languageRequirements: "Portugais ou Anglais/Français dans le tourisme et la tech",
    cvStandardCode: "portugal",
    cvStandardNotes:
      "Format Europass / A4 structuré avec langues CECRL, expériences datées et disponibilité.",
    seoTitle: "Travailler au Portugal 2026 : Visa Recherche d'Emploi, D3 et Offres",
    seoDescription:
      "Guide complet pour travailler au Portugal : visa de recherche d'emploi 120 jours, visa qualifié D3, coûts et métiers qui recrutent.",
    isFeatured: true,
    sortOrder: 11,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-nouvelle-zelande",
    slug: "nouvelle-zelande",
    name: "Nouvelle-Zélande",
    flagEmoji: "🇳🇿",
    countryCode: "NZ",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Forte demande de main-d'œuvre (construction, agriculture, mécanique, santé, IT) via le visa employeur accrédité AEWV et la Green List.",
    heroHighlight: "Voie directe vers la résidence pour les métiers de la Green List",
    averageSalaryMonthly: "3 300 € à 6 000 € brut / mois",
    processingSpeedLabel: "4 à 10 semaines",
    officialPortalUrl: "https://www.immigration.govt.nz/",
    languageRequirements: "Anglais opérationnel (IELTS 5.0 à 6.5 selon métier)",
    cvStandardCode: "nouvelle-zelande",
    cvStandardNotes:
      "CV sobre sans photo, format A4, mettant l'accent sur l'expérience pratique et les habilitations.",
    seoTitle: "Travailler en Nouvelle-Zélande 2026 : Visa AEWV, Green List et Emplois",
    seoDescription:
      "Comment décrocher un visa AEWV en Nouvelle-Zélande : employeurs accrédités, métiers Green List et coût complet du départ.",
    isFeatured: false,
    sortOrder: 12,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-emirats",
    slug: "emirats",
    name: "Émirats / Dubaï",
    flagEmoji: "🇦🇪",
    countryCode: "AE",
    region: "asie",
    openStatus: "ouvert",
    summary:
      "Marché dynamique à fiscalité nulle sur les salaires, recrutant massivement en hôtellerie, logistique, finance, tech et BTP avec visa pris en charge par l'employeur.",
    heroHighlight: "Zéro impôt sur le revenu, logement ou transport souvent inclus au contrat",
    averageSalaryMonthly: "2 000 € à 6 500 € net / mois",
    processingSpeedLabel: "2 à 5 semaines après offre signée",
    officialPortalUrl: "https://u.ae/en/information-and-services/visa-and-emirates-id",
    languageRequirements: "Anglais professionnel indispensable ; français et arabe très valorisés",
    cvStandardCode: "emirats",
    cvStandardNotes:
      "CV international 1 à 2 pages avec photo sobre, disponibilité immédiate et langues maîtrisées.",
    seoTitle: "Travailler à Dubaï & Émirats 2026 : Visa Travail, Green Visa et Emplois",
    seoDescription:
      "Offres d'emploi à Dubaï et Abou Dabi, fonctionnement du visa résidence 2 ans ou Green Visa 5 ans et salaires nets.",
    isFeatured: true,
    sortOrder: 13,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-gabon",
    slug: "gabon",
    name: "Gabon",
    flagEmoji: "🇬🇦",
    countryCode: "GA",
    region: "afrique",
    openStatus: "ouvert",
    summary:
      "Marché porteur en Afrique centrale (Libreville, Owendo, Port-Gentil) dans le bois, les mines, le ferroviaire, le pétrole, le BTP et les services.",
    heroHighlight: "Grands projets d'infrastructures, ferroviaire et ports avec recrutements locaux",
    averageSalaryMonthly: "350 000 à 2 200 000 FCFA / mois selon poste",
    processingSpeedLabel: "Recrutement local sous 2 à 6 semaines",
    officialPortalUrl: "https://www.travail.gouv.ga/",
    languageRequirements: "Français courant ; anglais apprécié dans les multinationales",
    cvStandardCode: "gabon",
    cvStandardNotes:
      "Format A4 complet CEMAC avec formations, habilitations techniques, expérience et références.",
    seoTitle: "Offres d'emploi au Gabon et Projets Multinationales 2026",
    seoDescription:
      "Trouvez des offres locales à Libreville, Owendo et Port-Gentil, suivez les implantations de multinationales et préparez votre CV.",
    isFeatured: true,
    sortOrder: 14,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-cote-divoire",
    slug: "cote-divoire",
    name: "Côte d'Ivoire",
    flagEmoji: "🇨🇮",
    countryCode: "CI",
    region: "afrique",
    openStatus: "ouvert",
    summary:
      "Locomotive économique ouest-africaine concentrant sièges régionaux, datacenters, agro-industrie, BTP et services financiers à Abidjan.",
    heroHighlight: "Hub régional attirant de nombreuses implantations de multinationales",
    averageSalaryMonthly: "300 000 à 1 900 000 FCFA / mois",
    processingSpeedLabel: "Recrutement local sous 2 à 5 semaines",
    officialPortalUrl: "https://www.agenceemploijeunes.ci/",
    languageRequirements: "Français ; anglais apprécié dans les groupes internationaux",
    cvStandardCode: "cote-divoire",
    cvStandardNotes:
      "Format A4 structuré avec résultats chiffrés, diplômes et disponibilité immédiate.",
    seoTitle: "Emplois en Côte d'Ivoire (Abidjan) et Implantations 2026",
    seoDescription:
      "Offres d'emploi locales à Abidjan, grands projets tech/industrie et passerelles internationales.",
    isFeatured: false,
    sortOrder: 15,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-senegal",
    slug: "senegal",
    name: "Sénégal",
    flagEmoji: "🇸🇳",
    countryCode: "SN",
    region: "afrique",
    openStatus: "ouvert",
    summary:
      "Pôle tertiaire, pharmaceutique, énergie et numérique autour de Dakar et Diamniadio avec opportunités locales et mobilité vers l'international.",
    heroHighlight: "Nouveaux parcs industriels à Diamniadio et projets énergie/services",
    averageSalaryMonthly: "280 000 à 1 700 000 FCFA / mois",
    processingSpeedLabel: "Recrutement local sous 2 à 6 semaines",
    officialPortalUrl: "https://www.anpej.sn/",
    languageRequirements: "Français ; anglais utile dans la tech et l'industrie",
    cvStandardCode: "senegal",
    cvStandardNotes:
      "CV A4 clair mettant en avant diplômes, certifications métiers et expériences récentes.",
    seoTitle: "Offres d'emploi au Sénégal (Dakar, Diamniadio) 2026",
    seoDescription:
      "Découvrez les postes locaux au Sénégal, les usines et multinationales qui recrutent et le passeport sénégalais sans visa.",
    isFeatured: false,
    sortOrder: 16,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-espagne",
    slug: "espagne",
    name: "Espagne",
    flagEmoji: "🇪🇸",
    countryCode: "ES",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Marché européen dynamique (Madrid, Barcelone, Valence) offrant le Visa Nomade Digital (3 ans) et la Carte Bleue UE via la Loi Startups (UGE-CE).",
    heroHighlight: "Décision rapide sous 20 jours ouvrés via l'unité UGE-CE en Espagne",
    averageSalaryMonthly: "2 300 € à 5 200 € brut / mois",
    processingSpeedLabel: "20 jours ouvrés (UGE-CE) + visa consulaire",
    officialPortalUrl: "https://www.inclusion.gob.es/",
    languageRequirements: "Anglais professionnel (tech/international) ou Espagnol B1+",
    cvStandardCode: "espagne",
    cvStandardNotes:
      "CV européen A4 clair précisant le niveau d'anglais/espagnol (CECRL) et la mobilité.",
    seoTitle: "Travailler en Espagne 2026 : Visa Travail, Carte Bleue UE et Emplois",
    seoDescription:
      "Guide officiel Espagne 2026 : Carte Bleue UE, Visa Nomade Digital UGE-CE, coûts consulaires, salaires Madrid/Barcelone et offres actives.",
    isFeatured: false,
    sortOrder: 17,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-pays-bas",
    slug: "pays-bas",
    name: "Pays-Bas",
    flagEmoji: "🇳🇱",
    countryCode: "NL",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Hub technologique, logistique et ingénierie d'Europe (Amsterdam, Rotterdam, Eindhoven) recrutant en anglais via les sponsors agréés IND (Kennismigrant).",
    heroHighlight: "Traitement IND rapide sous 2 à 4 semaines sans test de néerlandais",
    averageSalaryMonthly: "3 500 € à 6 800 € brut / mois",
    processingSpeedLabel: "2 à 4 semaines via sponsor reconnu IND",
    officialPortalUrl: "https://ind.nl/en",
    languageRequirements: "Anglais courant (B2/C1) ; néerlandais non exigé pour le permis",
    cvStandardCode: "pays-bas",
    cvStandardNotes:
      "CV néerlandais sobre (A4, sans photo ou discrète) rédigé en anglais orienté résultats.",
    seoTitle: "Travailler aux Pays-Bas 2026 : Permis Kennismigrant IND et Emplois",
    seoDescription:
      "Procédure officielle Pays-Bas 2026 : visa Highly Skilled Migrant (IND), seuils de salaire, sponsors reconnus et offres tech en anglais.",
    isFeatured: false,
    sortOrder: 18,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-irlande",
    slug: "irlande",
    name: "Irlande",
    flagEmoji: "🇮🇪",
    countryCode: "IE",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Siège européen de la tech, de la pharma et de la finance à Dublin avec le Critical Skills Employment Permit menant à la résidence permanente en 2 ans.",
    heroHighlight: "Pays anglophone de l'UE ouvrant le Stamp 4 permanent après 21 mois",
    averageSalaryMonthly: "3 600 € à 7 200 € brut / mois",
    processingSpeedLabel: "3 à 6 semaines (DETE) + visa",
    officialPortalUrl: "https://enterprise.gov.ie/",
    languageRequirements: "Anglais professionnel courant (IELTS / équivalent en entretien)",
    cvStandardCode: "irlande",
    cvStandardNotes:
      "CV irlandais A4 (2 pages max) strictement sans photo ni mention personnelle, en anglais.",
    seoTitle: "Travailler en Irlande 2026 : Critical Skills Permit et Offres Dublin",
    seoDescription:
      "Guide Irlande 2026 : Critical Skills Employment Permit, métiers éligibles à Dublin, salaires tech/pharma et CV conforme.",
    isFeatured: false,
    sortOrder: 19,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-suisse",
    slug: "suisse",
    name: "Suisse",
    flagEmoji: "🇨🇭",
    countryCode: "CH",
    region: "occident",
    openStatus: "selectif",
    summary:
      "Pôle francophone et international (Genève, Lausanne, Zurich, Bâle) aux salaires parmi les plus élevés au monde en pharma, finance, horlogerie et IT.",
    heroHighlight: "Salaires bruts élevés en Suisse romande (Genève / Vaud) et alémanique",
    averageSalaryMonthly: "6 200 CHF à 11 500 CHF brut / mois",
    processingSpeedLabel: "6 à 12 semaines (canton + SEM)",
    officialPortalUrl: "https://www.sem.admin.ch/",
    languageRequirements: "Français (Genève/Lausanne) ou Anglais / Allemand (Zurich/Bâle)",
    cvStandardCode: "suisse",
    cvStandardNotes:
      "CV suisse soigné (A4, chronologie inversée, photo sobre acceptée, certificats de travail).",
    seoTitle: "Travailler en Suisse 2026 : Permis B, Quotas SEM et Emplois Genève",
    seoDescription:
      "Procédure officielle pour travailler en Suisse en 2026 : Permis B qualifié, validation cantonale, salaires Genève/Zurich et offres actives.",
    isFeatured: false,
    sortOrder: 20,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-belgique",
    slug: "belgique",
    name: "Belgique",
    flagEmoji: "🇧🇪",
    countryCode: "BE",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Carrefour européen francophone (Bruxelles, Wallonie, Flandre) recrutant des profils qualifiés en IT, santé, ingénierie et finance via le Permis Unique.",
    heroHighlight: "Environnement francophone à Bruxelles avec accès Carte Bleue UE",
    averageSalaryMonthly: "2 900 € à 5 600 € brut / mois",
    processingSpeedLabel: "6 à 12 semaines (Permis Unique régional)",
    officialPortalUrl: "https://dofi.ibz.be/",
    languageRequirements: "Français (Bruxelles/Wallonie) et/ou Anglais ou Néerlandais",
    cvStandardCode: "belgique",
    cvStandardNotes:
      "CV belge A4 (1 à 2 pages) précisant le niveau CECRL en français, anglais et néerlandais.",
    seoTitle: "Travailler en Belgique 2026 : Permis Unique, Carte Bleue UE et Emplois",
    seoDescription:
      "Guide officiel Belgique 2026 : Permis Unique employeur, Carte Bleue Européenne, coûts IBZ et opportunités francophones à Bruxelles.",
    isFeatured: false,
    sortOrder: 21,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "country-luxembourg",
    slug: "luxembourg",
    name: "Luxembourg",
    flagEmoji: "🇱🇺",
    countryCode: "LU",
    region: "occident",
    openStatus: "ouvert",
    summary:
      "Centre financier et tech francophone à forte demande de talents qualifiés offrant des autorisations de séjour salarié et Carte Bleue UE attractives.",
    heroHighlight: "Travail en français et anglais au coeur d'un hub financier européen",
    averageSalaryMonthly: "4 200 € à 8 400 € brut / mois",
    processingSpeedLabel: "4 à 10 semaines (Ministère / ADEM)",
    officialPortalUrl: "https://guichet.public.lu/",
    languageRequirements: "Français et/ou Anglais courants",
    cvStandardCode: "luxembourg",
    cvStandardNotes:
      "CV luxembourgeois A4 trilingue valorisant diplômes, secteur financier/IT et langues.",
    seoTitle: "Travailler au Luxembourg 2026 : Carte Bleue UE et Offres Francophones",
    seoDescription:
      "Comment obtenir un permis de travail ou Carte Bleue UE au Luxembourg en 2026 : étapes Guichet.lu, salaires et emplois ouverts.",
    isFeatured: false,
    sortOrder: 22,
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
  {
    id: "prog-au-482",
    countryId: "country-australie",
    countrySlug: "australie",
    slug: "australie-skills-in-demand-482",
    name: "Visa Skills in Demand (Sous-classe 482) & Résidence 186",
    category: "Contrat de travail",
    status: "ouvert",
    shortSummary:
      "Visa de travail australien jusqu'à 4 ans parrainé par un employeur dans les métiers techniques, ingénierie, santé et numérique, ouvrant voie à la résidence permanente.",
    eligibilityCriteria: [
      "Offre d'emploi d'un employeur australien agréé (Standard Business Sponsor).",
      "Au moins 1 à 2 ans d'expérience dans la profession visée.",
      "Niveau d'anglais certifié (IELTS 5.0 minimum dans chaque bande ou PTE équivalent).",
    ],
    requiredDocuments: [
      "Nomination approuvée par l'employeur australien",
      "Passeport valide et casier judiciaire",
      "Résultats IELTS ou PTE Academic",
      "Diplômes, attestations d'emploi et évaluation des compétences si requise",
    ],
    estimatedCostLabel: "3 115 $ AU (~1 920 €) de frais visa gouvernementaux",
    estimatedCostEur: 1920,
    processingTimeLabel: "4 à 10 semaines",
    officialUrl: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skills-in-demand",
    isPaidGuide: true,
    guidePriceEur: 25,
    guidePriceXaf: 14900,
    steps: [
      {
        stepNumber: 1,
        title: "Passer le test d'anglais IELTS ou PTE Academic",
        description:
          "Préparez et obtenez au minimum l'équivalent IELTS 5.0 (voire 6.0 pour optimiser vos chances auprès des employeurs australiens).",
        tip: "Le test PTE Academic donne souvent des résultats en 48h et reste accepté par Home Affairs.",
        estimatedDays: 25,
      },
      {
        stepNumber: 2,
        title: "Cibler les employeurs australiens agréés Sponsor",
        description:
          "Candidatez avec un CV format Australie (sans photo) en précisant vos habilitations techniques ou votre code ANZSCO.",
        tip: "L'Australie occidentale (Perth) et le Queensland (Brisbane) manquent fortement de techniciens, soudeurs, électriciens et infirmiers.",
        estimatedDays: 30,
      },
      {
        stepNumber: 3,
        title: "Validation de la Nomination et dépôt sur ImmiAccount",
        description:
          "Une fois la nomination validée par l'employeur, déposez le dossier médical et policier sur le portail officiel ImmiAccount.",
        tip: "Souscrivez une assurance santé OVHC conforme avant le dépôt final.",
        estimatedDays: 35,
      },
    ],
    faq: [
      {
        question: "Le visa 482 permet-il de devenir résident permanent en Australie ?",
        answer:
          "Oui. Après 2 ans de travail sous visa 482, vous pouvez transitionner vers la résidence permanente (sous-classe 186 Temporary Residence Transition).",
      },
    ],
    seoTitle: "Visa Travail Australie 482 (Skills in Demand) 2026 : Coûts et Étapes",
    seoDescription:
      "Guide complet visa 482 Australie : salaires minimums, test anglais PTE/IELTS, secteurs en pénurie et simulateur de budget.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-uk-skilled-worker",
    countryId: "country-royaume-uni",
    countrySlug: "royaume-uni",
    slug: "royaume-uni-skilled-worker",
    name: "Skilled Worker Visa (Royaume-Uni) & Health and Care",
    category: "Contrat de travail",
    status: "ouvert",
    shortSummary:
      "Visa de travail britannique de 3 à 5 ans adossé à un Certificate of Sponsorship (CoS) délivré par une entreprise britannique agréée.",
    eligibilityCriteria: [
      "Offre d'emploi d'un employeur britannique figurant sur le registre officiel des sponsors.",
      "Certificate of Sponsorship (CoS) électronique émis par l'employeur.",
      "Anglais B1 (IELTS UKVI 4.0+ dans chaque épreuve) et salaire conforme au seuil du métier.",
    ],
    requiredDocuments: [
      "Numéro de référence du Certificate of Sponsorship (CoS)",
      "Test IELTS for UKVI (ou Ecctis si diplôme enseigné en anglais)",
      "Preuve de fonds (1 270 £ sauf prise en charge certifiée par l'employeur)",
      "Casier judiciaire et test tuberculose selon pays de résidence",
    ],
    estimatedCostLabel: "719 £ à 1 500 £ visa + surcharge santé IHS (sauf Health & Care exempté)",
    estimatedCostEur: 1150,
    processingTimeLabel: "3 semaines après dépôt biométrique",
    officialUrl: "https://www.gov.uk/skilled-worker-visa",
    isPaidGuide: true,
    guidePriceEur: 25,
    guidePriceXaf: 14900,
    steps: [
      {
        stepNumber: 1,
        title: "Passer l'IELTS for UKVI (B1) et vérifier le registre des sponsors",
        description:
          "Utilisez exclusivement le test IELTS agréé UKVI et ciblez les entreprises listées sur GOV.UK Register of Licensed Sponsors.",
        tip: "Le Health and Care Visa pour les soignants bénéficie de frais réduits et d'une exemption totale de la surcharge santé IHS.",
        estimatedDays: 21,
      },
      {
        stepNumber: 2,
        title: "Recevoir le CoS et déposer sur GOV.UK",
        description:
          "Saisissez le numéro CoS dans votre demande en ligne puis prenez rendez-vous au centre TLScontact / VFS.",
        tip: "Vérifiez si votre employeur coche l'option Maintenance Certified sur le CoS : cela vous dispense de bloquer 1 270 £ sur votre compte.",
        estimatedDays: 21,
      },
    ],
    faq: [
      {
        question: "Puis-je venir avec ma famille sous Skilled Worker Visa ?",
        answer:
          "Oui pour la majorité des métiers qualifiés (hors certains postes d'aide-soignant soumis aux restrictions récentes). Le conjoint peut travailler à temps plein.",
      },
    ],
    seoTitle: "Skilled Worker Visa Royaume-Uni 2026 : CoS, Coûts et Étapes GOV.UK",
    seoDescription:
      "Comment obtenir le visa travailleur qualifié britannique : registre des sponsors, test IELTS UKVI, surcharge santé IHS et procédure pas à pas.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-pt-recherche-emploi",
    countryId: "country-portugal",
    countrySlug: "portugal",
    slug: "portugal-visa-recherche-emploi",
    name: "Visa Recherche d'Emploi & Visa Travail Qualifié D3 (Portugal)",
    category: "Carte Bleue / Talent",
    status: "ouvert",
    shortSummary:
      "Permet d'entrer légalement au Portugal pendant 120 jours (prolongeables 60 jours) pour signer un contrat de travail sur place et obtenir un titre de séjour.",
    eligibilityCriteria: [
      "Déclaration d'intérêt inscrite auprès de l'IEFP (service public de l'emploi portugais).",
      "Preuve de ressources équivalente à 3 salaires minimums portugais (~2 610 €) ou prise en charge.",
      "Billet d'avion retour réservé (pour le visa de recherche d'emploi).",
    ],
    requiredDocuments: [
      "Passeport valide + assurance voyage Schengen",
      "Accusé de réception IEFP en ligne",
      "Extrait de casier judiciaire apostillé / certifié",
      "Relevés bancaires ou attestation de prise en charge",
    ],
    estimatedCostLabel: "90 € frais de visa consulaire + traductions (~250 €)",
    estimatedCostEur: 250,
    processingTimeLabel: "30 à 60 jours",
    officialUrl: "https://vistos.mne.gov.pt/en/national-visas/general-information/type-of-visa",
    isPaidGuide: true,
    guidePriceEur: 22,
    guidePriceXaf: 13900,
    steps: [
      {
        stepNumber: 1,
        title: "Soumettre la déclaration d'expression d'intérêt sur le portail IEFP",
        description:
          "Enregistrez votre profil métier sur le site officiel de l'IEFP avant le rendez-vous VFS/Consulat.",
        tip: "Imprimez le justificatif PDF généré par l'IEFP : il est obligatoire dans le dossier consulaire.",
        estimatedDays: 3,
      },
      {
        stepNumber: 2,
        title: "Déposer le dossier de visa et préparer le NIF à l'arrivée",
        description:
          "Après obtention du visa, obtenez votre numéro fiscal portugais (NIF) dès la première semaine pour pouvoir signer un contrat de travail rapidement.",
        tip: "Les secteurs hôtellerie, restauration, logistique et BTP recrutent toute l'année à Lisbonne, Porto et en Algarve.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Que se passe-t-il si je signe un contrat avant les 120 jours au Portugal ?",
        answer:
          "Vous présentez votre contrat de travail lors du rendez-vous déjà pré-programmé auprès de l'AIMA afin de recevoir votre titre de séjour.",
      },
    ],
    seoTitle: "Visa Recherche d'Emploi Portugal 2026 : Conditions IEFP, Coût et Étapes",
    seoDescription:
      "Tout savoir sur le visa de recherche d'emploi au Portugal (120 jours) et le visa D3 : inscription IEFP, preuves financières et titres AIMA.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-nz-aewv",
    countryId: "country-nouvelle-zelande",
    countrySlug: "nouvelle-zelande",
    slug: "nouvelle-zelande-aewv",
    name: "Accredited Employer Work Visa (AEWV Nouvelle-Zélande)",
    category: "Contrat de travail",
    status: "ouvert",
    shortSummary:
      "Permis de travail jusqu'à 5 ans soutenu par un employeur néo-zélandais accrédité, avec voie accélérée vers la résidence pour la Green List.",
    eligibilityCriteria: [
      "Offre d'emploi d'un employeur accrédité par Immigration New Zealand.",
      "Preuve d'expérience ou qualification correspondant à l'annonce (Job Check validé).",
      "Anglais de base (IELTS 4.0 à 5.0 selon catégorie ANZSCO).",
    ],
    requiredDocuments: [
      "Lien d'invitation Job Token envoyé par l'employeur",
      "Passeport, casier judiciaire et visite médicale",
      "Preuves d'expérience (attestations, fiches de paie)",
    ],
    estimatedCostLabel: "1 540 $ NZ (~870 €) de frais officiels",
    estimatedCostEur: 870,
    processingTimeLabel: "4 à 8 semaines",
    officialUrl: "https://www.immigration.govt.nz/new-zealand-visas/visas/visa/accredited-employer-work-visa",
    isPaidGuide: true,
    guidePriceEur: 22,
    guidePriceXaf: 13900,
    steps: [
      {
        stepNumber: 1,
        title: "Vérifier votre métier sur la Green List néo-zélandaise",
        description:
          "Identifiez si votre spécialité (ingénierie, électricité, mécanique lourde, santé, IT) ouvre droit à la résidence directe (Tier 1).",
        tip: "Prenez soin de fournir des fiches de paie ou relevés bancaires pour prouver vos années d'expérience passées.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Accepter le Job Token employeur et soumettre sur Immigration Online",
        description:
          "L'employeur réalise le Job Check puis vous envoie le lien unique pour déposer votre visa en ligne.",
        tip: "Effectuez la visite médicale auprès d'un médecin agréé (Panel Physician) pour éviter tout blocage.",
        estimatedDays: 35,
      },
    ],
    faq: [
      {
        question: "La Nouvelle-Zélande exige-t-elle un entretien physique en ambassade ?",
        answer:
          "Dans la grande majorité des cas, toute la demande AEWV est traitée 100 % en ligne sur le portail officiel Immigration New Zealand.",
      },
    ],
    seoTitle: "Visa Travail Nouvelle-Zélande AEWV 2026 : Green List et Procédure",
    seoDescription:
      "Guide pratique AEWV Nouvelle-Zélande : employeurs accrédités, Job Token, coûts officiels et métiers prioritaires Green List.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-ae-work-green",
    countryId: "country-emirats",
    countrySlug: "emirats",
    slug: "emirats-visa-travail-green-visa",
    name: "Visa de Travail Émirats & Green Visa 5 ans (Dubaï / Abou Dabi)",
    category: "Visa Spécialiste",
    status: "ouvert",
    shortSummary:
      "Permis d'entrée rapide et carte Emirates ID de 2 ans (financé par l'employeur) ou Green Visa de 5 ans sans sponsor pour travailleurs qualifiés.",
    eligibilityCriteria: [
      "Pour le visa salarié standard : offre d'emploi signée avec entreprise basée aux Émirats (l'employeur paie le visa).",
      "Pour le Green Visa 5 ans : diplôme Bachelor/Licence minimum + contrat ou activité freelance dépassant 15 000 AED/mois.",
      "Diplôme légalisé/attesté par le ministère des Affaires étrangères et l'ambassade des Émirats.",
    ],
    requiredDocuments: [
      "Passeport valide 6 mois + photo fond blanc",
      "Diplôme attesté MOFAIC (obligatoire pour postes qualifiés / managers)",
      "Visite médicale sur place (Emirates ID)",
    ],
    estimatedCostLabel: "Pris en charge par l'employeur (Green Visa autonome : ~650 €)",
    estimatedCostEur: 650,
    processingTimeLabel: "10 à 25 jours",
    officialUrl: "https://icp.gov.ae/en/",
    isPaidGuide: true,
    guidePriceEur: 20,
    guidePriceXaf: 12900,
    steps: [
      {
        stepNumber: 1,
        title: "Faire attester votre diplôme avant le départ",
        description:
          "Pour décrocher un titre de poste qualifié (Engineer, Manager, Specialist) sur le visa Dubaï, votre diplôme doit être légalisé auprès des affaires étrangères et du consulat ÉAU.",
        tip: "Sans attestation de diplôme, l'employeur risque de vous classer en catégorie manuelle ce qui limite certains avantages bancaires et familiaux.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Entrer avec l'Entry Permit et finaliser l'Emirates ID",
        description:
          "L'employeur émet le visa d'entrée électronique (Entry Permit). Sur place, passez la visite médicale et les empreintes biométriques sous 15 jours.",
        tip: "La loi émiratie interdit à l'employeur de facturer au salarié les frais de visa et de recrutement.",
        estimatedDays: 12,
      },
    ],
    faq: [
      {
        question: "Doit-on payer des frais d'agence pour obtenir un visa travail à Dubaï ?",
        answer:
          "Non. Aux Émirats Arabes Unis, la loi impose à l'employeur de supporter 100 % des frais d'autorisation de travail et de visa de résidence.",
      },
    ],
    seoTitle: "Travailler à Dubaï & Émirats 2026 : Visa Travail, Attestation et Green Visa",
    seoDescription:
      "Comment obtenir légalement un visa de travail aux Émirats : attestation diplôme MOFAIC, Entry Permit, Emirates ID et droits du salarié.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-us-h1b-eb3",
    countryId: "country-usa",
    countrySlug: "usa",
    slug: "usa-visa-h1b-eb3",
    name: "Visa Travail Spécialité H-1B & Résidence EB-3 / O-1",
    category: "Visa Spécialiste",
    status: "selectif",
    shortSummary:
      "Voies fédérales USCIS permettant aux ingénieurs, médecins, chercheurs et cadres qualifiés d'exercer légalement aux États-Unis avec parrainage employeur.",
    eligibilityCriteria: [
      "Offre d'emploi qualifiée avec pétition I-129 ou PERM sponsorisée par un employeur américain.",
      "Licence / Bachelor's degree (ou équivalence 4 ans) dans la spécialité visée.",
      "Validation consulaire DS-160 et entretien à l'ambassade américaine.",
    ],
    requiredDocuments: [
      "Notice d'approbation USCIS I-797 (H-1B, L-1 ou O-1)",
      "Confirmation formulaire DS-160 et passeport valide",
      "Diplômes universitaires et évaluation académique US si hors USA",
    ],
    estimatedCostLabel: "205 $ frais DS-160 (~190 €) ; frais I-129 USCIS payés par l'employeur",
    estimatedCostEur: 190,
    processingTimeLabel: "2 à 6 mois (15 jours ouvrés avec Premium Processing)",
    officialUrl: "https://www.uscis.gov/working-in-the-united-states",
    isPaidGuide: true,
    guidePriceEur: 25,
    guidePriceXaf: 14900,
    steps: [
      {
        stepNumber: 1,
        title: "Cibler les employeurs H-1B Cap-Exempt ou E-Verify",
        description:
          "Les universités, centres hospitaliers et laboratoires de recherche sont dispensés du tirage annuel H-1B et peuvent recruter toute l'année.",
        tip: "Utilisez un CV format US Letter 1 page strictement sans photo pour passer les ATS Greenhouse et Lever.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Dépôt LCA & I-129 par l'employeur puis entretien DS-160",
        description:
          "Une fois le formulaire I-797 approuvé par l'USCIS, prenez rendez-vous au consulat avec votre dossier complet.",
        tip: "Préparez une présentation claire de votre mission technique et des liens de votre diplôme avec le poste.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Tous les visas H-1B sont-ils soumis à la loterie annuelle de mars ?",
        answer:
          "Non. Les employeurs Cap-Exempt (universités, hôpitaux universitaires et organismes de recherche à but non lucratif) déposent des dossiers H-1B toute l'année sans loterie.",
      },
    ],
    seoTitle: "Visa Travail USA 2026 : H-1B, Cap-Exempt, EB-3 et Emplois",
    seoDescription:
      "Guide officiel visa travail États-Unis 2026 : H-1B, employeurs Cap-Exempt sans loterie, DS-160 et CV ATS 1 page.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-es-blue-nomad",
    countryId: "country-espagne",
    countrySlug: "espagne",
    slug: "espagne-carte-bleue-nomade",
    name: "Carte Bleue UE & Visa Nomade Digital Espagne (UGE-CE)",
    category: "Carte Bleue / Talent",
    status: "ouvert",
    shortSummary:
      "Procédure accélérée via l'unité UGE-CE sous 20 jours ouvrés pour les profils qualifiés recrutés en Espagne ou en télétravail international.",
    eligibilityCriteria: [
      "Contrat qualifié Carte Bleue UE en Espagne ou contrat/mission en télétravail remplissant le seuil financier UGE-CE.",
      "Diplôme supérieur (Bac+3 minimum) ou 3 ans d'expérience équivalente.",
      "Casier judiciaire vierge apostillé et assurance santé privée complète.",
    ],
    requiredDocuments: [
      "Passeport valide + extrait de casier judiciaire apostillé et traduit en espagnol",
      "Contrat de travail ou promesse d'embauche qualifiée",
      "Attestation d'assurance santé privée sans franchise",
    ],
    estimatedCostLabel: "80 € visa consulaire + 73,26 € taxe NIE/TIE (~155 €)",
    estimatedCostEur: 155,
    processingTimeLabel: "20 jours ouvrés (UGE-CE) + visa consulaire",
    officialUrl: "https://www.inclusion.gob.es/",
    isPaidGuide: true,
    guidePriceEur: 22,
    guidePriceXaf: 13900,
    steps: [
      {
        stepNumber: 1,
        title: "Apostiller casier judiciaire et préparer la traduction jurée",
        description:
          "Obtenez votre extrait de casier judiciaire, faites-le apostiller et traduire en espagnol par un traducteur assermenté.",
        tip: "Le délai légal d'instruction UGE-CE est de 20 jours ouvrés dès que le dossier employeur est complet.",
        estimatedDays: 15,
      },
      {
        stepNumber: 2,
        title: "Validation UGE-CE, visa D puis carte TIE en Espagne",
        description:
          "Récupérez votre visa consulaire puis effectuez les empreintes TIE (Tarjeta de Identidad de Extranjero) à l'arrivée.",
        tip: "Le conjoint et les enfants bénéficient directement du droit au travail avec la carte liée UGE-CE.",
        estimatedDays: 25,
      },
    ],
    faq: [
      {
        question: "La maîtrise de l'espagnol est-elle obligatoire pour la Carte Bleue UE en Espagne ?",
        answer:
          "Non. Aucun test d'espagnol n'est exigé pour l'obtention du titre initial Carte Bleue UE ou Nomade Digital ; de nombreuses équipes tech à Madrid et Barcelone travaillent en anglais.",
      },
    ],
    seoTitle: "Visa Travail Espagne 2026 : Carte Bleue UE et Nomade Digital UGE-CE",
    seoDescription:
      "Procédure complète Espagne 2026 : Carte Bleue UE, Visa Nomade Digital UGE-CE sous 20 jours, apostille et offres ouvertes.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-nl-kennismigrant",
    countryId: "country-pays-bas",
    countrySlug: "pays-bas",
    slug: "pays-bas-kennismigrant",
    name: "Permis Migrant Hautement Qualifié Pays-Bas (Kennismigrant IND)",
    category: "Carte Bleue / Talent",
    status: "ouvert",
    shortSummary:
      "Voie rapide néerlandaise traitée par l'IND en 2 à 4 semaines via des employeurs sponsors reconnus, sans examen de langue néerlandaise.",
    eligibilityCriteria: [
      "Contrat de travail avec une entreprise figurant sur le registre officiel des sponsors reconnus IND.",
      "Rémunération conforme au seuil annuel IND (ou seuil réduit moins de 30 ans).",
      "Passeport valide et dossier d'antécédents vierge.",
    ],
    requiredDocuments: [
      "Passeport valide + formulaire antécédents IND (Antecedents Certificate)",
      "Contrat de travail signé avec sponsor reconnu IND",
      "Traduction ou légalisation d'état civil si accompagnement familial",
    ],
    estimatedCostLabel: "405 € redevance officielle IND 2026 (souvent payée par l'employeur)",
    estimatedCostEur: 405,
    processingTimeLabel: "2 à 4 semaines via procédure TEV",
    officialUrl: "https://ind.nl/en/residence-permits/work/highly-skilled-migrant",
    isPaidGuide: true,
    guidePriceEur: 24,
    guidePriceXaf: 14500,
    steps: [
      {
        stepNumber: 1,
        title: "Cibler les employeurs inscrits au registre public IND",
        description:
          "Vérifiez que l'entreprise néerlandaise figure dans le registre public des sponsors agréés sur ind.nl afin d'accéder à la procédure accélérée.",
        tip: "L'employeur dépose la demande TEV (visa d'entrée MVV + permis de séjour) directement pour vous auprès de l'IND.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Retrait du visa MVV et carte de séjour + BSN à Amsterdam/Rotterdam",
        description:
          "Retirez votre vignette MVV au consulat, puis récupérez votre carte de séjour IND et votre numéro BSN à la mairie.",
        tip: "Renseignez-vous auprès des RH sur la règle fiscale du 30% ruling accessible aux profils recrutés depuis l'étranger.",
        estimatedDays: 21,
      },
    ],
    faq: [
      {
        question: "Faut-il parler néerlandais pour obtenir le permis Kennismigrant ?",
        answer:
          "Non. Aucun test de néerlandais n'est exigé pour obtenir ou renouveler le permis Kennismigrant ; l'anglais est la langue de travail dans la tech et la finance aux Pays-Bas.",
      },
    ],
    seoTitle: "Permis Kennismigrant Pays-Bas 2026 : Délai IND, Sponsors et Emplois",
    seoDescription:
      "Guide officiel Pays-Bas 2026 : permis Highly Skilled Migrant IND sous 2 semaines, registre des sponsors et offres en anglais.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-ie-critical-skills",
    countryId: "country-irlande",
    countrySlug: "irlande",
    slug: "irlande-critical-skills",
    name: "Critical Skills Employment Permit Irlande (DETE)",
    category: "Permis Employeur",
    status: "ouvert",
    shortSummary:
      "Permis prioritaire de 2 ans en Irlande pour les métiers en pénurie (IT, ingénierie, santé, finance) donnant droit au regroupement familial immédiat et au Stamp 4 permanent.",
    eligibilityCriteria: [
      "Contrat de 2 ans minimum dans une profession éligible Critical Skills (ou salaire au seuil supérieur).",
      "Diplôme ou expérience qualifiée et maîtrise professionnelle de l'anglais.",
      "Validation du dossier en ligne sur EPOS (Department of Enterprise, Trade and Employment).",
    ],
    requiredDocuments: [
      "Permis Critical Skills délivré par DETE",
      "Contrat de travail signé et justificatifs de diplômes",
      "Passeport valide et dossier visa D Irlande (si nationalité soumise à visa)",
    ],
    estimatedCostLabel: "1 000 € permis DETE (souvent payé par l'employeur) + 300 € carte IRP",
    estimatedCostEur: 1300,
    processingTimeLabel: "3 à 6 semaines (DETE) + visa",
    officialUrl: "https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/critical-skills-employment-permit/",
    isPaidGuide: true,
    guidePriceEur: 24,
    guidePriceXaf: 14500,
    steps: [
      {
        stepNumber: 1,
        title: "Déposer le permis Critical Skills sur le portail EPOS",
        description:
          "Aucune étude du marché du travail (Labour Market Needs Test) n'est requise pour le Critical Skills Permit.",
        tip: "Postulez avec un CV irlandais 2 pages maximum sans photo mettant l'accent sur vos réalisations chiffrées en anglais.",
        estimatedDays: 25,
      },
      {
        stepNumber: 2,
        title: "Visa D Long Séjour puis carte IRP et Stamp 4 après 21 mois",
        description:
          "Après l'arrivée à Dublin ou Cork, enregistrez votre carte IRP. Au bout de 21 mois de contrat, demandez le Stamp 4 sans dépendance employeur.",
        tip: "Votre conjoint(e) obtient le droit de travailler en Irlande sans permis employeur séparé (Stamp 1G).",
        estimatedDays: 30,
      },
    ],
    faq: [
      {
        question: "Au bout de combien de temps obtient-on la liberté de travailler sans sponsor en Irlande ?",
        answer:
          "Après seulement 21 mois de travail sous Critical Skills Employment Permit, vous pouvez demander le Stamp 4 qui vous autorise à changer d'employeur librement.",
      },
    ],
    seoTitle: "Critical Skills Permit Irlande 2026 : Procédure DETE et Emplois Dublin",
    seoDescription:
      "Guide Irlande 2026 : Critical Skills Employment Permit sans test marché, accès Stamp 4 en 21 mois et offres tech à Dublin.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-ch-permis-b",
    countryId: "country-suisse",
    countrySlug: "suisse",
    slug: "suisse-permis-b",
    name: "Autorisation de Séjour & Travail Qualifié Suisse (Permis B)",
    category: "Visa Spécialiste",
    status: "selectif",
    shortSummary:
      "Autorisation de séjour avec activité lucrative délivrée sur dossier employeur auprès du canton puis du Secrétariat d'État aux migrations (SEM).",
    eligibilityCriteria: [
      "Contrat signé avec un employeur suisse démontrant la qualification spéciale ou cadre du candidat.",
      "Rémunération conforme aux usages suisses du canton et de la branche.",
      "Diplôme supérieur et expérience spécialisée reconnue.",
    ],
    requiredDocuments: [
      "Contrat de travail suisse signé + lettre de motivation de l'employeur pour le canton",
      "CV détaillé, copies de diplômes et certificats de travail",
      "Passeport valide + extrait de casier judiciaire",
    ],
    estimatedCostLabel: "90 CHF visa D + ~162 CHF taxe cantonale (~260 € total)",
    estimatedCostEur: 260,
    processingTimeLabel: "6 à 12 semaines (Office cantonal + SEM)",
    officialUrl: "https://www.sem.admin.ch/sem/fr/home/themen/arbeit.html",
    isPaidGuide: true,
    guidePriceEur: 25,
    guidePriceXaf: 14900,
    steps: [
      {
        stepNumber: 1,
        title: "Préparer le dossier avec certificats de travail et CV suisse",
        description:
          "Les employeurs suisses (Genève, Vaud, Zurich, Bâle) apprécient un CV structuré avec attestations d'emplois précédents.",
        tip: "Mettez en avant vos certifications rares (qualité GMP, finance, cybersécurité, ingénierie) pour justifier l'approbation SEM.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Décision cantonale, approbation SEM et retrait visa D",
        description:
          "L'employeur dépose la demande auprès du Service cantonal de la main-d'oeuvre ; après feu vert du SEM, le consulat délivre le visa d'entrée.",
        tip: "Déclarez votre arrivée auprès de votre commune de résidence en Suisse dans les 14 jours.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Un candidat non-européen peut-il obtenir un Permis B en Suisse ?",
        answer:
          "Oui, pour les cadres, spécialistes et profils qualifiés dans les secteurs en tension, à condition que l'employeur dépose la justification auprès du canton et du SEM.",
      },
    ],
    seoTitle: "Permis B Suisse 2026 : Procédure SEM, Cantons et Emplois Genève",
    seoDescription:
      "Comment décrocher un Permis B de travail en Suisse : dossier cantonal et SEM, salaires Genève/Zurich et offres ouvertes.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-be-permis-unique",
    countryId: "country-belgique",
    countrySlug: "belgique",
    slug: "belgique-permis-unique",
    name: "Permis Unique & Carte Bleue Européenne Belgique",
    category: "Permis Employeur",
    status: "ouvert",
    shortSummary:
      "Titre combiné autorisant le séjour et le travail en Belgique (Bruxelles, Wallonie, Flandre) pour les profils qualifiés, fonctions en pénurie et cadres.",
    eligibilityCriteria: [
      "Contrat de travail avec une entreprise établie en Belgique et seuil salarial régional (ou métier en pénurie).",
      "Diplôme reconnu et casier judiciaire vierge légalisé / apostillé.",
      "Certificat médical type délivré par un médecin agréé.",
    ],
    requiredDocuments: [
      "Preuve de paiement de la redevance administrative Office des Étrangers",
      "Casier judiciaire apostillé + certificat médical agréé",
      "Diplômes, contrat de travail signé et passeport valide",
    ],
    estimatedCostLabel: "358 € redevance fédérale + 180 € visa D (~538 €)",
    estimatedCostEur: 538,
    processingTimeLabel: "6 à 12 semaines",
    officialUrl: "https://dofi.ibz.be/fr/themes/ressortissants-dun-pays-tiers/travail/permis-unique",
    isPaidGuide: true,
    guidePriceEur: 22,
    guidePriceXaf: 13900,
    steps: [
      {
        stepNumber: 1,
        title: "Régler la redevance fédérale et fournir les pièces à l'employeur",
        description:
          "L'employeur introduit la demande de Permis Unique sur le guichet régional (Bruxelles, Wallonie ou Flandre).",
        tip: "Vérifiez si votre poste relève de la catégorie 'hautement qualifié' ou 'Carte Bleue UE' qui dispense d'enquête marché.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Décision Annexe 46 / 47, visa D puis inscription communale",
        description:
          "Une fois l'autorisation double approuvée, demandez votre visa D au consulat puis inscrivez-vous à la commune en Belgique.",
        tip: "Anticipez la légalisation du casier judiciaire et le certificat médical pour éviter un report.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Quelle est la durée d'attente pour un Permis Unique hautement qualifié en Belgique ?",
        answer:
          "En moyenne 6 à 10 semaines à compter du dépôt complet par l'employeur sur la plateforme Working in Belgium.",
      },
    ],
    seoTitle: "Permis Unique Belgique 2026 : Coûts IBZ, Carte Bleue et Emplois",
    seoDescription:
      "Guide complet Permis Unique et Carte Bleue UE en Belgique : redevance 358 €, délais régionaux et offres francophones.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "prog-lu-carte-bleue",
    countryId: "country-luxembourg",
    countrySlug: "luxembourg",
    slug: "luxembourg-carte-bleue",
    name: "Carte Bleue UE & Autorisation Salarié Luxembourg",
    category: "Carte Bleue / Talent",
    status: "ouvert",
    shortSummary:
      "Titre de séjour européen francophone et anglophone très attractif pour les profils finance, audit, IT, conformité et ingénierie au Luxembourg.",
    eligibilityCriteria: [
      "Contrat de travail d'au moins 6 mois à 1 an au Luxembourg atteignant le seuil légal Carte Bleue UE (ou certificat ADEM pour salarié standard).",
      "Diplôme universitaire (Bac+3 minimum) ou expérience professionnelle équivalente.",
      "Casier judiciaire vierge apostillé / légalisé.",
    ],
    requiredDocuments: [
      "Passeport valide et copie certifiée des diplômes",
      "Casier judiciaire vierge + CV complet",
      "Contrat de travail luxembourgeois daté et signé",
    ],
    estimatedCostLabel: "80 € taxe autorisation + 50 € visa D (~130 €)",
    estimatedCostEur: 130,
    processingTimeLabel: "4 à 10 semaines (Direction de l'immigration)",
    officialUrl: "https://guichet.public.lu/fr/citoyens/immigration/plus-3-mois/ressortissant-tiers/hautement-qualifie.html",
    isPaidGuide: true,
    guidePriceEur: 22,
    guidePriceXaf: 13900,
    steps: [
      {
        stepNumber: 1,
        title: "Obtenir l'autorisation de séjour temporaire (AST) avant le départ",
        description:
          "Soumettez votre dossier complet (contrat, diplômes, casier) à la Direction de l'immigration avant d'entrer au Luxembourg.",
        tip: "Pour la Carte Bleue UE au Luxembourg, l'employeur est dispensé du certificat d'attente ADEM.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Visa D, déclaration d'arrivée communale et carte biométrique",
        description:
          "Sous 3 jours ouvrés après l'arrivée, déclarez votre résidence à la commune et passez la visite médicale obligatoire.",
        tip: "Les cartes bleues UE ouvrent rapidement le droit au regroupement familial et à la mobilité au sein de l'UE.",
        estimatedDays: 21,
      },
    ],
    faq: [
      {
        question: "Pourquoi viser la Carte Bleue UE plutôt qu'un permis salarié standard au Luxembourg ?",
        answer:
          "La Carte Bleue UE évite le délai de carence du marché du travail ADEM et délivre un titre plus souple pour votre famille et votre mobilité européenne.",
      },
    ],
    seoTitle: "Carte Bleue UE Luxembourg 2026 : Démarches Guichet.lu et Emplois",
    seoDescription:
      "Procédure officielle pour travailler au Luxembourg en 2026 : Carte Bleue UE, autorisation temporaire, taxes et emplois finance/IT.",
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];
