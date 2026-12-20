// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { markdownToBasicHtml } from "@/lib/markdown";
import { buildTailoredCv, CV_STANDARD_SPECS } from "@/lib/cv-engine";
import { ALL_COUNTRY_STANDARDS, CV_STANDARD_SPECS_EN } from "@/lib/cv-standards";
import { COUNTRY_NAME_EN_BY_SLUG } from "@/lib/i18n/data-en";
import { evaluateProgramEligibility } from "@/lib/eligibility";
import { formatPriceFromEur } from "@/lib/currency";
import { INITIAL_BLOG_POSTS } from "@/db/seed-blog";
import { INITIAL_JOBS } from "@/db/seed-jobs";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "@/db/seed-countries";
import { INITIAL_MULTINATIONAL_ALERTS } from "@/db/seed-multinationals";
import { PASSPORT_MOBILITY_PROFILES } from "@/db/seed-passports";
import {
  getProgramPreparationConfig,
  simulateImmigrationCost,
} from "@/lib/cost-simulator";
import {
  VISITOR_COUNTRY_OPTIONS,
  extractIsoFromGeoHeaders,
  getVisitorCountryOption,
  isValidVisitorCountrySlug,
  mapAcceptLanguageToVisitorCountry,
  mapIsoToVisitorCountry,
  mapTimezoneToVisitorCountry,
  prioritizeByVisitorCountry,
} from "@/lib/geo-shared";

describe("Moteur Markdown SEO / AIO / GEO", () => {
  it("compile les titres, tableaux et listes sans laisser de balises brutes ** ou ###", () => {
    const md = `## Titre principal\n\nUn texte **en gras** avec un [lien](https://nichot.vercel.app) et **orphelin.\n\n| Pays | Délai |\n| :--- | :--- |\n| Canada | 6 mois |\n\n- Point 1\n- Point 2`;
    const html = markdownToBasicHtml(md);

    expect(html).toContain("<h2>Titre principal</h2>");
    expect(html).toContain("<strong>en gras</strong>");
    expect(html).toContain("<table><thead>");
    expect(html).toContain("<ul><li>Point 1</li>");
    expect(html).not.toContain("###");
    expect(html).not.toContain("**");
  });

  it("compile les images Markdown ![alt](url) en figures sémantiques avec résolution Blob", () => {
    const md =
      "![Parcours officiel Arrima PSTQ 2026](/images/blog/chart-fr-canada-arrima-quebec.webp)";
    const html = markdownToBasicHtml(md);

    expect(html).toContain("<figure>");
    expect(html).toContain(
      "https://tgoaiadaqrxczn2l.public.blob.vercel-storage.com/blog/chart-fr-canada-arrima-quebec.webp"
    );
    expect(html).toContain("<figcaption>Parcours officiel Arrima PSTQ 2026</figcaption>");
  });

  it("valide que tous les articles du blog respectent le protocole Zéro Trace d'IA", () => {
    const bannedPatterns = [
      "—",
      "plongeons",
      "mosaïque",
      "révolutionnaire",
      "force est de constater",
      "il est crucial",
    ];

    for (const post of INITIAL_BLOG_POSTS) {
      const lower = post.contentMarkdown.toLowerCase();
      for (const word of bannedPatterns) {
        expect(lower).not.toContain(word);
      }
      const html = markdownToBasicHtml(post.contentMarkdown);
      expect(html).not.toContain("**");
      expect(html).not.toContain("## ");
    }
  });
});

