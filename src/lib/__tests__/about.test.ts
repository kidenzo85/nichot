// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ABOUT_FAQ, ABOUT_STEPS, buildAboutJsonLd } from "@/lib/about-content";

type Node = Record<string, unknown> & { "@type": string };

describe("Page À propos : données structurées SEO / GEO / AIO / AEO", () => {
  const siteUrl = "https://nichot.test";
  const graph = (buildAboutJsonLd({ siteUrl, countriesCount: 8, programsCount: 12 })[
    "@graph"
  ] as Node[]);
  const byType = (type: string) => graph.find((n) => n["@type"] === type);

  it("expose tous les types attendus par les moteurs et les IA", () => {
    for (const type of [
      "Organization",
      "WebSite",
      "AboutPage",
      "BreadcrumbList",
      "HowTo",
      "FAQPage",
    ]) {
      expect(byType(type), `${type} manquant`).toBeDefined();
    }
  });

  it("garde un FAQPage identique au texte affiché", () => {
    const faq = byType("FAQPage") as unknown as {
      mainEntity: { name: string; acceptedAnswer: { text: string } }[];
    };
    expect(faq.mainEntity).toHaveLength(ABOUT_FAQ.length);
    expect(faq.mainEntity[0].name).toBe(ABOUT_FAQ[0].question);
    expect(faq.mainEntity[0].acceptedAnswer.text).toBe(ABOUT_FAQ[0].answer);
  });

  it("relie la page à l'organisation et déclare les zones lisibles à voix haute", () => {
    const page = byType("AboutPage") as unknown as {
      mainEntity: { "@id": string };
      speakable: { cssSelector: string[] };
      url: string;
    };
    expect(page.mainEntity["@id"]).toBe(`${siteUrl}/#organization`);
    expect(page.speakable.cssSelector).toContain(".speakable");
    expect(page.url).toBe(`${siteUrl}/a-propos`);
  });

  it("décrit chaque étape du HowTo dans l'ordre", () => {
    const howTo = byType("HowTo") as unknown as { step: { position: number; name: string }[] };
    expect(howTo.step.map((s) => s.position)).toEqual(ABOUT_STEPS.map((_, i) => i + 1));
  });

  it("sérialise en JSON valide sans valeur indéfinie", () => {
    const json = JSON.stringify(buildAboutJsonLd({ siteUrl, countriesCount: 0, programsCount: 0 }));
    expect(() => JSON.parse(json)).not.toThrow();
    expect(json).not.toContain("undefined");
  });

  it("garde des réponses FAQ courtes et directes (citables par les IA)", () => {
    for (const item of ABOUT_FAQ) {
      expect(item.question.endsWith("?")).toBe(true);
      expect(item.answer.length).toBeGreaterThan(60);
      expect(item.answer.length).toBeLessThan(450);
    }
  });
});
