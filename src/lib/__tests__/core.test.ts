// @vitest-environment node
import { describe, expect, it } from "vitest";
import { markdownToBasicHtml } from "@/lib/markdown";
import { buildTailoredCv, CV_STANDARD_SPECS } from "@/lib/cv-engine";
import { evaluateProgramEligibility } from "@/lib/eligibility";
import { formatPriceFromEur } from "@/lib/currency";
import { INITIAL_BLOG_POSTS } from "@/db/seed-blog";
import { INITIAL_JOBS } from "@/db/seed-jobs";
import { INITIAL_PROGRAMS } from "@/db/seed-countries";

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