describe("Studio CV Multi-Pays & Ciblé Offre", () => {
  it("respecte les règles photo par pays (interdite Canada/USA, autorisée Lituanie/Cameroun)", () => {
    expect(CV_STANDARD_SPECS.canada.photoAllowed).toBe(false);
    expect(CV_STANDARD_SPECS.usa.photoAllowed).toBe(false);
    expect(CV_STANDARD_SPECS.lituanie.photoAllowed).toBe(true);
    expect(CV_STANDARD_SPECS.cameroun.photoAllowed).toBe(true);
  });

  it("priorise les mots-clés de l'offre ciblée et calcule un score ATS élevé", () => {
    const targetJob = INITIAL_JOBS[0]; // Développeur Full-Stack React / Next.js Montréal
    const result = buildTailoredCv({
      standardCountry: "canada",
      fullName: "Samuel Ndongo",
      email: "samuel@exemple.com",
      phone: "+237 690000000",
      location: "Douala",
      headline: "Développeur Full-Stack React / Next.js",
      summary:
        "Développeur expérimenté sur TypeScript, React, Next.js et PostgreSQL avec API REST en production.",
      experiences: [
        {
          role: "Développeur Next.js",
          company: "Tech",
          location: "Douala",
          period: "2022 - 2026",
          achievements: ["Développement API REST et PostgreSQL"],
        },
      ],
      education: [{ degree: "Licence Informatique", school: "UD", year: "2020" }],
      skills: ["Gestion", "TypeScript", "Next.js", "React", "PostgreSQL", "Excel"],
      languages: [{ name: "Français", level: "C1" }],
      targetJob,
    });

    expect(result.atsScore).toBeGreaterThanOrEqual(80);
    expect(result.matchedKeywords).toContain("Next.js");
    expect(result.coverLetter).toContain(targetJob.company);
    expect(result.prioritizedSkills[0]).toMatch(/TypeScript|Next\.js|React|PostgreSQL/);
  });
});

describe("Éligibilité Express & Devises", () => {
  it("calcule un score d'éligibilité cohérent et borné", () => {
    const entreeExpress = INITIAL_PROGRAMS[0];
    const strong = evaluateProgramEligibility(entreeExpress, {
      age: 29,
      experienceYears: 5,
      educationLevel: "master_plus",
      languageLevel: "bilingue",
      hasJobOffer: true,
    });
    const weak = evaluateProgramEligibility(entreeExpress, {
      age: 52,
      experienceYears: 0,
      educationLevel: "secondaire",
      languageLevel: "debutant",
      hasJobOffer: false,
    });

    expect(strong.score).toBeGreaterThan(weak.score);
    expect(strong.verdictLabel).toBe("Très favorable");
  });

  it("formate les tarifs en FCFA et EUR proprement", () => {
    expect(formatPriceFromEur(25, "EUR")).toBe("25 €");
    expect(formatPriceFromEur(25, "XAF")).toContain("FCFA");
  });
});

