// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  ALL_COUNTRY_STANDARDS,
  buildTailoredCv,
  CV_PROGRAM_SPECS,
  CV_STANDARD_SPECS,
  CV_TEMPLATES,
  getAvailableTemplatesForContext,
  resolveCountryStandard,
} from "@/lib/cv-engine";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "@/db/seed-countries";
import { INITIAL_JOBS } from "@/db/seed-jobs";

const baseInput = {
  fullName: "Test Candidat",
  email: "test@exemple.com",
  phone: "+237 600000000",
  location: "Douala, Cameroun",
  headline: "Comptable",
  summary: "Professionnel expérimenté avec 5 ans d'expérience en comptabilité.",
  experiences: [
    {
      role: "Comptable",
      company: "Société Test",
      location: "Douala",
      period: "Jan. 2020 - Présent",
      achievements: ["Tenue de la comptabilité générale et suivi des états financiers."],
    },
  ],
  education: [{ degree: "Licence Comptabilité", school: "Université de Douala", year: "2019" }],
  skills: ["Comptabilité", "Fiscalité", "Excel", "Audit"],
  languages: [{ name: "Français", level: "Courant" }],
};

describe("Référentiel CV : 22 pays et 20 programmes", () => {
  it("couvre les 22 pays de la plateforme sans retomber sur Canada", () => {
    expect(ALL_COUNTRY_STANDARDS).toHaveLength(22);
    for (const country of INITIAL_COUNTRIES) {
      expect(CV_STANDARD_SPECS[country.cvStandardCode]).toBeDefined();
      expect(resolveCountryStandard(country.slug)).toBe(country.slug);
      expect(country.cvStandardCode).toBe(country.slug);
    }
  });

  it("définit une règle CV pour chacun des 20 programmes officiels", () => {
    expect(INITIAL_PROGRAMS).toHaveLength(20);
    for (const program of INITIAL_PROGRAMS) {
      const spec = CV_PROGRAM_SPECS[program.slug];
      expect(spec, `Programme sans règle CV : ${program.slug}`).toBeDefined();
      expect(spec.countryStandard).toBe(program.countrySlug);
      expect(CV_TEMPLATES[spec.imposedTemplateId]).toBeDefined();
    }
  });

  it("interdit la photo pour Canada, USA, Royaume-Uni, Irlande, Australie et Nouvelle-Zélande", () => {
    for (const code of ["canada", "usa", "royaume-uni", "irlande", "australie", "nouvelle-zelande"] as const) {
      expect(CV_STANDARD_SPECS[code].photoAllowed).toBe(false);
      const result = buildTailoredCv({
        ...baseInput,
        standardCountry: code,
        photoDataUrl: "data:image/jpeg;base64,AAAA",
      });
      expect(result.effectivePhotoAllowed).toBe(false);
    }
  });

  it("impose le modèle officiel en mode programme et libère le design en mode libre local", () => {
    const canada = getAvailableTemplatesForContext({
      mode: "program",
      standardCountry: "canada",
      programSlug: "canada-entree-express",
    });
    expect(canada.imposed).toBe(true);
    expect(canada.templates.map((t) => t.id)).toEqual(["canadien-ats"]);

    const germany = getAvailableTemplatesForContext({
      mode: "program",
      standardCountry: "allemagne",
      programSlug: "allemagne-chancenkarte",
    });
    expect(germany.templates.map((t) => t.id)).toEqual(["allemagne-lebenslauf"]);

    for (const code of ["cameroun", "gabon", "cote-divoire", "senegal"] as const) {
      const free = getAvailableTemplatesForContext({ mode: "free", standardCountry: code });
      expect(free.imposed).toBe(false);
      expect(free.templates.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("ignore un modèle non autorisé quand le modèle est imposé", () => {
    const result = buildTailoredCv({
      ...baseInput,
      standardCountry: "canada",
      mode: "program",
      targetProgramSlug: "canada-entree-express",
      templateId: "moderne-colonne",
    });
    expect(result.appliedTemplateId).toBe("canadien-ats");
    expect(result.pageSize).toBe("Lettre US");
  });

  it("distingue les années d'expérience d'une mention personnelle d'âge anti-discrimination", () => {
    const clean = buildTailoredCv({
      ...baseInput,
      standardCountry: "canada",
      summary: "Comptable confirmé avec 10 ans d'expérience en gestion financière.",
    });
    const cleanCheck = clean.complianceChecks.find((c) => c.id === "anti-discrimination");
    expect(cleanCheck?.status).toBe("pass");

    const personal = buildTailoredCv({
      ...baseInput,
      standardCountry: "canada",
      summary: "Comptable âgé de 32 ans, célibataire, avec expérience en cabinet.",
    });
    const personalCheck = personal.complianceChecks.find((c) => c.id === "anti-discrimination");
    expect(personalCheck?.status).toBe("warning");
  });
});

describe("Moteur de rédaction : cas réel du comptable camerounais", () => {
  const job = INITIAL_JOBS.find((j) => j.id === "job-cm-comptable-yaounde")!;
  const result = buildTailoredCv({
    standardCountry: "cameroun",
    fullName: "Youmsie Foming Brice Martial",
    email: "fomingmartial@gmail.com",
    phone: "+237 650 813 792",
    location: "Yaoundé, Cameroun",
    headline: "Comptable",
    summary:
      "Professionnel expérimenté avec 10 ans d'expérience dans le déploiement du traitement comptable, la gestio financière et la coordination d'équipes.",
    experiences: [
      {
        role: "Responsable des opérations",
        company: "FIGEC",
        location: "Douala",
        period: "Avril 2014 - août 2017",
        achievements: [
          "Traitement des journées comptable, passations des écritures comptables, responsable de caisse, suivie des flux financiers de l'agence, calcul des salaires commerciaux et personnel de l'agence.",
        ],
      },
      {
        role: "Comptable",
        company: "Sosoprol",
        location: "Yaoundé",
        period: "Novembre 2017 - août 2019",
        achievements: [
          "Suivie des créances clients et dettes fournisseurs, gestion des facturations, traitement des salaires.",
        ],
      },
    ],
    education: [
      {
        degree: "Masters 1 en sciences de gestion option finance-comptabilité",
        school: "Université de Douala",
        year: "2020",
      },
    ],
    skills: [
      "Traitement comptable",
      "écriture et archives",
      "suivi créance et dettes",
      "états financiers",
      "bilan.",
    ],
    languages: [{ name: "Français", level: "Courant" }],
    targetJob: job,
  });

  it("corrige les fautes sans inventer de faits", () => {
    expect(result.optimizedSummary).not.toContain("gestio ");
    expect(result.optimizedSummary.toLowerCase()).toContain("gestion financière");
  });

  it("découpe l'expérience FIGEC en au moins 3 puces propres", () => {
    expect(result.optimizedExperiences[0].achievements.length).toBeGreaterThanOrEqual(3);
    for (const bullet of result.optimizedExperiences[0].achievements) {
      expect(bullet.endsWith(".")).toBe(true);
    }
  });

  it("supprime les formules robotiques et les tirets cadratins", () => {
    const everything = [
      result.optimizedHeadline,
      result.optimizedSummary,
      result.coverLetter,
      ...result.optimizedExperiences.flatMap((e) => e.achievements),
      ...result.prioritizedSkills,
    ].join("\n");
    expect(everything).not.toMatch(/Candidature ciblée/i);
    expect(everything).not.toMatch(/conformité au standard/i);
    expect(result.optimizedSummary).not.toContain("Cabinet Atlantique Conseil");
    expect(everything).not.toContain("\u2014");
  });

  it("nettoie les compétences et propose les mots-clés réellement manquants", () => {
    expect(result.prioritizedSkills).not.toContain("bilan.");
    expect(result.prioritizedSkills.some((s) => s.endsWith("."))).toBe(false);
    expect(result.missingKeywords).toEqual(
      expect.arrayContaining(["SYSCOHADA", "Sage Saari", "DSF"])
    );
  });

  it("conserve le texte brut quand l'amélioration automatique est désactivée", () => {
    const raw = buildTailoredCv({
      ...baseInput,
      standardCountry: "cameroun",
      headline: "Comptable",
      autoOptimize: false,
    });
    expect(raw.optimizedHeadline).toBe("Comptable");
    expect(raw.improvements).toHaveLength(0);
  });
});
