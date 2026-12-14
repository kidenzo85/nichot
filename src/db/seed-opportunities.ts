import type { OpportunityRecord } from "@/types/domain";

const NOW_ISO = new Date().toISOString();

export const INITIAL_OPPORTUNITIES: OpportunityRecord[] = [
  // =========================================================================
  // 1. ÉTUDES À L'ÉTRANGER (4 corridors clés)
  // =========================================================================
  {
    id: "opp-etudes-canada",
    slug: "etudes-canada-permis-caq",
    externalId: null,
    countrySlug: "canada",
    category: "etudes",
    status: "ouvert",
    title: "Études au Canada : Permis d'Études IRCC & CAQ Québec",
    titleEn: "Study in Canada: IRCC Study Permit & Quebec CAQ",
    shortSummary:
      "Inscris-toi dans un collège ou une université reconnue (EED), travaille jusqu'à 24 h/semaine pendant tes cours et obtiens un permis post-diplôme (PTPD) jusqu'à 3 ans.",
    shortSummaryEn:
      "Enroll at a Designated Learning Institution (DLI), work up to 24 hours/week during studies, and transition to a Post-Graduation Work Permit (PGWP) up to 3 years.",
    fundingOrBudgetLabel: "150 $ CA permis + 132 $ CA CAQ + preuve de vie (20 635 $ CA/an hors Québec)",
    fundingOrBudgetLabelEn: "CAD $150 study permit + CAD $132 CAQ + living funds (CAD $20,635/yr outside QC)",
    estimatedCostEur: 190,
    intakeWindowLabel: "Rentrées Janvier, Mai et Septembre (dossier 4 mois avant)",
    intakeWindowLabelEn: "January, May, and September intakes (apply 4 months ahead)",
    processingTimeLabel: "6 à 12 semaines après biométrie",
    processingTimeLabelEn: "6 to 12 weeks after biometrics",
    eligibilityCriteria: [
      "Lettre d'acceptation officielle d'un établissement d'enseignement désigné (EED).",
      "Lettre d'attestation provinciale (LAP) ou CAQ si tu étudies au Québec.",
      "Preuve de ressources financières pour la 1re année de scolarité et les frais de subsistance.",
    ],
    eligibilityCriteriaEn: [
      "Official Letter of Acceptance from a Canadian Designated Learning Institution (DLI).",
      "Provincial Attestation Letter (PAL) or Quebec CAQ before federal filing.",
      "Proof of financial support covering first-year tuition plus living expenses.",
    ],
    requiredDocuments: [
      "Passeport valide couvrant la durée des études",
      "Lettre d'acceptation EED et reçu d'acompte scolarité",
      "LAP ou CAQ (Québec)",
      "Relevés bancaires ou prise en charge certifiée du garant",
      "Lettre d'explication (projet d'études clair)",
    ],
    requiredDocumentsEn: [
      "Valid passport covering study duration",
      "DLI Letter of Acceptance and tuition deposit receipt",
      "PAL or Quebec CAQ approval",
      "Bank statements or sponsor financial support affidavit",
      "Study Plan letter explaining career goals",
    ],
    arrivalSupportNote:
      "À l'arrivée : retire ton permis d'études papier au comptoir immigration de l'aéroport, ouvre un compte bancaire étudiant et demande ton NAS (Numéro d'Assurance Sociale) pour travailler légalement.",
    arrivalSupportNoteEn:
      "On arrival: collect your paper Study Permit at airport immigration, open a student bank account, and obtain your SIN (Social Insurance Number) to work legally.",
    steps: [
      {
        stepNumber: 1,
        title: "Obtenir l'admission dans un établissement EED et demander le CAQ / LAP",
        description:
          "Postule directement sur le site de l'université ou du cégep vérifié sur la liste EED d'IRCC, puis lance le CAQ (Québec) ou la LAP provinciale dès réception de l'offre.",
        tip: "Vérifie avant de payer que le programme donne bien droit au Permis de Travail Post-Diplôme (PTPD).",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Rassembler les preuves financières et rédiger le projet d'études",
        description:
          "Présente des relevés bancaires propres des 4 derniers mois et une lettre expliquant le lien logique entre ton diplôme, tes études au Canada et ton projet professionnel.",
        tip: "Évite les dépôts bancaires soudains non justifiés juste avant le dépôt.",
        estimatedDays: 14,
        templateTitle: "Plan type de lettre de projet d'études IRCC",
        templateContent:
          "Objet : Lettre d'explication - Demande de permis d'études\n\nMonsieur / Madame l'Agent(e) d'immigration,\n\nAdmis(e) en [Nom du programme] à [Nom de l'établissement EED] pour la session de [Mois/Année], je souhaite expliquer la cohérence de mon projet académique et les moyens financiers disponibles pour couvrir l'ensemble de ma scolarité et de mon séjour.",
      },
      {
        stepNumber: 3,
        title: "Déposer sur le portail IRCC et passer la biométrie (CRDV / VFS)",
        description:
          "Soumets ton dossier en ligne, règle les frais de 150 $ CA + 85 $ CA de biométrie, puis effectue la visite médicale si demandée.",
        tip: "Prévois au moins 12 semaines avant la date de rentrée pour éviter tout report.",
        estimatedDays: 45,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Secure DLI admission and Provincial Attestation (PAL / CAQ)",
        description:
          "Apply directly to a verified Designated Learning Institution on IRCC's official list, then request your PAL or Quebec CAQ.",
        tip: "Confirm your chosen program remains eligible for a Post-Graduation Work Permit (PGWP).",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Prepare clean financial proof and Study Plan letter",
        description:
          "Compile 4 months of traceable bank statements and write a clear Study Plan linking your background, chosen degree, and post-study career path.",
        tip: "Explain any large recent bank deposits with official proof of origin.",
        estimatedDays: 14,
      },
      {
        stepNumber: 3,
        title: "File online via IRCC and complete biometrics at VFS",
        description:
          "Submit your digital file, pay CAD $150 + CAD $85 biometrics, and complete medical checks when requested.",
        tip: "Apply at least 12 weeks prior to term start.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Combien d'heures peut-on travailler avec un permis d'études au Canada ?",
        answer:
          "Pendant les sessions scolaires régulières, la règle fédérale autorise jusqu'à 24 heures par semaine hors campus, et à temps plein pendant les vacances officielles.",
      },
      {
        question: "Le permis d'études permet-il de rester travailler après le diplôme ?",
        answer:
          "Oui, les diplômés de programmes admissibles obtiennent un Permis de Travail Post-Diplôme (PTPD) ouvert de 1 à 3 ans, qui facilite ensuite la résidence permanente.",
      },
    ],
    faqEn: [
      {
        question: "How many hours can international students work in Canada?",
        answer:
          "Eligible full-time students may work up to 24 hours per week off-campus during academic terms and full-time during scheduled breaks.",
      },
      {
        question: "Can I stay and work in Canada after graduating?",
        answer:
          "Yes, graduates from eligible DLI programs qualify for an open Post-Graduation Work Permit (PGWP) valid up to 3 years.",
      },
    ],
    officialUrl: "https://www.canada.ca/fr/immigration-refugies-citoyennete/services/etudier-canada.html",
    sourceName: "IRCC Canada Officiel",
    seoTitle: "Études au Canada 2026 : Permis d'Études IRCC, CAQ et Coûts",
    seoTitleEn: "Study in Canada 2026 | IRCC Study Permit, PAL & Proof of Funds",
    seoDescription:
      "Guide officiel pour étudier au Canada en 2026 : admission EED, CAQ ou LAP, preuve financière 20 635 $ CA, travail 24h/semaine et PTPD.",
    seoDescriptionEn:
      "Official 2026 Canada Study Permit guide: DLI acceptance, PAL/CAQ rules, CAD $20,635 living funds, 24h work rights and PGWP pathway.",
    isFeatured: true,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-etudes-france",
    slug: "etudes-france-campus-france",
    externalId: null,
    countrySlug: "france",
    category: "etudes",
    status: "ouvert",
    title: "Études en France : Campus France & Visa Étudiant VLS-TS",
    titleEn: "Study in France: Campus France & VLS-TS Student Visa",
    shortSummary:
      "Accède aux universités publiques françaises et grandes écoles via Études en France, avec droit au travail (964 h/an) et visa recherche d'emploi RECE après le Master.",
    shortSummaryEn:
      "Apply to French public universities and schools via Campus France, work up to 964 hours/year while studying, and get a post-Master job-seeker permit.",
    fundingOrBudgetLabel: "99 € visa (50 € tarif réduit Campus France) + 615 €/mois de ressources",
    fundingOrBudgetLabelEn: "€99 visa (€50 Campus France reduced fee) + €615/month living proof",
    estimatedCostEur: 99,
    intakeWindowLabel: "Campagne Campus France Octobre à Mars pour rentrée Septembre",
    intakeWindowLabelEn: "Campus France campaign October to March for September intake",
    processingTimeLabel: "3 à 6 semaines après entretien pédagogique",
    processingTimeLabelEn: "3 to 6 weeks after Campus France interview",
    eligibilityCriteria: [
      "Admission acceptée via la plateforme Études en France ou Parcoursup / Mon Master.",
      "Justificatif de ressources d'au moins 615 € par mois (ou attestation de bourse).",
      "Attestation d'hébergement pour les 3 premiers mois en France.",
    ],
    eligibilityCriteriaEn: [
      "Confirmed admission through Etudes en France, Parcoursup, or Mon Master.",
      "Proof of financial resources of at least €615/month (or scholarship letter).",
      "Accommodation booking or host attestation for the first 3 months.",
    ],
    requiredDocuments: [
      "Accord préalable d'inscription (attestation d'admission)",
      "Attestation de virement irrévocable (AVI) ou prise en charge bancaire",
      "Test de langue TCF / DELF B2 (si requis par la formation)",
      "Justificatif de logement (CROUS, résidence étudiante ou attestation d'accueil)",
    ],
    requiredDocumentsEn: [
      "Official university admission letter",
      "Blocked bank transfer certificate (AVI) or sponsor income proof",
      "French language proof (TCF / DELF B2) if taught in French",
      "Housing confirmation (CROUS, student residence, or host booking)",
    ],
    arrivalSupportNote:
      "À l'arrivée : valide ton VLS-TS en ligne sur l'ANEF sous 3 mois (50 € timbre), ouvre un compte bancaire, inscris-toi à la sécurité sociale étudiante gratuite et demande l'aide au logement CAF.",
    arrivalSupportNoteEn:
      "On arrival: validate your VLS-TS online via ANEF within 3 months (€50 fee), open a French bank account, register for free student health cover, and apply for CAF housing aid.",
    steps: [
      {
        stepNumber: 1,
        title: "Créer le dossier Études en France et choisir 3 à 7 formations",
        description:
          "Saisis tes relevés de notes et passe l'entretien Campus France dans ton pays de résidence.",
        tip: "Mets en avant la continuité entre tes notes passées et la licence ou le master visé.",
        estimatedDays: 45,
      },
      {
        stepNumber: 2,
        title: "Sécuriser l'attestation financière (AVI) et le logement",
        description:
          "Prépare l'AVI (615 €/mois sur 12 mois) ou le dossier complet du garant et réserve un logement CROUS ou étudiant.",
        tip: "Certaines universités délivrent des exonérations partielles des frais différenciés : vérifie dès l'admission.",
        estimatedDays: 20,
      },
      {
        stepNumber: 3,
        title: "Déposer la demande de visa sur France-Visas et TLS / VFS",
        description:
          "Complète le formulaire France-Visas après validation Campus France et dépose les originaux au centre consulaire.",
        tip: "Les étudiants boursiers ou passés par Campus France bénéficient du tarif visa réduit.",
        estimatedDays: 21,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Submit your Etudes en France file and complete the interview",
        description:
          "Upload academic transcripts and attend your Campus France academic interview.",
        tip: "Explain clearly how the target French degree aligns with your career trajectory.",
        estimatedDays: 45,
      },
      {
        stepNumber: 2,
        title: "Arrange €615/month financial proof and initial housing",
        description:
          "Obtain an irrevocable transfer certificate (AVI) or guarantor proof and book student accommodation.",
        tip: "Check whether your public university grants partial tuition fee waivers.",
        estimatedDays: 20,
      },
      {
        stepNumber: 3,
        title: "File on France-Visas and attend TLScontact / VFS biometrics",
        description:
          "Submit your passport and Campus France approval certificate to obtain your VLS-TS visa.",
        tip: "Validate your VLS-TS online within 90 days of landing in France.",
        estimatedDays: 21,
      },
    ],
    faq: [
      {
        question: "Peut-on rester en France après un Master avec un visa étudiant ?",
        answer:
          "Oui. Après un Master ou équivalent en France, tu peux demander la carte Recherche d'emploi / Création d'entreprise (RECE) valable 12 mois pour trouver un emploi qualifié.",
      },
    ],
    faqEn: [
      {
        question: "Can Master's graduates stay in France to look for a job?",
        answer:
          "Yes. Graduates from a French Master's program qualify for the 12-month RECE job-seeker / business creation permit.",
      },
    ],
    officialUrl: "https://www.campusfrance.org/fr",
    sourceName: "Campus France & France-Visas",
    seoTitle: "Études en France 2026 : Campus France, AVI et Visa VLS-TS",
    seoTitleEn: "Study in France 2026 | Campus France, Living Funds & VLS-TS",
    seoDescription:
      "Étapes officielles pour étudier en France : calendrier Campus France, montant AVI 615 €/mois, logement CROUS, validation ANEF et visa RECE.",
    seoDescriptionEn:
      "Official guide to studying in France in 2026: Campus France timeline, €615/month living proof, VLS-TS validation, and post-Master work options.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-etudes-allemagne",
    slug: "etudes-allemagne-visa-etudiant",
    externalId: null,
    countrySlug: "allemagne",
    category: "etudes",
    status: "ouvert",
    title: "Études en Allemagne : Universités Publiques Sans Frais & Visa",
    titleEn: "Study in Germany: Tuition-Free Public Universities & Visa",
    shortSummary:
      "Étudie en anglais ou en allemand dans des universités publiques à frais quasi nuls (150 à 350 €/semestre), travaille 140 jours/an et profite de 18 mois post-diplôme pour trouver un emploi.",
    shortSummaryEn:
      "Study in English or German at public universities with €150-350 semester contributions, work 140 full days/year, and receive an 18-month post-study job-seeker permit.",
    fundingOrBudgetLabel: "75 € visa + compte bloqué (11 904 €/an) · Scolarité publique ~300 €/semestre",
    fundingOrBudgetLabelEn: "€75 visa + €11,904/yr blocked account · Public tuition ~€300/semester",
    estimatedCostEur: 75,
    intakeWindowLabel: "Hiver (clôture Juillet) & Été (clôture Janvier) via Uni-Assist",
    intakeWindowLabelEn: "Winter (deadline July) & Summer (deadline January) via Uni-Assist",
    processingTimeLabel: "4 à 10 semaines",
    processingTimeLabelEn: "4 to 10 weeks",
    eligibilityCriteria: [
      "Lettre d'admission (Zulassungsbescheid) ou inscription Studienkolleg / cours de langue préparatoire.",
      "Compte bloqué (Sperrkonto) de 11 904 € (992 €/mois) ou prise en charge officielle.",
      "Preuve de niveau linguistique (Anglais B2/C1 ou Allemand TestDaF/DSH).",
    ],
    eligibilityCriteriaEn: [
      "University admission letter (Zulassungsbescheid) or conditional Studienkolleg acceptance.",
      "Blocked account (Sperrkonto) holding €11,904/year (€992/month) or official sponsor pledge.",
      "Language certificate matching program language (English B2/IELTS or German).",
    ],
    requiredDocuments: [
      "Zulassungsbescheid universitaire",
      "Confirmation de compte bloqué (Expatrio, Fintiba ou Coracle)",
      "Assurance santé étudiante allemande (TK / AOK)",
      "Diplômes traduits et vérifiés via Anabin / Uni-Assist",
    ],
    requiredDocumentsEn: [
      "Official Zulassungsbescheid admission notice",
      "Blocked account confirmation (Sperrkonto)",
      "German statutory/incoming student health insurance",
      "Certified degree transcripts verified via Uni-Assist / Anabin",
    ],
    arrivalSupportNote:
      "À l'arrivée : effectue l'Anmeldung (enregistrement de domicile en mairie) dans les 14 jours, active ton compte bancaire courant pour débloquer tes mensualités de 992 € et retire ta carte de séjour étudiante.",
    arrivalSupportNoteEn:
      "On arrival: register your address (Anmeldung) within 14 days, activate your German current account to unlock €992/month payouts, and apply for your student residence card.",
    steps: [
      {
        stepNumber: 1,
        title: "Vérifier l'éligibilité sur DAAD / Anabin et candidater via Uni-Assist",
        description:
          "Sélectionne des Masters ou Bachelors publics enseignés en anglais ou allemand sur daad.de et soumets tes diplômes.",
        tip: "De nombreux Masters allemands en informatique, ingénierie et finance sont 100 % en anglais et sans frais de scolarité.",
        estimatedDays: 35,
      },
      {
        stepNumber: 2,
        title: "Ouvrir le compte bloqué (Sperrkonto) et souscrire l'assurance santé",
        description:
          "Dépose les fonds sur un prestataire agréé et récupère l'attestation officielle pour l'ambassade.",
        tip: "Les frais de visa étudiant ne sont que de 75 € directement à l'ambassade ou sur digital.diplo.de.",
        estimatedDays: 14,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Shortlist public programs on DAAD and apply via Uni-Assist",
        description:
          "Filter English- or German-taught degrees on daad.de and submit verified school/university records.",
        tip: "Most German public universities charge zero tuition even for international students (outside Baden-Wurttemberg).",
        estimatedDays: 35,
      },
      {
        stepNumber: 2,
        title: "Open your Sperrkonto blocked account and apply for the visa",
        description:
          "Fund your €11,904 blocked account, activate student health insurance, and book your consular slot.",
        tip: "After graduating, you automatically qualify for an 18-month residence permit to seek skilled work.",
        estimatedDays: 14,
      },
    ],
    faq: [
      {
        question: "Les études sont-elles vraiment gratuites en Allemagne pour les étrangers ?",
        answer:
          "Oui dans la quasi-totalité des universités publiques allemandes (seule une contribution semestrielle de 150 à 350 € incluant souvent les transports locaux est demandée).",
      },
    ],
    faqEn: [
      {
        question: "Are German public universities tuition-free for international students?",
        answer:
          "Yes, in nearly all German federal states public universities charge only a €150-350 semester fee that typically includes local transit.",
      },
    ],
    officialUrl: "https://www.make-it-in-germany.com/fr/etudes-formation/etudier-en-allemagne",
    sourceName: "Make it in Germany & DAAD",
    seoTitle: "Études Allemagne 2026 : Universités Sans Frais & Compte Bloqué",
    seoTitleEn: "Study in Germany 2026 | Tuition-Free Degrees & Blocked Account",
    seoDescription:
      "Comment étudier en Allemagne presque gratuitement : candidatures Uni-Assist, compte bloqué 11 904 €, travail étudiant 140 jours et permis 18 mois.",
    seoDescriptionEn:
      "Guide to tuition-free public universities in Germany: DAAD search, €11,904 blocked account, 140-day work allowance, and 18-month post-study visa.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-etudes-chine",
    slug: "etudes-chine-visa-x1-universites",
    externalId: null,
    countrySlug: "chine",
    category: "etudes",
    status: "ouvert",
    title: "Études Supérieures en Chine : Programmes Anglais/Chinois (Visa X1)",
    titleEn: "Study in China: English & Mandarin University Degrees (X1 Visa)",
    shortSummary:
      "Intègre les campus internationaux de Pékin, Shanghai, Hangzhou ou Wuhan en génie, médecine, commerce ou informatique avec frais modérés et dortoir universitaire.",
    shortSummaryEn:
      "Join international degree programs in Beijing, Shanghai, Hangzhou, or Wuhan across engineering, medicine, business, or IT with affordable campus dorms.",
    fundingOrBudgetLabel: "90 € à 160 € visa X1 · Scolarité moyenne 2 200 € à 4 500 €/an (dortoir inclus souvent)",
    fundingOrBudgetLabelEn: "€90-160 X1 visa · Average tuition €2,200-4,500/yr (campus housing often included)",
    estimatedCostEur: 140,
    intakeWindowLabel: "Rentrée Septembre (clôture Mai-Juin) et Février (clôture Décembre)",
    intakeWindowLabelEn: "September intake (deadline May-June) and March intake (deadline Dec)",
    processingTimeLabel: "2 à 4 semaines après réception JW201/JW202",
    processingTimeLabelEn: "2 to 4 weeks after receiving JW201/JW202",
    eligibilityCriteria: [
      "Lettre d'admission universitaire et formulaire officiel JW201 ou JW202.",
      "Diplôme du baccalauréat ou licence légalisé et casier judiciaire vierge.",
      "Visite médicale standard chinoise (Foreigner Physical Examination Form).",
    ],
    eligibilityCriteriaEn: [
      "University Admission Notice plus official JW201 or JW202 visa form.",
      "Notarized/apostilled high school or bachelor diploma and clean police record.",
      "Completed Foreigner Physical Examination Form.",
    ],
    requiredDocuments: [
      "Passeport valide 12+ mois",
      "Lettre d'admission originale + formulaire JW202 / JW201",
      "Formulaire d'examen médical étranger + analyses sanguines",
      "Casier judiciaire et relevés de notes",
    ],
    requiredDocumentsEn: [
      "Passport valid 12+ months",
      "Original Admission Notice + JW202 / JW201 form",
      "Foreigner Physical Examination report",
      "Police clearance and academic transcripts",
    ],
    arrivalSupportNote:
      "À l'arrivée : enregistre ton lieu de résidence au poste de police sous 24h (fait par le dortoir du campus), active Alipay/WeChat Pay avec passeport, prends une carte SIM locale et convertis ton Visa X1 en titre de séjour sous 30 jours.",
    arrivalSupportNoteEn:
      "On arrival: register accommodation within 24h (handled by campus dorms), link your foreign card to Alipay/WeChat Pay, get a local SIM, and convert your X1 Visa into a Residence Permit within 30 days.",
    steps: [
      {
        stepNumber: 1,
        title: "Postuler sur le portail de l'université chinoise (CUCAS / Campus)",
        description:
          "Choisis un programme enseigné en anglais ou une année de langue chinoise (HSK) puis reçois l'Admission Notice et le JW202.",
        tip: "De nombreuses universités proposent des bourses provinciales ou présidentielles couvrant 50 % à 100 % des frais dès l'admission.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Passer la visite médicale et retirer le Visa X1",
        description:
          "Remplis le formulaire médical chinois puis dépose le dossier au Centre de Visas Chinois (VisaForChina).",
        tip: "Vérifie si l'université demande l'apostille de ton diplôme avant l'envoi.",
        estimatedDays: 15,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Apply directly to a Chinese university and receive JW202",
        description:
          "Select an English-taught degree or Chinese language year and wait for your official Admission Notice and JW202.",
        tip: "Ask the admissions office about Provincial and University President scholarships.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Complete the medical form and collect your X1 Visa",
        description:
          "Submit your medical check, JW202, and passport at the Chinese Visa Application Center.",
        tip: "Convert your X1 entry visa into a student residence permit within 30 days of arrival.",
        estimatedDays: 15,
      },
    ],
    faq: [
      {
        question: "Faut-il déjà parler chinois pour étudier en Chine ?",
        answer:
          "Non. Plus de 200 universités chinoises proposent des Licences, Masters et Doctorats entièrement enseignés en anglais, ou incluent une première année de mandarin.",
      },
    ],
    faqEn: [
      {
        question: "Do I need to speak Mandarin before applying to study in China?",
        answer:
          "No. Over 200 Chinese universities offer full degree tracks taught in English or include a preparatory Mandarin year.",
      },
    ],
    officialUrl: "https://www.campuschina.org/",
    sourceName: "Campus China (CSC)",
    seoTitle: "Études en Chine 2026 : Visa X1, JW202 et Universités en Anglais",
    seoTitleEn: "Study in China 2026 | X1 Visa, JW202 & English Degrees",
    seoDescription:
      "Guide complet pour étudier en Chine : admission universitaire, formulaire JW202, visite médicale, Visa X1, Alipay et bourses locales.",
    seoDescriptionEn:
      "Complete guide to studying in China in 2026: English-taught universities, JW202 form, X1 visa checklist, campus dorms, and residence permit.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },

  // =========================================================================
  // 2. BOURSES D'ÉTUDES INTERNATIONALES (4 programmes majeurs)
  // =========================================================================
  {
    id: "opp-bourse-chine-csc",
    slug: "bourse-gouvernementale-chine-csc",
    externalId: null,
    countrySlug: "chine",
    category: "bourse",
    status: "selectif",
    title: "Bourse Gouvernementale Chinoise (CSC) 100 % Financée",
    titleEn: "Chinese Government Scholarship (CSC) Fully Funded",
    shortSummary:
      "Bourse complète du gouvernement chinois couvrant 100 % des frais de scolarité, le logement sur campus, l'assurance santé et une allocation mensuelle de 2 500 à 3 500 RMB.",
    shortSummaryEn:
      "Full Chinese government award covering 100% tuition fees, free campus housing, health insurance, and a monthly stipend of 2,500 to 3,500 RMB.",
    fundingOrBudgetLabel: "100 % financée + bourse de vie 320 € à 450 €/mois",
    fundingOrBudgetLabelEn: "100% tuition + housing + €320-450/month living stipend",
    estimatedCostEur: 80,
    intakeWindowLabel: "Ouverture annuelle Janvier à Mars (résultats Juin-Juillet)",
    intakeWindowLabelEn: "Annual window January to March (decisions June-July)",
    processingTimeLabel: "3 à 5 mois de sélection",
    processingTimeLabelEn: "3 to 5 months review",
    eligibilityCriteria: [
      "Nationalité non chinoise et bonne santé physique.",
      "Licence (moins de 35 ans pour Master) ou Master (moins de 40 ans pour Doctorat).",
      "Bon dossier académique + lettre de pré-acceptation d'un professeur (fortement recommandée).",
    ],
    eligibilityCriteriaEn: [
      "Non-Chinese citizen in good health.",
      "Bachelor's under 35 (Master's track) or Master's under 40 (PhD track).",
      "Strong academic GPA plus professor pre-acceptance letter (strongly boosts selection).",
    ],
    requiredDocuments: [
      "Formulaire de candidature en ligne sur CampusChina (Type A ou Type B)",
      "Diplômes notariés et relevés de notes traduits en anglais ou chinois",
      "Deux lettres de recommandation de professeurs",
      "Plan d'études ou projet de recherche (800+ mots)",
      "Casier judiciaire et formulaire médical étranger",
    ],
    requiredDocumentsEn: [
      "CampusChina online application (Type A Embassy or Type B University)",
      "Notarized degree certificates & transcripts in English or Chinese",
      "Two academic recommendation letters",
      "Study Plan / Research Proposal (800+ words)",
      "Police clearance and Foreigner Physical Examination Form",
    ],
    arrivalSupportNote:
      "À l'arrivée : l'université d'accueil assure généralement le transfert aéroport pour les boursiers CSC, attribue la chambre gratuite sur campus et active la carte bancaire mensuelle pour recevoir la bourse.",
    arrivalSupportNoteEn:
      "On arrival: host universities usually coordinate CSC scholar pickup, assign free campus housing, and set up the local bank card for monthly stipend deposits.",
    steps: [
      {
        stepNumber: 1,
        title: "Contacter des professeurs chinois pour obtenir une lettre de pré-acceptation",
        description:
          "Identifie 3 universités habilitées CSC (Type B) et écris directement aux directeurs de laboratoire avec ton CV et projet de recherche.",
        tip: "Une lettre de pré-acceptation jointe au dossier multiplie nettement les chances de décrocher le Type B.",
        estimatedDays: 25,
        templateTitle: "E-mail de demande de pré-acceptation professeur CSC",
        templateContent:
          "Subject: Prospective Master/PhD Student for CSC Scholarship - [Your Field]\n\nDear Professor [Last Name],\n\nI am writing to express my strong interest in pursuing my graduate research under your supervision at [University Name] through the Chinese Government Scholarship (CSC). Attached are my CV, academic transcripts, and brief research proposal.",
      },
      {
        stepNumber: 2,
        title: "Déposer sur le portail CampusChina (Type A Ambassade + Type B Université)",
        description:
          "Remplis le dossier officiel sur studyinchina.csc.edu.cn sans payer d'intermédiaire : la candidature CSC Type A/B est gratuite sur le portail officiel.",
        tip: "Tu peux postuler via ton ambassade (Type A) et directement via deux universités (Type B).",
        estimatedDays: 14,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Contact professors for a CSC Pre-Acceptance Letter",
        description:
          "Shortlist CSC-designated universities and email faculty advisors with your CV and concise research plan.",
        tip: "Attaching a faculty pre-acceptance letter substantially boosts Type B approval odds.",
        estimatedDays: 25,
      },
      {
        stepNumber: 2,
        title: "Submit Type A (Embassy) and Type B (University) files on CampusChina",
        description:
          "Complete your official online application on studyinchina.csc.edu.cn directly without middlemen.",
        tip: "Official CSC portals charge zero brokerage fees; only some universities charge a small application review fee.",
        estimatedDays: 14,
      },
    ],
    faq: [
      {
        question: "Quelle est la différence entre la bourse CSC Type A et Type B ?",
        answer:
          "Le Type A passe par l'ambassade de Chine dans ton pays d'origine (quotas bilatéraux). Le Type B permet de candidater directement auprès des universités chinoises habilitées.",
      },
    ],
    faqEn: [
      {
        question: "What is the difference between CSC Type A and Type B scholarships?",
        answer:
          "Type A is nominated via the Chinese Embassy in your home country, while Type B is applied to directly through designated Chinese universities.",
      },
    ],
    officialUrl: "https://www.campuschina.org/scholarships/index.html",
    sourceName: "China Scholarship Council (CSC)",
    seoTitle: "Bourse Chine CSC 2026 : Conditions, Montant et Candidature",
    seoTitleEn: "China CSC Scholarship 2026 | Full Funding, Stipend & Apply",
    seoDescription:
      "Comment obtenir la bourse CSC en Chine (100 % scolarité, dortoir et 3 000 RMB/mois) : calendrier Type A/B et modèle de lettre professeur.",
    seoDescriptionEn:
      "How to win the 2026 Chinese Government Scholarship (CSC): 100% tuition, free dorms, monthly stipend, and Type A/B application steps.",
    isFeatured: true,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-bourse-france-eiffel",
    slug: "bourse-france-excellence-eiffel",
    externalId: null,
    countrySlug: "france",
    category: "bourse",
    status: "selectif",
    title: "Bourse France Excellence Eiffel & Bourses Gouvernementales",
    titleEn: "France Excellence Eiffel Scholarship & Government Awards",
    shortSummary:
      "Programme prestigieux du ministère français des Affaires étrangères offrant 1 181 €/mois (Master) ou 1 800 €/mois (Doctorat), billet d'avion aller-retour et mutuelle.",
    shortSummaryEn:
      "Flagship French Ministry scholarship providing €1,181/month (Master's) or €1,800/month (PhD), round-trip airfare, and full health coverage.",
    fundingOrBudgetLabel: "1 181 €/mois (Master) à 1 800 €/mois (Doctorat) + billet A/R",
    fundingOrBudgetLabelEn: "€1,181/month (Master) to €1,800/month (PhD) + round-trip flight",
    estimatedCostEur: 0,
    intakeWindowLabel: "Sélection universités Octobre à Janvier (résultats Avril)",
    intakeWindowLabelEn: "University nomination October to January (results April)",
    processingTimeLabel: "3 à 4 mois",
    processingTimeLabelEn: "3 to 4 months",
    eligibilityCriteria: [
      "Âge maximum : 27 ans (Master) ou 32 ans (Doctorat) lors de la campagne.",
      "Être présenté par un établissement d'enseignement supérieur français (pas de candidature directe isolée).",
      "Excellence académique dans les sciences, ingénierie, économie, gestion ou droit/sciences politiques.",
    ],
    eligibilityCriteriaEn: [
      "Age limit: up to 27 (Master's) or 32 (PhD) during the selection round.",
      "Must be nominated by a French university (no direct individual application to Campus France).",
      "Strong academic record across STEM, economics, management, or law/policy.",
    ],
    requiredDocuments: [
      "CV académique et lettre de motivation ciblée",
      "Relevés de notes des 3 dernières années et classement de promotion",
      "Projet professionnel expliqué en français ou anglais",
      "Preuve de maîtrise linguistique",
    ],
    requiredDocumentsEn: [
      "Academic CV and tailored motivation letter",
      "Last 3 years of transcripts and class rank certificate",
      "Career impact statement in French or English",
      "Language proficiency proof",
    ],
    arrivalSupportNote:
      "À l'arrivée : Campus France gère l'accueil, la réservation prioritaire de logement étudiant, la couverture maladie et l'exonération des frais d'inscription nationaux.",
    arrivalSupportNoteEn:
      "On arrival: Campus France coordinates airport welcome, priority housing, health insurance, and national university fee waivers.",
    steps: [
      {
        stepNumber: 1,
        title: "Contacter le service des Relations Internationales des universités françaises",
        description:
          "Chaque université fixe sa date limite interne (souvent novembre-décembre) pour sélectionner les candidats qu'elle présentera à Campus France.",
        tip: "Vise simultanément les bourses d'ambassade France Excellence de ton pays pour multiplier tes chances.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Préparer le dossier avec le responsable de Master ou laboratoire",
        description:
          "Transmets ton projet professionnel chiffré démontrant ton impact futur dans ton secteur.",
        tip: "L'obtention de la bourse Eiffel dispense de justificatif financier AVI lors de la demande de visa.",
        estimatedDays: 20,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Apply to French universities' internal Eiffel nomination desks",
        description:
          "Universities screen candidates between October and December before submitting nominations to Campus France.",
        tip: "Also check your local French Embassy France Excellence scholarship calls.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Finalize career plan and accept Campus France visa fast-track",
        description:
          "Winners receive an official scholarship certificate that waives personal living-fund requirements for the visa.",
        tip: "Highlight leadership and measurable project impact in your nomination letter.",
        estimatedDays: 20,
      },
    ],
    faq: [
      {
        question: "Puis-je envoyer ma candidature Eiffel directement à Campus France ?",
        answer:
          "Non, seules les universités et écoles françaises peuvent déposer le dossier auprès de Campus France. Tu dois d'abord convaincre l'établissement choisi.",
      },
    ],
    faqEn: [
      {
        question: "Can I submit an Eiffel scholarship application directly to Campus France?",
        answer:
          "No. Only French higher education institutions can nominate candidates, so you must first apply through the university's international office.",
      },
    ],
    officialUrl: "https://www.campusfrance.org/fr/le-programme-de-bourses-france-excellence-eiffel",
    sourceName: "Campus France Officiel",
    seoTitle: "Bourse Eiffel France 2026 : Montant 1 181 €, Dates et Étapes",
    seoTitleEn: "France Eiffel Scholarship 2026 | €1,181 Stipend & Nomination",
    seoDescription:
      "Tout savoir sur la bourse France Excellence Eiffel : allocation 1 181 à 1 800 €/mois, critères d'âge, calendrier universités et dispense AVI.",
    seoDescriptionEn:
      "Guide to the 2026 France Excellence Eiffel Scholarship: €1,181-1,800/month stipend, university nomination deadlines, and visa fee exemption.",
    isFeatured: true,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-bourse-allemagne-daad",
    slug: "bourse-allemagne-daad-epos",
    externalId: null,
    countrySlug: "allemagne",
    category: "bourse",
    status: "selectif",
    title: "Bourses DAAD Allemagne (EPOS & Master / Doctorat)",
    titleEn: "Germany DAAD Scholarships (EPOS Master's & PhD Grants)",
    shortSummary:
      "Financement complet de l'Office Allemand d'Échanges Universitaires : 992 €/mois en Master ou 1 300 €/mois en Doctorat, billet d'avion, assurance et zéro frais de compte bloqué.",
    shortSummaryEn:
      "Full DAAD German Academic Exchange award offering €992/month (Master's) or €1,300/month (PhD), airfare, health cover, and zero blocked-account requirement.",
    fundingOrBudgetLabel: "992 € à 1 300 €/mois + billet A/R + assurance (dispense compte bloqué)",
    fundingOrBudgetLabelEn: "€992-1,300/month + flights + insurance (waives blocked account)",
    estimatedCostEur: 0,
    intakeWindowLabel: "Appels annuels Août à Novembre selon filière EPOS",
    intakeWindowLabelEn: "Annual intakes August to November depending on EPOS track",
    processingTimeLabel: "3 à 5 mois",
    processingTimeLabelEn: "3 to 5 months",
    eligibilityCriteria: [
      "Diplôme de Licence obtenu depuis moins de 6 ans avec résultats supérieurs à la moyenne.",
      "Pour la filière EPOS : au moins 2 ans d'expérience professionnelle pertinente après la Licence.",
      "Preuve de niveau d'anglais (IELTS 6.0-6.5 / TOEFL) ou allemand selon le cursus.",
    ],
    eligibilityCriteriaEn: [
      "Bachelor's degree completed within the past 6 years with above-average grades.",
      "For EPOS track: at least 2 years of relevant post-graduation work experience.",
      "English (IELTS 6.0-6.5 / TOEFL) or German proficiency matching program language.",
    ],
    requiredDocuments: [
      "Formulaire officiel DAAD signé",
      "CV Europass / Lebenslauf complet",
      "Lettre de motivation professionnelle (1 à 2 pages)",
      "Attestations de travail (2 ans minimum pour EPOS) et lettres de recommandation",
    ],
    requiredDocumentsEn: [
      "Signed official DAAD application form",
      "Reverse-chronological Lebenslauf / Europass CV",
      "Motivation letter explaining development impact",
      "Employer reference letters (2+ years for EPOS) & academic references",
    ],
    arrivalSupportNote:
      "À l'arrivée : l'attestation de bourse DAAD dispense intégralement du dépôt de 11 904 € sur compte bloqué à l'ambassade et donne accès au logement universitaire Studentenwerk.",
    arrivalSupportNoteEn:
      "On arrival: your DAAD award letter completely waives the €11,904 blocked account requirement at the embassy and grants priority Studentenwerk dorm placement.",
    steps: [
      {
        stepNumber: 1,
        title: "Choisir jusqu'à 3 programmes sur la liste officielle DAAD EPOS",
        description:
          "Vise les Masters en développement durable, santé publique, ingénierie, informatique ou économie enseignés en anglais.",
        tip: "En filière EPOS, tu envoies ton dossier directement à l'université allemande qui sélectionne pour le DAAD.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Préparer les attestations de 2 ans d'expérience et lettre d'impact",
        description:
          "Démontre le lien concret entre ton emploi actuel, le Master DAAD et les besoins de ton pays ou secteur.",
        tip: "Utilise notre modèle Lebenslauf dans Studio CV pour un CV conforme aux attentes allemandes.",
        estimatedDays: 14,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Select up to 3 programs from the official DAAD EPOS booklet",
        description:
          "Target English-taught Master's degrees in engineering, public health, IT, or development economics.",
        tip: "EPOS applications go directly to the host German university.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Document 2 years of work experience and development impact",
        description:
          "Submit employer reference letters and a crisp motivation letter tailored to your career goals.",
        tip: "Use the Nichot Lebenslauf template in Resume Studio to meet German formatting expectations.",
        estimatedDays: 14,
      },
    ],
    faq: [
      {
        question: "Un boursier DAAD doit-il ouvrir un compte bloqué de 11 904 € ?",
        answer:
          "Non. La lettre officielle d'attribution du DAAD prouve ta prise en charge mensuelle et remplace totalement le compte bloqué.",
      },
    ],
    faqEn: [
      {
        question: "Do DAAD scholarship winners still need a €11,904 blocked account?",
        answer:
          "No. The official DAAD Award Letter acts as full financial proof and waives the blocked account requirement completely.",
      },
    ],
    officialUrl: "https://www.daad.de/en/studying-in-germany/scholarships/",
    sourceName: "DAAD Officiel",
    seoTitle: "Bourse DAAD Allemagne 2026 : 992 €/mois & Dispense Compte Bloqué",
    seoTitleEn: "DAAD Germany 2026 | €992/mo Stipend & Blocked Account Waiver",
    seoDescription:
      "Postuler aux bourses DAAD et EPOS en Allemagne : allocation 992 à 1 300 €/mois, zéro compte bloqué, programmes en anglais et calendrier.",
    seoDescriptionEn:
      "Apply for 2026 DAAD & EPOS scholarships in Germany: €992-1,300 monthly stipend, blocked account exemption, English programs, and deadlines.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-bourse-uk-chevening",
    slug: "bourse-royaume-uni-chevening-commonwealth",
    externalId: null,
    countrySlug: "royaume-uni",
    category: "bourse",
    status: "selectif",
    title: "Bourses Chevening & Commonwealth (Royaume-Uni : 100 % Financées)",
    titleEn: "UK Chevening & Commonwealth Scholarships (100% Funded)",
    shortSummary:
      "Finance intégralement un Master d'un an au Royaume-Uni : frais de scolarité complets, allocation mensuelle de vie, billet d'avion A/R et frais de visa britannique pris en charge.",
    shortSummaryEn:
      "Fully funded 1-year UK Master's degree covering full tuition, monthly living allowance, round-trip flights, and UK visa fees.",
    fundingOrBudgetLabel: "100 % financée (scolarité + ~1 350 £/mois + avion + visa)",
    fundingOrBudgetLabelEn: "100% funded (tuition + ~£1,350/mo stipend + flights + visa)",
    estimatedCostEur: 0,
    intakeWindowLabel: "Campagne annuelle Août à Novembre pour rentrée Septembre suivante",
    intakeWindowLabelEn: "Annual window August to November for the following September",
    processingTimeLabel: "5 à 7 mois (entretiens ambassade inclus)",
    processingTimeLabelEn: "5 to 7 months (including embassy interviews)",
    eligibilityCriteria: [
      "Citoyen d'un pays éligible Chevening ou Commonwealth.",
      "Licence / Bachelor + minimum 2 ans (2 800 heures) d'expérience professionnelle.",
      "Détenir une offre inconditionnelle d'un Master britannique parmi 3 choix.",
    ],
    eligibilityCriteriaEn: [
      "Citizen of an eligible Chevening or Commonwealth country.",
      "Undergraduate degree plus at least 2 years (2,800 hours) of work experience.",
      "Receive an unconditional offer for an eligible 1-year UK Master's degree.",
    ],
    requiredDocuments: [
      "4 essais Chevening (Leadership, Networking, Study in UK, Career Plan)",
      "Diplôme et relevés universitaires",
      "Deux références professionnelles / académiques",
      "Offres d'admission dans 3 universités britanniques",
    ],
    requiredDocumentsEn: [
      "Four Chevening essays (Leadership, Networking, Studying in UK, Career Plan)",
      "University degree and official transcripts",
      "Two reference letters",
      "Admission offers from 3 eligible UK universities",
    ],
    arrivalSupportNote:
      "À l'arrivée : accueil officiel du réseau Chevening / British Council, carte bancaire britannique facilitée via lettre universitaire et accès au système de santé NHS couvert.",
    arrivalSupportNoteEn:
      "On arrival: Chevening / British Council welcome orientation, fast-track UK bank letter, and NHS healthcare coverage included.",
    steps: [
      {
        stepNumber: 1,
        title: "Rédiger les 4 essais structurés (méthode STAR) et choisir 3 Masters",
        description:
          "Soumets ta candidature gratuite sur chevening.org entre août et début novembre en détaillant des réalisations concrètes.",
        tip: "N'attends pas l'admission universitaire pour déposer Chevening : les 3 candidatures universitaires peuvent se faire en parallèle.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Préparer l'entretien à l'ambassade et finaliser le Student Visa",
        description:
          "Les boursiers sélectionnés obtiennent le remboursement ou la prise en charge directe des frais de visa et IHS.",
        tip: "Vérifie aussi les bourses Commonwealth Shared Scholarships pour les pays membres du Commonwealth (ex: Cameroun, Gabon, Rwanda).",
        estimatedDays: 60,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Draft 4 STAR-format essays and pick 3 UK Master's courses",
        description:
          "Submit directly on chevening.org between August and November with zero application fees.",
        tip: "Apply to your 3 UK universities in parallel rather than waiting for offer letters first.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Complete embassy panel interview and funded UK Student Visa",
        description:
          "Selected scholars receive direct visa fee coverage and CAS sponsorship.",
        tip: "Also review Commonwealth Shared Scholarships if your country is a Commonwealth member.",
        estimatedDays: 60,
      },
    ],
    faq: [
      {
        question: "Les candidats francophones peuvent-ils postuler à Chevening ou Commonwealth ?",
        answer:
          "Oui, tous les pays éligibles (dont le Cameroun, le Gabon, le Sénégal, la Côte d'Ivoire, la RDC et le Bénin pour Chevening) peuvent postuler à condition de valider l'anglais demandé par l'université.",
      },
    ],
    faqEn: [
      {
        question: "Do Chevening and Commonwealth cover flight and UK visa costs?",
        answer:
          "Yes, both awards include full tuition, return economy airfare, visa and IHS charges, plus a monthly living allowance.",
      },
    ],
    officialUrl: "https://www.chevening.org/scholarships/",
    sourceName: "GOV.UK & Chevening",
    seoTitle: "Bourse Chevening & Commonwealth 2026 : Master 100 % Financé UK",
    seoTitleEn: "UK Chevening & Commonwealth Scholarships 2026 | Full Funding",
    seoDescription:
      "Guide complet bourses Chevening et Commonwealth au Royaume-Uni : 2 ans d'expérience requis, 4 essais STAR, billet d'avion, visa et allocation.",
    seoDescriptionEn:
      "How to apply for 2026 Chevening & Commonwealth UK scholarships: 2,800 work hours rule, 4 essays, tuition, flights, and visa coverage.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },

  // =========================================================================
  // 3. VISAS VISITEUR & PROSPECTION / INSTALLATION (4 corridors clés)
  // =========================================================================
  {
    id: "opp-visiteur-emirats-dubai",
    slug: "visa-visiteur-dubai-emirats-30-60-jours",
    externalId: null,
    countrySlug: "emirats",
    category: "visiteur",
    status: "ouvert",
    title: "Visa Visiteur Dubaï / Émirats (30 ou 60 jours) : Prospection & Installation",
    titleEn: "Dubai / UAE Visitor Visa (30 or 60 Days): Visit & Job Search",
    shortSummary:
      "Entre rapidement aux Émirats avec un e-Visa visiteur (30 ou 60 jours) pour visiter Dubaï, passer des entretiens sur place et convertir légalement ton statut en visa de travail dès l'embauche.",
    shortSummaryEn:
      "Enter the UAE quickly with a 30- or 60-day e-Visa to explore Dubai, attend in-person interviews, and legally convert to an employer-paid Employment Visa upon hiring.",
    fundingOrBudgetLabel: "90 € à 190 € e-Visa officiel + billet A/R + budget logement 1er mois",
    fundingOrBudgetLabelEn: "€90-190 official e-Visa + return ticket + 1st-month housing budget",
    estimatedCostEur: 145,
    intakeWindowLabel: "Ouvert toute l'année (délivrance e-Visa en 48h à 72h)",
    intakeWindowLabelEn: "Open year-round (e-Visa issued in 48h to 72h)",
    processingTimeLabel: "2 à 5 jours ouvrés",
    processingTimeLabelEn: "2 to 5 business days",
    eligibilityCriteria: [
      "Passeport valide au moins 6 mois à la date d'entrée aux Émirats.",
      "Billet d'avion aller-retour et réservation d'hébergement (ou attestation d'accueil).",
      "Pour passer d'un visa visiteur à un contrat de travail : signature d'une offre avec entreprise émiratie qui finance le changement de statut.",
    ],
    eligibilityCriteriaEn: [
      "Passport valid for at least 6 months upon UAE arrival.",
      "Confirmed return flight ticket and hotel or host booking.",
      "To switch to employment: sign an offer with a UAE company that processes your legal status change.",
    ],
    requiredDocuments: [
      "Scan couleur du passeport et photo d'identité fond blanc",
      "Billet aller-retour (modifiable recommandé)",
      "Réservation d'hôtel ou adresse de résidence à Dubaï / Abou Dabi",
      "Diplôme déjà légalisé/attesté avant départ (si recherche d'emploi qualifié)",
    ],
    requiredDocumentsEn: [
      "Color passport scan and white-background photo",
      "Return air ticket (flexible date recommended)",
      "Hotel booking or UAE host address",
      "Pre-attested degree certificate if job-hunting for skilled titles",
    ],
    arrivalSupportNote:
      "Accueil & installation sur place : à l'aéroport de Dubaï, récupère ta carte SIM touristique gratuite (Du/Etisalat) au contrôle passeport, utilise la ligne rouge du métro ou Careem vers Deira/Al Rigga/Business Bay pour un logement abordable, et garde ton CV format Émirats prêt dès le jour 2.",
    arrivalSupportNoteEn:
      "On-ground arrival checklist: collect your free tourist SIM at Dubai passport control, take the Dubai Metro Red Line or Careem to affordable districts, and start distributing your UAE-standard CV from day 2.",
    steps: [
      {
        stepNumber: 1,
        title: "Faire attester son diplôme avant de quitter son pays",
        description:
          "Si tu comptes profiter du séjour pour passer des entretiens qualifiés, fais légaliser ton diplôme (Affaires étrangères + Ambassade ÉAU) avant de prendre l'avion : cela coûte beaucoup moins cher et évite les blocages sur place.",
        tip: "Ne paie jamais un intermédiaire non vérifié 1 500 € pour un simple visa visiteur : passe par les compagnies aériennes (Emirates, Flydubai, Etihad) ou le portail officiel ICP.",
        estimatedDays: 10,
      },
      {
        stepNumber: 2,
        title: "Demander l'e-Visa 60 jours via compagnie aérienne ou portail ICP",
        description:
          "Privilégie le visa 60 jours plutôt que 30 jours si tu veux prospecter sereinement en personne sans stress d'expiration.",
        tip: "Prévois un budget logement en colocation ou résidence mensuelle (1 500 à 2 500 AED/mois) avant d'atterrir.",
        estimatedDays: 4,
      },
      {
        stepNumber: 3,
        title: "Passer ses entretiens sur place et convertir légalement le statut",
        description:
          "Une fois l'offre signée, l'employeur émet l'Entry Permit et effectue le 'Change of Status' légalement sur place sans que tu aies à quitter les Émirats.",
        tip: "Ne commence jamais à travailler avant l'émission officielle de ton Work Permit / Entry Permit employeur.",
        estimatedDays: 20,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Attest your university degree before flying to Dubai",
        description:
          "Complete Foreign Affairs and UAE Embassy attestation at home before departure if you plan to attend skilled job interviews.",
        tip: "Book your 60-day e-Visa directly via Emirates, Etihad, Flydubai, or official ICP channels to avoid inflated agency markups.",
        estimatedDays: 10,
      },
      {
        stepNumber: 2,
        title: "Secure your 60-day e-Visa and budget initial monthly housing",
        description:
          "Choose 60 days over 30 days for realistic in-person networking, and reserve flexible monthly accommodation.",
        tip: "Prepare your UAE-format CV in Nichot Resume Studio before landing.",
        estimatedDays: 4,
      },
      {
        stepNumber: 3,
        title: "Interview locally and let the employer process Change of Status",
        description:
          "Once hired, the UAE company covers your Entry Permit, medical test, and Emirates ID conversion legally.",
        tip: "Never begin paid work while still on visitor status; wait for your employer's official Work Permit.",
        estimatedDays: 20,
      },
    ],
    faq: [
      {
        question: "Peut-on convertir un visa visiteur Dubaï en visa de travail sur place ?",
        answer:
          "Oui. Lorsqu'une entreprise aux Émirats t'embauche légalement, elle émet une autorisation de travail et réalise le changement de statut (Change of Status) directement aux Émirats.",
      },
      {
        question: "Combien coûte réellement un visa visiteur Dubaï de 60 jours ?",
        answer:
          "Via les canaux officiels (compagnies aériennes Émirats ou portail ICP), un visa visiteur de 30 à 60 jours coûte environ 90 € à 190 € (60 000 à 125 000 FCFA), hors billet d'avion.",
      },
    ],
    faqEn: [
      {
        question: "Can a Dubai visitor visa be converted to a work visa inside the UAE?",
        answer:
          "Yes. Once a UAE employer hires you, they legally sponsor an Employment Entry Permit and process an in-country Change of Status.",
      },
      {
        question: "What is the real cost of a 60-day Dubai tourist/visitor visa?",
        answer:
          "Through official airline or ICP channels, a 30- to 60-day e-Visa typically costs €90 to €190 excluding airfare.",
      },
    ],
    officialUrl: "https://icp.gov.ae/en/services/",
    sourceName: "ICP UAE & GDRFA Dubai",
    seoTitle: "Visa Visiteur Dubaï 2026 : Prix, Prospection & Travail",
    seoTitleEn: "Dubai Visitor Visa 2026 (30-60 Days) | Cost & Job Search Rules",
    seoDescription:
      "Comment voyager à Dubaï avec un visa visiteur 60 jours (90 à 190 €), préparer son accueil sur place et convertir légalement vers un contrat travail.",
    seoDescriptionEn:
      "Official guide to the 2026 UAE 30/60-day visitor e-Visa: real fees, Dubai arrival checklist, and legal conversion to an employer-sponsored visa.",
    isFeatured: true,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-visiteur-canada",
    slug: "visa-visiteur-canada-vrt-prospection",
    externalId: null,
    countrySlug: "canada",
    category: "visiteur",
    status: "ouvert",
    title: "Visa Visiteur Canada (VRT) : Visite, Famille & Découverte",
    titleEn: "Canada Visitor Visa (TRV): Tourism, Family & Exploration",
    shortSummary:
      "Visa de résident temporaire (souvent valable jusqu'à 10 ans ou expiration du passeport) pour visiter le Canada, assister à des événements ou explorer le marché avant un projet long terme.",
    shortSummaryEn:
      "Temporary Resident Visa (valid up to 10 years or passport expiry) for visiting family, exploring Canadian cities, or attending networking events.",
    fundingOrBudgetLabel: "100 $ CA frais de visa + 85 $ CA biométrie (~125 € total)",
    fundingOrBudgetLabelEn: "CAD $100 visa fee + CAD $85 biometrics (~€125 total)",
    estimatedCostEur: 125,
    intakeWindowLabel: "Ouvert toute l'année (dépôt en ligne IRCC)",
    intakeWindowLabelEn: "Open year-round (IRCC online portal)",
    processingTimeLabel: "3 à 10 semaines selon pays de dépôt",
    processingTimeLabelEn: "3 to 10 weeks depending on visa office",
    eligibilityCriteria: [
      "Preuve solide d'attaches dans le pays de résidence (emploi stable, entreprise, biens, famille).",
      "Ressources financières suffisantes pour la durée du séjour prévu (10 à 21 jours recommandés).",
      "Itinéraire clair, réservations cohérentes ou lettre d'invitation d'un proche au Canada.",
    ],
    eligibilityCriteriaEn: [
      "Strong proof of ties to home country (active employment, business, property, family).",
      "Sufficient funds covering a realistic stay (10 to 21 days recommended for first visit).",
      "Clear travel itinerary or invitation letter from a resident host in Canada.",
    ],
    requiredDocuments: [
      "Passeport valide + historique de voyages précédents (si existant)",
      "Attestation de travail + 3 derniers bulletins de paie + ordre de congé",
      "Relevés bancaires des 4 à 6 derniers mois",
      "Lettre d'invitation (si hébergé) ou réservations d'hôtel",
    ],
    requiredDocumentsEn: [
      "Valid passport and prior travel history",
      "Employment letter, 3 recent payslips, and approved leave letter",
      "4 to 6 months of bank statements",
      "Invitation letter from Canadian host or confirmed hotel bookings",
    ],
    arrivalSupportNote:
      "À l'arrivée : réponds brièvement et avec exactitude à l'agent ASFC (motif, durée exacte, adresse de séjour). Tu peux visiter des salons professionnels ou rencontrer des employeurs, mais tout travail exige un permis dédié.",
    arrivalSupportNoteEn:
      "On arrival: answer CBSA border questions concisely with exact dates and stay address. Attending meetings is permitted, while paid work requires a separate Work Permit.",
    steps: [
      {
        stepNumber: 1,
        title: "Préparer les preuves d'attaches et l'itinéraire réaliste",
        description:
          "Un séjour court et réaliste (10 à 21 jours) accompagné d'un congé annuel signé par l'employeur rassure fortement les agents IRCC.",
        tip: "Ne demande pas un séjour de 4 mois dès ta première demande : cela fragilise le dossier financier.",
        estimatedDays: 10,
      },
      {
        stepNumber: 2,
        title: "Soumettre sur le portail IRCC et passer les empreintes CRDV",
        description:
          "Crée ton dossier en ligne, joins ta lettre explicative claire et prends rendez-vous au centre CRDV/VFS pour la biométrie (valable 10 ans).",
        tip: "Les empreintes biométriques payées une fois restent valables 10 ans pour toute demande ultérieure.",
        estimatedDays: 30,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Compile strong home-tie proof and a 2-week itinerary",
        description:
          "Submit signed employer leave, payslips, and a realistic 10 to 21 day travel schedule.",
        tip: "Avoid requesting multi-month stays on a first visitor application.",
        estimatedDays: 10,
      },
      {
        stepNumber: 2,
        title: "Apply via IRCC Portal and complete VFS biometrics",
        description:
          "Upload your supporting bundle online and visit VFS for biometrics (valid for 10 years).",
        tip: "Explain any previous visa refusals transparently with updated evidence.",
        estimatedDays: 30,
      },
    ],
    faq: [
      {
        question: "Puis-je chercher un emploi au Canada avec un visa visiteur ?",
        answer:
          "Tu peux découvrir les villes, participer à des salons et passer des entretiens sur place. En revanche, tu ne peux pas travailler sans obtenir un permis de travail officiel approuvé.",
      },
    ],
    faqEn: [
      {
        question: "Can I attend job interviews in Canada on a visitor visa?",
        answer:
          "Yes, attending interviews and exploring cities is allowed, though you must hold an approved Work Permit before starting any employment.",
      },
    ],
    officialUrl: "https://www.canada.ca/fr/immigration-refugies-citoyennete/services/visiter-canada.html",
    sourceName: "IRCC Canada Officiel",
    seoTitle: "Visa Visiteur Canada 2026 : Prix 185 $ CA, Pièces et Étapes IRCC",
    seoTitleEn: "Canada Visitor Visa 2026 | TRV Fees, Ties & IRCC Steps",
    seoDescription:
      "Réussir son visa visiteur Canada en 2026 : frais 185 $ CA, preuves d'attaches emploi/banque, lettre d'invitation et conseils passage frontière.",
    seoDescriptionEn:
      "How to get a Canada Visitor Visa (TRV) in 2026: CAD $185 total fee, proof of home ties, realistic itinerary, and biometrics guide.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-visiteur-chine",
    slug: "visa-visiteur-chine-tourisme-l",
    externalId: null,
    countrySlug: "chine",
    category: "visiteur",
    status: "ouvert",
    title: "Visa Visiteur & Découverte Chine (Visa L : Pékin, Shanghai, Canton)",
    titleEn: "China Tourist & Explorer Visa (L Visa: Beijing, Shanghai, Guangzhou)",
    shortSummary:
      "Prépare ton voyage découverte en Chine en autonomie complète : réservation hôtels, vols, visa L au centre VisaForChina et configuration paiement mobile Alipay/WeChat avant le décollage.",
    shortSummaryEn:
      "Plan your independent exploratory trip to China: flight and hotel proof, VisaForChina L-Visa filing, and Alipay/WeChat Pay setup before departure.",
    fundingOrBudgetLabel: "90 € à 160 € frais VisaForChina + billet A/R + hôtels annulables",
    fundingOrBudgetLabelEn: "€90-160 VisaForChina fees + return flight + hotel bookings",
    estimatedCostEur: 130,
    intakeWindowLabel: "Ouvert toute l'année (délai consulaire 4 à 7 jours ouvrés)",
    intakeWindowLabelEn: "Open year-round (4 to 7 business days processing)",
    processingTimeLabel: "1 à 2 semaines au total",
    processingTimeLabelEn: "1 to 2 weeks total",
    eligibilityCriteria: [
      "Passeport valide au moins 6 mois avec 2 pages vierges.",
      "Réservation de vol aller-retour et nuits d'hôtel couvrant le séjour (ou lettre d'invitation).",
      "Preuve de ressources bancaires pour financer le voyage.",
    ],
    eligibilityCriteriaEn: [
      "Passport valid 6+ months with at least 2 blank visa pages.",
      "Round-trip flight booking and hotel reservations (or resident invitation).",
      "Bank statement confirming travel budget.",
    ],
    requiredDocuments: [
      "Formulaire COVA rempli sur visaforchina.cn",
      "Passeport + 1 photo conforme fond blanc",
      "Itinéraire complet hôtels + vols A/R",
      "Relevé bancaire des 3 derniers mois",
    ],
    requiredDocumentsEn: [
      "Completed COVA application form on visaforchina.cn",
      "Passport + white-background visa photo",
      "Confirmed flight and hotel itinerary",
      "Last 3 months bank statement",
    ],
    arrivalSupportNote:
      "Accueil & autonomie sur place : installe et vérifie Alipay (carte Visa/Mastercard internationale liée), eSIM sans blocage internet et application de traduction hors ligne avant le vol ; les espèces ou cartes classiques fonctionnent peu en Chine.",
    arrivalSupportNoteEn:
      "On-ground readiness: verify Alipay with your international Visa/Mastercard, install an international eSIM, and download offline maps/translation before landing.",
    steps: [
      {
        stepNumber: 1,
        title: "Remplir le formulaire COVA et réserver des hôtels annulables",
        description:
          "Remplis le formulaire officiel en ligne sur visaforchina.cn avec les dates exactes de tes réservations d'hôtels.",
        tip: "Note bien le numéro de référence COVA pour imprimer le dossier et prendre rendez-vous.",
        estimatedDays: 5,
      },
      {
        stepNumber: 2,
        title: "Déposer au centre VisaForChina et configurer Alipay avant le vol",
        description:
          "Retire ton passeport sous 4 à 6 jours ouvrés puis lie ta carte bancaire internationale dans Alipay et WeChat.",
        tip: "Les grands hôtels enregistrent automatiquement ton adresse à la police à l'arrivée.",
        estimatedDays: 7,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Complete the COVA form and match hotel dates",
        description:
          "Fill out the online COVA application at visaforchina.cn using matching flight and refundable hotel dates.",
        tip: "Save your COVA confirmation barcode for your center submission.",
        estimatedDays: 5,
      },
      {
        stepNumber: 2,
        title: "Collect your L Visa and activate Alipay before flying",
        description:
          "Pick up your visa within 4 to 6 working days and test Alipay international card linking prior to boarding.",
        tip: "Licensed hotels handle mandatory 24-hour police registration automatically at check-in.",
        estimatedDays: 7,
      },
    ],
    faq: [
      {
        question: "Puis-je partir en Chine sans passer par une agence ou un contact sur place ?",
        answer:
          "Oui, le Visa L (Tourisme) et le Visa M (Affaires) se demandent directement sur visaforchina.cn avec des réservations d'hôtels classiques ou une invitation commerciale.",
      },
    ],
    faqEn: [
      {
        question: "Can I visit China independently without knowing anyone locally?",
        answer:
          "Yes. Independent travelers apply directly via visaforchina.cn with standard hotel bookings for an L Visa or supplier/trade-fair invites for an M Visa.",
      },
    ],
    officialUrl: "https://www.visaforchina.cn/",
    sourceName: "China Visa Application Center",
    seoTitle: "Visa Visiteur Chine 2026 (Visa L) : Prix, COVA et Alipay",
    seoTitleEn: "China Visitor Visa (L) 2026 | COVA Form, Cost & Alipay Setup",
    seoDescription:
      "Organiser son voyage en Chine seul : formulaire COVA sur visaforchina.cn, coût du visa L, hôtels, carte SIM et paiement Alipay à l'arrivée.",
    seoDescriptionEn:
      "Independent China L-Visa guide for 2026: COVA online form, embassy fees, hotel booking checklist, eSIM, and Alipay payment setup.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-visiteur-schengen",
    slug: "visa-visiteur-schengen-france-portugal",
    externalId: null,
    countrySlug: "portugal",
    category: "visiteur",
    status: "ouvert",
    title: "Visa Court Séjour Schengen (Visite & Découverte : Europe 29 pays)",
    titleEn: "Schengen Short-Stay Visitor Visa (Tourism & Visit: 29 Countries)",
    shortSummary:
      "Accède aux 29 pays de l'espace Schengen (France, Portugal, Allemagne, Lituanie...) jusqu'à 90 jours pour tourisme, visite familiale ou repérage avant installation.",
    shortSummaryEn:
      "Travel across all 29 Schengen states (France, Portugal, Germany, Lithuania, etc.) for up to 90 days for tourism, family visits, or exploratory stays.",
    fundingOrBudgetLabel: "90 € frais consulaires officiels + assurance Schengen 30 000 €",
    fundingOrBudgetLabelEn: "€90 official consular visa fee + €30,000 Schengen travel insurance",
    estimatedCostEur: 90,
    intakeWindowLabel: "Ouvert toute l'année (dépôt jusqu'à 6 mois avant le voyage)",
    intakeWindowLabelEn: "Open year-round (apply up to 6 months prior to travel)",
    processingTimeLabel: "15 à 30 jours calendaires",
    processingTimeLabelEn: "15 to 30 calendar days",
    eligibilityCriteria: [
      "Déposer la demande auprès du consulat du pays de destination principale (plus grand nombre de nuits).",
      "Assurance médicale et rapatriement couvrant au minimum 30 000 € dans tout l'espace Schengen.",
      "Preuves de ressources et de retour garanti (emploi, activité commerciale ou études).",
    ],
    eligibilityCriteriaEn: [
      "Apply via the consulate of your main destination (country with most nights).",
      "Travel medical insurance with minimum €30,000 coverage valid across Schengen.",
      "Proof of funds and clear ties guaranteeing return home.",
    ],
    requiredDocuments: [
      "Formulaire officiel Schengen + photo conforme",
      "Réservation billet A/R + hôtels ou attestation d'accueil mairie",
      "Assurance voyage Schengen 30 000 €",
      "Relevés bancaires 3 mois + justificatifs professionnels",
    ],
    requiredDocumentsEn: [
      "Official Schengen application form + compliant photo",
      "Round-trip flight reservation + hotel or municipal host certificate",
      "€30,000 Schengen travel insurance policy",
      "3 months bank statements + employment/business records",
    ],
    arrivalSupportNote:
      "À l'arrivée : conserve dans ton bagage à main la version papier de ton attestation d'hébergement, ton assurance 30 000 € et le justificatif bancaire en cas de contrôle à la frontière Schengen.",
    arrivalSupportNoteEn:
      "On arrival: keep printed copies of your hotel/host confirmation, €30,000 insurance, and return ticket in your carry-on for Schengen border inspection.",
    steps: [
      {
        stepNumber: 1,
        title: "Choisir le pays de dépôt et préparer les preuves d'hébergement",
        description:
          "Identifie le pays où tu passes le plus de nuits et réserve des hôtels annulables ou fais établir une attestation d'accueil.",
        tip: "Respecte scrupuleusement le calendrier de dépôt : 4 à 8 semaines avant le départ.",
        estimatedDays: 10,
      },
      {
        stepNumber: 2,
        title: "Déposer au centre TLS / VFS et suivre la décision",
        description:
          "Règle les 90 € de frais consulaires officiels et passe la biométrie (valable 59 mois pour les demandes suivantes).",
        tip: "Attention : un visa court séjour C ne permet pas de travailler ni de se convertir en titre salarié dans la majorité des pays Schengen (contrairement au visa D Recherche d'Emploi du Portugal).",
        estimatedDays: 20,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Determine main destination consulate and compile ties",
        description:
          "Apply at the consulate of your longest stay with hotel bookings, insurance, and employment proof.",
        tip: "Apply 4 to 8 weeks ahead of departure.",
        estimatedDays: 10,
      },
      {
        stepNumber: 2,
        title: "Submit biometrics at VFS / TLScontact and collect passport",
        description:
          "Pay the €90 Schengen fee and complete fingerprints (reusable for 59 months).",
        tip: "Note: For job-seeking inside Portugal, apply specifically for the 120-day National Job Seeker Visa (D) rather than a C tourist visa.",
        estimatedDays: 20,
      },
    ],
    faq: [
      {
        question: "Quelle différence entre Visa Tourisme Schengen C et Visa Recherche d'Emploi Portugal ?",
        answer:
          "Le visa Schengen C (90 jours) sert au tourisme et aux affaires. Pour chercher légalement un contrat sur place et le convertir en carte de séjour au Portugal, il faut le Visa National de Recherche d'Emploi (120 jours).",
      },
    ],
    faqEn: [
      {
        question: "What is the difference between a Schengen C Visa and Portugal's Job Seeker Visa?",
        answer:
          "A Schengen C visa (90 days) is strictly for tourism or business meetings, while Portugal's 120-day National Job Seeker Visa legally permits signing a contract and converting to residency in Portugal.",
      },
    ],
    officialUrl: "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy_en",
    sourceName: "Commission Européenne & Vistos Portugal",
    seoTitle: "Visa Visiteur Schengen 2026 : Frais 90 €, Pièces et 29 Pays",
    seoTitleEn: "Schengen Visitor Visa 2026 | €90 Fee, Insurance & 29 Countries",
    seoDescription:
      "Préparer son visa court séjour Schengen (France, Portugal, Allemagne) : tarif 90 €, assurance 30 000 €, preuves de retour et contrôle frontière.",
    seoDescriptionEn:
      "Official 2026 Schengen Short-Stay Visa guide: €90 fee, €30,000 insurance rule, home-country tie documents, and border entry checklist.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },

  // =========================================================================
  // 4. VISAS D'AFFAIRES & COMMERCE INTERNATIONAL (4 corridors clés)
  // =========================================================================
  {
    id: "opp-affaires-chine-visa-m",
    slug: "visa-affaires-chine-visa-m-sourcing",
    externalId: null,
    countrySlug: "chine",
    category: "affaires",
    status: "ouvert",
    title: "Visa d'Affaires Chine (Visa M) : Foire de Canton, Yiwu & Sourcing",
    titleEn: "China Business Visa (M Visa): Canton Fair, Yiwu & Sourcing",
    shortSummary:
      "Voyage en Chine pour rencontrer des usines, négocier tes marchandises à Canton ou Yiwu, contrôler la qualité et obtenir des entrées multiples pour tes importations.",
    shortSummaryEn:
      "Travel to China to audit factories, negotiate directly at the Canton Fair or Yiwu markets, and unlock multi-entry business trips for imports.",
    fundingOrBudgetLabel: "90 € à 160 € frais Visa M + invitation fournisseur ou badge Foire de Canton",
    fundingOrBudgetLabelEn: "€90-160 M-Visa fee + supplier invitation or Canton Fair badge",
    estimatedCostEur: 140,
    intakeWindowLabel: "Ouvert toute l'année (pics Foire de Canton : Avril & Octobre)",
    intakeWindowLabelEn: "Open year-round (Canton Fair peaks: April & October)",
    processingTimeLabel: "4 à 7 jours ouvrés",
    processingTimeLabelEn: "4 to 7 business days",
    eligibilityCriteria: [
      "Lettre d'invitation commerciale officielle d'une entreprise chinoise (ou invitation Foire de Canton).",
      "Justificatif d'activité commerciale dans ton pays (registre du commerce / attestation employeur).",
      "Passeport valide 6 mois minimum avec pages vierges.",
    ],
    eligibilityCriteriaEn: [
      "Official Business Invitation Letter from a registered Chinese company or Canton Fair invite.",
      "Proof of business activity or employer mandate in your country.",
      "Passport valid 6+ months with blank visa pages.",
    ],
    requiredDocuments: [
      "Lettre d'invitation Visa M tamponnée (cachet rouge officiel de l'entreprise chinoise)",
      "Copie de la Business License du partenaire chinois (recommandée)",
      "Registre de commerce / Patente ou lettre de mission de ta société",
      "Formulaire COVA + réservations vols et hôtels",
    ],
    requiredDocumentsEn: [
      "Stamped Chinese company M-Visa Invitation Letter (official red seal)",
      "Chinese partner's Business License copy",
      "Your company registration / trade license or employer mission letter",
      "COVA online form + flight and hotel confirmations",
    ],
    arrivalSupportNote:
      "Accueil & terrain sourcing : pré-inscris ton badge acheteur sur cantonfair.org.cn avant le vol (gratuit en ligne, payant sur place), configure Alipay/WeChat Pay et réserve un hôtel proche du métro à Guangzhou (Pazhou) ou Yiwu.",
    arrivalSupportNoteEn:
      "On-ground sourcing checklist: pre-register your buyer badge on cantonfair.org.cn for free before flying, verify Alipay/WeChat Pay, and book metro-connected hotels in Guangzhou or Yiwu.",
    steps: [
      {
        stepNumber: 1,
        title: "Obtenir la lettre d'invitation tamponnée (Fournisseur ou Foire de Canton)",
        description:
          "Demande à ton fournisseur vérifié sur Alibaba/1688 ou directement sur le portail acheteur Canton Fair l'invitation officielle Visa M.",
        tip: "Le tampon rouge rond de la société chinoise et le nom exact de ton passeport sont obligatoires sur l'invitation.",
        estimatedDays: 5,
        templateTitle: "Modèle de demande d'invitation Visa M à un fournisseur chinois",
        templateContent:
          "Subject: Official M-Visa Invitation Letter Request for Factory Visit\n\nDear [Supplier Name],\n\nI plan to visit your factory/showroom in [City] from [Start Date] to [End Date] to inspect samples and finalize our next order. Could you kindly issue an official stamped M-Visa Invitation Letter with your company Business License copy? Passport details attached.",
      },
      {
        stepNumber: 2,
        title: "Déposer sur visaforchina.cn et préparer les paiements sur place",
        description:
          "Soumets l'invitation, ton registre de commerce et le formulaire COVA, puis retire ton Visa M en 4 à 6 jours ouvrés.",
        tip: "Après 1 ou 2 visas M réussis, tu peux demander un Visa M entrées multiples valable 1 à 2 ans.",
        estimatedDays: 7,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Request a stamped M-Visa Invitation Letter or Canton Fair invite",
        description:
          "Ask your verified Chinese manufacturer or register on cantonfair.org.cn for an official invitation bearing the company's red seal.",
        tip: "Ensure your passport number and exact dates appear on the invitation letter.",
        estimatedDays: 5,
      },
      {
        stepNumber: 2,
        title: "File COVA on visaforchina.cn and activate mobile payments",
        description:
          "Submit your business registration and invitation at the visa center and collect your passport within 1 week.",
        tip: "Pre-register your Canton Fair buyer badge online before landing to skip airport/venue queues.",
        estimatedDays: 7,
      },
    ],
    faq: [
      {
        question: "Comment obtenir l'invitation Visa M si je ne connais aucun fournisseur ?",
        answer:
          "Inscris-toi gratuitement comme acheteur international sur le site officiel de la Foire de Canton (cantonfair.org.cn) pour télécharger une invitation officielle d'affaires, ou contacte des usines vérifiées avant ton voyage.",
      },
    ],
    faqEn: [
      {
        question: "How do I get a China M-Visa invitation without prior supplier contacts?",
        answer:
          "Register as an overseas buyer on cantonfair.org.cn to generate an official trade fair invitation, or request one from verified manufacturers you plan to audit.",
      },
    ],
    officialUrl: "https://www.visaforchina.cn/",
    sourceName: "VisaForChina & Canton Fair",
    seoTitle: "Visa Affaires Chine (M) 2026 : Foire de Canton & Sourcing",
    seoTitleEn: "China Business Visa (M) 2026 | Canton Fair Invite & Sourcing",
    seoDescription:
      "Obtenir le Visa M affaires Chine seul : lettre d'invitation fournisseur tamponnée, Foire de Canton, registre commerce et paiement Alipay.",
    seoDescriptionEn:
      "Official China M-Visa guide for 2026: stamped invitation letter template, Canton Fair buyer badge, COVA filing, and factory sourcing checklist.",
    isFeatured: true,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-affaires-emirats",
    slug: "visa-affaires-creation-dubai-emirats",
    externalId: null,
    countrySlug: "emirats",
    category: "affaires",
    status: "ouvert",
    title: "Visa Affaires, Freelance & Création d'Entreprise Dubaï (Émirats)",
    titleEn: "Dubai / UAE Business, Freelance & Company Formation Visa",
    shortSummary:
      "Participe aux salons internationaux de Dubaï (GITEX, Gulfood), développe ton activité commerciale ou lance une société Free Zone / permis Freelance avec résidence 2 ans et 0 % d'impôt.",
    shortSummaryEn:
      "Attend Dubai trade expos (GITEX, Gulfood), build B2B partnerships, or launch a UAE Free Zone company / Freelance permit with 2-year residency and 0% income tax.",
    fundingOrBudgetLabel: "90 € à 190 € prospection · Pack Freelance / Free Zone dès 1 900 € à 3 500 €",
    fundingOrBudgetLabelEn: "€90-190 business visit · Freelance / Free Zone license from €1,900-3,500",
    estimatedCostEur: 180,
    intakeWindowLabel: "Ouvert toute l'année (salons majeurs Janvier-Mars & Octobre-Novembre)",
    intakeWindowLabelEn: "Open year-round (major trade expos Jan-Mar & Oct-Nov)",
    processingTimeLabel: "3 à 14 jours selon option (visite vs licence Free Zone)",
    processingTimeLabelEn: "3 to 14 days (visit vs Free Zone residency)",
    eligibilityCriteria: [
      "Pour prospection commerciale courte : passeport 6 mois + e-Visa + badge salon ou rendez-vous B2B.",
      "Pour résidence entrepreneur / freelance : enregistrement Free Zone (IFZA, Meydan, SHAMS, RAKEZ) + visa résidence 2 ans.",
      "Absence d'interdiction d'entrée aux Émirats.",
    ],
    eligibilityCriteriaEn: [
      "For short B2B trips: 6-month passport + UAE e-Visa + trade show pass or meeting schedule.",
      "For founder/freelance residency: Free Zone license (IFZA, Meydan, SHAMS, RAKEZ) + 2-year residence visa.",
      "Clean UAE entry clearance.",
    ],
    requiredDocuments: [
      "Passeport valide + photo fond blanc",
      "Badge exposant / visiteur professionnel ou lettre partenaire Émirats (si prospection)",
      "Activité commerciale choisie et justificatif d'adresse (si création Free Zone)",
    ],
    requiredDocumentsEn: [
      "Valid passport + white-background photo",
      "Trade expo pass or UAE partner meeting confirmation (for B2B visit)",
      "Selected business activity and KYC documents (for Free Zone license)",
    ],
    arrivalSupportNote:
      "Accueil & mise en route affaires : privilégie les quartiers Business Bay, Deira ou Al Barsha selon ton budget, prends un forfait data local à l'aéroport et planifie tes rendez-vous Free Zone directement sur les portails officiels gouvernementaux (pas via rabatteurs).",
    arrivalSupportNoteEn:
      "On-ground business setup: stay near metro hubs like Business Bay or Deira, pick up a local data SIM at DXB, and verify Free Zone authorities directly on official UAE portals.",
    steps: [
      {
        stepNumber: 1,
        title: "Prospecter via e-Visa d'affaires ou badge salon (GITEX, Gulfood, Arab Health)",
        description:
          "Teste le marché sur place pendant 30 à 60 jours avant d'engager les frais de création d'entreprise.",
        tip: "Les grands salons de Dubaï permettent parfois des offres hôtels et visas simplifiées via les partenaires officiels.",
        estimatedDays: 7,
      },
      {
        stepNumber: 2,
        title: "Immatriculer ta licence Free Zone ou permis Freelance si tu t'installes",
        description:
          "Compare les zones franches (Dubaï, Sharjah, Ras Al Khaimah) directement sur leurs sites officiels puis finalise l'Emirates ID sur place.",
        tip: "Vérifie toujours les conditions d'ouverture de compte bancaire professionnel (Wio Business, Mashreq NeoBiz) selon ta nationalité et ton activité.",
        estimatedDays: 14,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Explore the market first with a UAE business visitor stay",
        description:
          "Attend major Dubai trade shows and validate clients or suppliers before paying for a company license.",
        tip: "Major expos list official partner visa options directly on their websites.",
        estimatedDays: 7,
      },
      {
        stepNumber: 2,
        title: "Register directly with a licensed UAE Free Zone if relocating",
        description:
          "Compare IFZA, Meydan, SHAMS, or RAKEZ packages directly and complete medical + Emirates ID biometrics in the UAE.",
        tip: "Confirm corporate banking requirements (e.g., Wio Business, Mashreq) before choosing your license package.",
        estimatedDays: 14,
      },
    ],
    faq: [
      {
        question: "Faut-il un parrain émirati pour créer son entreprise à Dubaï ?",
        answer:
          "Non. Depuis les réformes émiraties, les étrangers peuvent détenir 100 % des parts de leur société, que ce soit en Free Zone ou dans la grande majorité des activités Mainland.",
      },
    ],
    faqEn: [
      {
        question: "Do foreign founders need a local Emirati partner in Dubai?",
        answer:
          "No. 100% foreign ownership is permitted across UAE Free Zones and most Mainland commercial/professional activities.",
      },
    ],
    officialUrl: "https://u.ae/en/information-and-services/business",
    sourceName: "UAE Government Portal (u.ae)",
    seoTitle: "Visa Affaires & Entreprise Dubaï 2026 : Salons, Free Zone & Prix",
    seoTitleEn: "Dubai Business Visa & Free Zone Setup 2026 | Costs & Guide",
    seoDescription:
      "Développer son business à Dubaï en 2026 : prospection salons GITEX/Gulfood, licence Free Zone, permis freelance, Emirates ID et 0 % impôt.",
    seoDescriptionEn:
      "2026 guide to Dubai business visits, Free Zone company licenses, freelance permits, corporate banking, and 2-year UAE residency.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-affaires-canada",
    slug: "visa-affaires-canada-visiteur-commercial",
    externalId: null,
    countrySlug: "canada",
    category: "affaires",
    status: "ouvert",
    title: "Visa Visiteur d'Affaires Canada : Contrats, Conférences & Partenariats",
    titleEn: "Canada Business Visitor Visa: Conferences, Contracts & Trade",
    shortSummary:
      "Rends-toi au Canada pour signer des contrats B2B, rencontrer des fournisseurs, suivre une formation client ou assister à un congrès sans permis de travail (séjour sous 6 mois).",
    shortSummaryEn:
      "Visit Canada to sign B2B contracts, attend conferences, inspect equipment, or meet partners without needing an LMIA work permit.",
    fundingOrBudgetLabel: "100 $ CA frais visa + 85 $ CA biométrie (~125 €)",
    fundingOrBudgetLabelEn: "CAD $100 visa fee + CAD $85 biometrics (~€125)",
    estimatedCostEur: 125,
    intakeWindowLabel: "Ouvert toute l'année",
    intakeWindowLabelEn: "Open year-round",
    processingTimeLabel: "3 à 8 semaines",
    processingTimeLabelEn: "3 to 8 weeks",
    eligibilityCriteria: [
      "Source principale de revenus et siège d'activité situés hors du Canada.",
      "Aucune intégration directe au marché du travail canadien pendant la mission.",
      "Lettre d'invitation de l'entreprise canadienne ou inscription officielle à la conférence/salon.",
    ],
    eligibilityCriteriaEn: [
      "Primary business location and source of income remain outside Canada.",
      "No direct entry into the Canadian labor market during the business trip.",
      "Invitation letter from a Canadian business partner or confirmed conference pass.",
    ],
    requiredDocuments: [
      "Lettre d'invitation de l'entreprise ou organisateur au Canada (avec numéro de téléphone 24h)",
      "Statuts d'entreprise / registre du commerce ou lettre de mission employeur",
      "Preuves de fonds de l'entreprise ou du dirigeant",
    ],
    requiredDocumentsEn: [
      "Invitation letter from the Canadian host organization",
      "Company registration documents or employer mission authorization",
      "Corporate or applicant financial proof",
    ],
    arrivalSupportNote:
      "À l'arrivée : présente ta lettre d'invitation commerciale imprimée à la douane canadienne en expliquant clairement que tu restes rémunéré par ton entreprise hors Canada.",
    arrivalSupportNoteEn:
      "On arrival: carry a printed invitation letter at CBSA border control confirming your business meetings and non-Canadian payroll.",
    steps: [
      {
        stepNumber: 1,
        title: "Obtenir la lettre d'invitation commerciale canadienne",
        description:
          "Demande à ton partenaire canadien ou à l'organisateur du salon une lettre précisant dates, programme des réunions et adresse.",
        tip: "Une mission brève (5 à 14 jours) avec agenda précis est traitée plus favorablement.",
        estimatedDays: 7,
      },
      {
        stepNumber: 2,
        title: "Déposer la demande Visiteur d'Affaires sur le portail IRCC",
        description:
          "Sélectionne 'Affaires' comme motif principal dans ton dossier VRT sur ircc.canada.ca.",
        tip: "Ajoute des factures ou contrats récents prouvant la réalité de ton activité commerciale.",
        estimatedDays: 25,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Secure your Canadian Business Invitation Letter",
        description:
          "Obtain an official letter from your Canadian client, supplier, or conference host stating exact dates and agenda.",
        tip: "A focused 5 to 14 day itinerary with scheduled meetings strengthens credibility.",
        estimatedDays: 7,
      },
      {
        stepNumber: 2,
        title: "Submit Business Visitor application via IRCC",
        description:
          "Select 'Business' as purpose of visit and attach company registration and recent trade proof.",
        tip: "Include recent commercial invoices or B2B correspondence.",
        estimatedDays: 25,
      },
    ],
    faq: [
      {
        question: "Un visiteur d'affaires au Canada peut-il signer un contrat pour livrer ensuite ?",
        answer:
          "Oui, négocier et signer des contrats commerciaux ou acheter des équipements canadiens est autorisé sous le statut de visiteur d'affaires.",
      },
    ],
    faqEn: [
      {
        question: "Can a Business Visitor sign commercial contracts in Canada?",
        answer:
          "Yes. Negotiating agreements, buying Canadian goods, and attending trade conferences are permitted without a work permit.",
      },
    ],
    officialUrl: "https://www.canada.ca/fr/immigration-refugies-citoyennete/services/visiter-canada/visiteurs-affaires.html",
    sourceName: "IRCC Canada Officiel",
    seoTitle: "Visa Visiteur d'Affaires Canada 2026 : Conditions & Lettre",
    seoTitleEn: "Canada Business Visitor Visa 2026 | Requirements & Letter",
    seoDescription:
      "Obtenir un visa d'affaires Canada en 2026 : frais 185 $ CA, modèle d'invitation B2B, pièces société et passage frontière ASFC.",
    seoDescriptionEn:
      "How to qualify for a Canada Business Visitor Visa in 2026: CAD $185 fee, invitation checklist, corporate documents, and CBSA border rules.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: "opp-affaires-allemagne",
    slug: "visa-affaires-allemagne-europe-salons",
    externalId: null,
    countrySlug: "allemagne",
    category: "affaires",
    status: "ouvert",
    title: "Visa d'Affaires Allemagne & Europe : Salons Pro & Partenariats",
    titleEn: "Germany & EU Business Visa: Trade Fairs & B2B Partnerships",
    shortSummary:
      "Déplace-toi en Allemagne et dans l'espace Schengen pour les grands salons industriels (Hannover Messe, Automechanika, IFA), l'achat de machines ou des accords commerciaux.",
    shortSummaryEn:
      "Travel to Germany and Schengen Europe for flagship industrial trade shows (Hannover Messe, Automechanika), machinery sourcing, and B2B deals.",
    fundingOrBudgetLabel: "90 € frais visa Schengen Affaires + invitation ou billet salon officiel",
    fundingOrBudgetLabelEn: "€90 Schengen Business fee + partner invite or trade fair pass",
    estimatedCostEur: 90,
    intakeWindowLabel: "Ouvert toute l'année",
    intakeWindowLabelEn: "Open year-round",
    processingTimeLabel: "10 à 20 jours",
    processingTimeLabelEn: "10 to 20 days",
    eligibilityCriteria: [
      "Invitation officielle d'une entreprise allemande/européenne ou billet d'entrée nominatif d'un salon professionnel.",
      "Preuves de solvabilité personnelle ou prise en charge par l'entreprise (Verpflichtungserklärung).",
      "Assurance voyage Schengen couvrant 30 000 €.",
    ],
    eligibilityCriteriaEn: [
      "Official invitation from a German/EU company or registered trade fair admission pass.",
      "Proof of corporate or personal funds covering stay expenses.",
      "€30,000 Schengen travel health insurance.",
    ],
    requiredDocuments: [
      "Lettre d'invitation B2B ou badge officiel Messe (ex: Messe Frankfurt / Hannover)",
      "Registre du commerce / statuts société + relevés bancaires 3 mois",
      "Ordre de mission signé + réservation hôtel et vol A/R",
    ],
    requiredDocumentsEn: [
      "B2B invitation letter or official German trade fair ticket",
      "Company registration + 3 months corporate/personal bank statements",
      "Signed travel mission letter + hotel & round-trip flight reservations",
    ],
    arrivalSupportNote:
      "À l'arrivée : utilise les réseaux ferroviaires DB (ICE / S-Bahn) reliant directement les aéroports de Francfort, Munich ou Hanovre aux parcs des expositions (Messe).",
    arrivalSupportNoteEn:
      "On arrival: use Deutsche Bahn (ICE / S-Bahn) trains connecting Frankfurt, Munich, and Hanover airports directly to trade fair grounds (Messe).",
    steps: [
      {
        stepNumber: 1,
        title: "Acheter le pass salon officiel ou demander l'invitation partenaire",
        description:
          "Les grands parcs des expositions allemands (Messe Frankfurt, Berlin, Munich) délivrent une confirmation utile pour le dossier visa affaires.",
        tip: "Dépose ton dossier 4 à 6 semaines avant le début du salon : les créneaux consulaires partent vite.",
        estimatedDays: 7,
      },
      {
        stepNumber: 2,
        title: "Déposer au guichet Schengen Affaires (TLS / VFS / Consulat)",
        description:
          "Présente ton registre de commerce et l'ordre de mission expliquant l'objectif commercial précis de ton déplacement.",
        tip: "Après plusieurs voyages d'affaires respectés dans les délais, demande un visa affaires multi-entrées 1 à 2 ans.",
        estimatedDays: 15,
      },
    ],
    stepsEn: [
      {
        stepNumber: 1,
        title: "Secure a trade show pass or German corporate invitation",
        description:
          "Official Messe trade show tickets or partner invitations anchor your business visa application.",
        tip: "Book consular appointments 4 to 6 weeks prior to major fairs.",
        estimatedDays: 7,
      },
      {
        stepNumber: 2,
        title: "File at TLS / VFS with business registration and mission order",
        description:
          "Attach corporate bank statements, tax compliance, and hotel reservations for fast 10-20 day review.",
        tip: "Prior compliant Schengen trips help qualify for 1- or 2-year multi-entry business visas.",
        estimatedDays: 15,
      },
    ],
    faq: [
      {
        question: "Puis-je voyager dans d'autres pays d'Europe avec un visa d'affaires Allemagne ?",
        answer:
          "Oui, le visa Schengen affaires délivré par l'Allemagne te permet de circuler dans les 29 pays de l'espace Schengen pendant la durée autorisée.",
      },
    ],
    faqEn: [
      {
        question: "Can I visit suppliers in France or Italy with a German Schengen business visa?",
        answer:
          "Yes, a Schengen business visa allows travel across all 29 Schengen countries during its validity.",
      },
    ],
    officialUrl: "https://digital.diplo.de/",
    sourceName: "Auswärtiges Amt (Allemagne)",
    seoTitle: "Visa Affaires Allemagne 2026 : Salons Messe, Prix & Étapes",
    seoTitleEn: "Germany Business Visa 2026 | Trade Fairs, €90 Fee & Steps",
    seoDescription:
      "Guide complet visa d'affaires Allemagne et Europe : badge salon Messe, invitation partenaire, pièces société, tarif 90 € et multi-entrées.",
    seoDescriptionEn:
      "How to apply for a Germany Schengen Business Visa in 2026: Messe trade show passes, €90 consular fee, corporate docs, and multi-entry rules.",
    isFeatured: false,
    isActive: true,
    syncedAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];