describe("Simulateur de coûts, Géolocalisation & Nouveaux Modules", () => {
  it("calcule un budget réaliste avec économies face à une agence", () => {
    const program = INITIAL_PROGRAMS[0];
    const soloResult = simulateImmigrationCost(program, {
      familyType: "solo",
      childrenCount: 0,
      departureZone: "afrique_centrale",
      hasLanguageTest: false,
      hasDiplomaEval: false,
      hasJobOffer: false,
      includeFlightAndHousing: true,
    });
    const familyNoOfferResult = simulateImmigrationCost(program, {
      familyType: "famille",
      childrenCount: 2,
      departureZone: "afrique_centrale",
      hasLanguageTest: true,
      hasDiplomaEval: true,
      hasJobOffer: false,
      includeFlightAndHousing: true,
    });
    const familyWithOfferResult = simulateImmigrationCost(program, {
      familyType: "famille",
      childrenCount: 2,
      departureZone: "afrique_centrale",
      hasLanguageTest: true,
      hasDiplomaEval: true,
      hasJobOffer: true,
      includeFlightAndHousing: true,
    });

    expect(soloResult.totalCashRequiredEur).toBeGreaterThan(0);
    expect(soloResult.savingsWithNichotEur).toBeGreaterThan(0);
    expect(soloResult.lineItems.length).toBeGreaterThanOrEqual(3);
    expect(familyNoOfferResult.proofOfFundsEur).toBeGreaterThan(
      soloResult.proofOfFundsEur
    );
    expect(familyWithOfferResult.proofOfFundsEur).toBe(0);
  });

  it("adapte précisément les tests de langue et équivalences diplômes aux règles de chaque programme", () => {
    const noLanguageSlugs = [
      "lituanie-permis-travail-migris",
      "france-passeport-talent",
      "chine-visa-z-permis-travail",
      "russie-specialiste-hqs-vks",
      "portugal-visa-recherche-emploi",
      "emirats-visa-travail-green-visa",
    ];

    for (const slug of noLanguageSlugs) {
      const program = INITIAL_PROGRAMS.find((p) => p.slug === slug);
      expect(program, `Programme manquant: ${slug}`).toBeDefined();
      if (!program) continue;

      const prep = getProgramPreparationConfig(slug);
      expect(prep.languageRequirement).toBe("none");

      const base = simulateImmigrationCost(program, {
        familyType: "solo",
        childrenCount: 0,
        departureZone: "afrique_centrale",
        hasLanguageTest: false,
        hasDiplomaEval: false,
        hasJobOffer: false,
        includeFlightAndHousing: true,
      });
      const toggledLang = simulateImmigrationCost(program, {
        familyType: "solo",
        childrenCount: 0,
        departureZone: "afrique_centrale",
        hasLanguageTest: true,
        hasDiplomaEval: false,
        hasJobOffer: false,
        includeFlightAndHousing: true,
      });

      expect(base.preparationFeesEur).toBe(toggledLang.preparationFeesEur);
      expect(base.lineItems[1].label).not.toMatch(/TEF|IELTS/i);
      expect(base.lineItems[1].label).not.toMatch(/WES|Anabin/i);
    }

    const nz = INITIAL_PROGRAMS.find((p) => p.slug === "nouvelle-zelande-aewv")!;
    const nzResult = simulateImmigrationCost(nz, {
      familyType: "solo",
      childrenCount: 0,
      departureZone: "afrique_centrale",
      hasLanguageTest: false,
      hasDiplomaEval: false,
      hasJobOffer: false,
      includeFlightAndHousing: true,
    });
    expect(nzResult.lineItems[1].label).toContain("IELTS");
    expect(nzResult.lineItems[1].label).not.toMatch(/TEF|WES|Anabin/i);
    expect(nzResult.lineItems[1].amountEur).toBe(340);

    const canadaWork = INITIAL_PROGRAMS.find(
      (p) => p.slug === "canada-contrat-travail-eimt"
    )!;
    const canadaWorkPrep = getProgramPreparationConfig(canadaWork.slug);
    expect(canadaWorkPrep.credentialRequirement).toBe("none");
    const canadaWorkResult = simulateImmigrationCost(canadaWork, {
      familyType: "couple",
      childrenCount: 0,
      departureZone: "afrique_centrale",
      hasLanguageTest: false,
      hasDiplomaEval: false,
      hasJobOffer: true,
      includeFlightAndHousing: true,
    });
    expect(canadaWorkResult.lineItems[1].amountEur).toBe(280);
    expect(canadaWorkResult.lineItems[1].label).not.toContain("WES");

    const germany = INITIAL_PROGRAMS.find((p) => p.slug === "allemagne-chancenkarte")!;
    const germanyEn = simulateImmigrationCost(
      germany,
      {
        familyType: "solo",
        childrenCount: 0,
        departureZone: "afrique_centrale",
        hasLanguageTest: false,
        hasDiplomaEval: false,
        hasJobOffer: false,
        includeFlightAndHousing: true,
      },
      "en"
    );
    expect(germanyEn.lineItems[1].label).toContain("Anabin/ZAB");
    expect(germanyEn.lineItems[1].label).not.toMatch(/TEF|WES/i);
  });

  it("détecte le pays du visiteur sur la liste mondiale et priorise les éléments locaux", () => {
    expect(VISITOR_COUNTRY_OPTIONS.length).toBeGreaterThanOrEqual(195);

    const slugs = VISITOR_COUNTRY_OPTIONS.map((c) => c.slug);
    const isos = VISITOR_COUNTRY_OPTIONS.map((c) => c.isoCode);
    expect(new Set(slugs).size).toBe(VISITOR_COUNTRY_OPTIONS.length);
    expect(new Set(isos).size).toBe(VISITOR_COUNTRY_OPTIONS.length);

    for (const seeded of INITIAL_COUNTRIES) {
      expect(isValidVisitorCountrySlug(seeded.slug), `Slug manquant: ${seeded.slug}`).toBe(true);
    }

    expect(mapIsoToVisitorCountry("GA")).toBe("gabon");
    expect(mapIsoToVisitorCountry("cm")).toBe("cameroun");
    expect(mapIsoToVisitorCountry("CI")).toBe("cote-divoire");
    expect(mapIsoToVisitorCountry("SN")).toBe("senegal");
    expect(mapIsoToVisitorCountry("MA")).toBe("maroc");
    expect(mapIsoToVisitorCountry("BE")).toBe("belgique");
    expect(mapIsoToVisitorCountry("CH")).toBe("suisse");
    expect(mapIsoToVisitorCountry("US")).toBe("usa");
    expect(mapIsoToVisitorCountry("JP")).toBe("japon");
    expect(mapIsoToVisitorCountry("BR")).toBe("bresil");
    expect(mapIsoToVisitorCountry("AE")).toBe("emirats");
    expect(mapIsoToVisitorCountry("ZA")).toBe("afrique-du-sud");
    expect(mapIsoToVisitorCountry("IN")).toBe("inde");
    expect(mapIsoToVisitorCountry("AU")).toBe("australie");
    expect(mapIsoToVisitorCountry("ZZ")).toBeNull();

    expect(getVisitorCountryOption("slug-inconnu").slug).toBe("gabon");

    const ordered = prioritizeByVisitorCountry(
      [
        { id: "1", country: "cameroun" },
        { id: "2", country: "gabon" },
        { id: "3", country: "canada" },
      ],
      "gabon",
      (item) => item.country
    );

    expect(ordered[0].country).toBe("gabon");
    expect(ordered).toHaveLength(3);
  });

  it("fournit les passeports sans visa et les alertes multinationales complets", () => {
    expect(PASSPORT_MOBILITY_PROFILES.length).toBeGreaterThanOrEqual(6);
    for (const profile of PASSPORT_MOBILITY_PROFILES) {
      expect(profile.destinations.length).toBeGreaterThanOrEqual(3);
    }

    expect(INITIAL_MULTINATIONAL_ALERTS.length).toBeGreaterThanOrEqual(5);
    for (const alert of INITIAL_MULTINATIONAL_ALERTS) {
      expect(alert.estimatedJobsCount).toBeGreaterThan(0);
      expect(alert.targetProfiles.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("assure la présence complète des 15 pays occidentaux à programmes et la détection géo multi-signaux", () => {
    const westernProgramCountries = [
      "canada",
      "lituanie",
      "france",
      "allemagne",
      "usa",
      "australie",
      "royaume-uni",
      "portugal",
      "nouvelle-zelande",
      "espagne",
      "pays-bas",
      "irlande",
      "suisse",
      "belgique",
      "luxembourg",
    ];

    for (const slug of westernProgramCountries) {
      expect(
        INITIAL_COUNTRIES.some((c) => c.slug === slug),
        `Pays occidental manquant dans INITIAL_COUNTRIES: ${slug}`
      ).toBe(true);
      expect(
        INITIAL_PROGRAMS.some((p) => p.countrySlug === slug),
        `Programme manquant dans INITIAL_PROGRAMS pour: ${slug}`
      ).toBe(true);
      expect(
        ALL_COUNTRY_STANDARDS.includes(slug as (typeof ALL_COUNTRY_STANDARDS)[number]),
        `Standard CV manquant dans ALL_COUNTRY_STANDARDS: ${slug}`
      ).toBe(true);
      expect(CV_STANDARD_SPECS[slug as keyof typeof CV_STANDARD_SPECS]).toBeDefined();
      expect(CV_STANDARD_SPECS_EN[slug as keyof typeof CV_STANDARD_SPECS_EN]).toBeDefined();
      expect(COUNTRY_NAME_EN_BY_SLUG[slug]).toBeTruthy();
    }

    expect(mapTimezoneToVisitorCountry("Africa/Douala")).toBe("cameroun");
    expect(mapTimezoneToVisitorCountry("Africa/Libreville")).toBe("gabon");
    expect(mapTimezoneToVisitorCountry("Africa/Abidjan")).toBe("cote-divoire");
    expect(mapTimezoneToVisitorCountry("Africa/Dakar")).toBe("senegal");
    expect(mapTimezoneToVisitorCountry("Europe/Paris")).toBe("france");
    expect(mapTimezoneToVisitorCountry("Europe/Zurich")).toBe("suisse");
    expect(mapTimezoneToVisitorCountry("America/Toronto")).toBe("canada");
    expect(mapTimezoneToVisitorCountry("Mars/Olympus")).toBeNull();

    expect(
      extractIsoFromGeoHeaders((name) =>
        name === "x-vercel-ip-country" ? "CM" : null
      )
    ).toEqual({ isoCode: "CM", source: "vercel-header" });
    expect(
      extractIsoFromGeoHeaders((name) =>
        name === "cf-ipcountry" ? "SN" : name === "x-vercel-ip-country" ? "XX" : null
      )
    ).toEqual({ isoCode: "SN", source: "geo-header" });
    expect(extractIsoFromGeoHeaders(() => "XX")).toBeNull();

    expect(
      mapAcceptLanguageToVisitorCountry("fr-CM,fr;q=0.9", {
        allowGenericDefaults: false,
      })
    ).toBe("cameroun");
    expect(
      mapAcceptLanguageToVisitorCountry("fr-FR,fr;q=0.9", {
        allowGenericDefaults: false,
      })
    ).toBeNull();
    expect(
      mapAcceptLanguageToVisitorCountry("fr-FR,fr;q=0.9", {
        allowGenericDefaults: true,
      })
    ).toBe("france");
  });
});

function listSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "__tests__") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listSourceFiles(full));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      results.push(full);
    }
  }
  return results;
}

describe("Interface sobre sans traces IA", () => {
  it("exclut les icônes IA, mentions techniques visibles, emojis décoratifs et tirets cadratins de l'UI", () => {
    const rootDir = process.cwd();
    const uiFiles = [
      ...listSourceFiles(path.join(rootDir, "src", "app")),
      ...listSourceFiles(path.join(rootDir, "src", "components")),
    ];

    expect(uiFiles.length).toBeGreaterThan(10);

    const iconRegex = /\b(Sparkles|Rocket|Wand2|Wand|Bot|Brain)\b/;
    const emojiRegex = /[✨🚀🤖💡🎯🔥⚡🧭🧮💰📄⏱]/u;
    const textRegex = /Index IA|Propulsé par Next\.js|Blog SEO|AIO \/ GEO/;

    for (const file of uiFiles) {
      const content = fs.readFileSync(file, "utf-8");
      expect(content, `Icône IA détectée dans ${file}`).not.toMatch(iconRegex);
      expect(content, `Emoji décoratif détecté dans ${file}`).not.toMatch(emojiRegex);
      expect(content, `Mention technique/IA détectée dans ${file}`).not.toMatch(textRegex);
      expect(content, `Tiret cadratin détecté dans ${file}`).not.toContain("—");
    }
  });
});
