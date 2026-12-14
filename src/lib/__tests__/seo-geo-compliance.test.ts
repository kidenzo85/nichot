// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { INITIAL_BLOG_POSTS } from "@/db/seed-blog";
import { validateArticleSeoGeo } from "@/lib/seo-geo-validator";
import { SUPPORTED_LOCALES } from "@/lib/i18n/config";
import { SEO_KEYWORDS_BY_LOCALE } from "@/lib/i18n/keywords";
import {
  buildLanguageAlternates,
  switchLocalePathname,
} from "@/lib/i18n/routes";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { GET as getLlmsTxt } from "@/app/llms.txt/route";
import { GET as getLlmsFullTxt } from "@/app/llms-full.txt/route";
import { GET as getPricingMd } from "@/app/pricing.md/route";

const REQUIRED_SKILLS = [
  "ai-seo",
  "content-strategy",
  "seo-geo",
  "seo-content",
  "seo-content-brief",
  "seo-hreflang",
  "seo-schema",
  "geo-citability",
  "geo-platform-optimizer",
  "geo-llmstxt",
  "nichot-seo-aio-aeo-geo",
];

describe("Governance Skills, Strict 2-Language Isolation & Keyword Architecture", () => {
  it("contient AGENTS.md et les 11 skills SEO/AIO/AEO/GEO dans .agents/skills", () => {
    const rootDir = process.cwd();
    expect(fs.existsSync(path.join(rootDir, "AGENTS.md"))).toBe(true);

    for (const skill of REQUIRED_SKILLS) {
      const skillFile = path.join(rootDir, ".agents", "skills", skill, "SKILL.md");
      expect(fs.existsSync(skillFile), `Missing skill: ${skill}`).toBe(true);
    }
  });

  it("restraint strictement les langues supportées à fr et en", () => {
    expect([...SUPPORTED_LOCALES]).toEqual(["fr", "en"]);
  });

  it("valide que toutes les 12 pages FR et 12 pages EN respectent les budgets metaTitle/metaDescription et séparent les mots-clés", () => {
    const frEntries = Object.entries(SEO_KEYWORDS_BY_LOCALE.fr);
    const enEntries = Object.entries(SEO_KEYWORDS_BY_LOCALE.en);
    expect(frEntries).toHaveLength(12);
    expect(enEntries).toHaveLength(12);

    for (const [pageKey, frSpec] of frEntries) {
      const enSpec = SEO_KEYWORDS_BY_LOCALE.en[pageKey as keyof typeof SEO_KEYWORDS_BY_LOCALE.en];
      expect(enSpec, `Missing EN keyword spec for ${pageKey}`).toBeDefined();

      expect(
        frSpec.metaTitle.length,
        `FR metaTitle budget (${pageKey}): "${frSpec.metaTitle}"`
      ).toBeGreaterThanOrEqual(42);
      expect(frSpec.metaTitle.length).toBeLessThanOrEqual(64);

      expect(
        enSpec.metaTitle.length,
        `EN metaTitle budget (${pageKey}): "${enSpec.metaTitle}"`
      ).toBeGreaterThanOrEqual(42);
      expect(enSpec.metaTitle.length).toBeLessThanOrEqual(64);

      expect(
        frSpec.metaDescription.length,
        `FR metaDescription budget (${pageKey})`
      ).toBeGreaterThanOrEqual(120);
      expect(frSpec.metaDescription.length).toBeLessThanOrEqual(160);

      expect(
        enSpec.metaDescription.length,
        `EN metaDescription budget (${pageKey})`
      ).toBeGreaterThanOrEqual(120);
      expect(enSpec.metaDescription.length).toBeLessThanOrEqual(160);

      expect(frSpec.primary.toLowerCase()).not.toBe(enSpec.primary.toLowerCase());
      expect(frSpec.highTrafficLowComp.length).toBeGreaterThanOrEqual(2);
      expect(enSpec.highTrafficLowComp.length).toBeGreaterThanOrEqual(2);
      expect(frSpec.longTail.length).toBeGreaterThanOrEqual(2);
      expect(enSpec.longTail.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("Qualité éditoriale bilingue & Parité FR/EN des articles de blog", () => {
  it("vérifie la parité dynamique des paires FR/EN (slugs, IDs, translationGroup et mots-clés distincts)", () => {
    const frPosts = INITIAL_BLOG_POSTS.filter((p) => p.locale === "fr");
    const enPosts = INITIAL_BLOG_POSTS.filter((p) => p.locale === "en");

    expect(frPosts.length).toBeGreaterThanOrEqual(8);
    expect(enPosts.length).toBe(frPosts.length);
    expect(INITIAL_BLOG_POSTS).toHaveLength(frPosts.length + enPosts.length);

    const uniqueIds = new Set(INITIAL_BLOG_POSTS.map((p) => p.id));
    const uniqueSlugs = new Set(INITIAL_BLOG_POSTS.map((p) => p.slug));
    expect(uniqueIds.size).toBe(INITIAL_BLOG_POSTS.length);
    expect(uniqueSlugs.size).toBe(INITIAL_BLOG_POSTS.length);

    const groups = new Map<
      string,
      { fr?: (typeof INITIAL_BLOG_POSTS)[number]; en?: (typeof INITIAL_BLOG_POSTS)[number] }
    >();
    for (const post of INITIAL_BLOG_POSTS) {
      const entry = groups.get(post.translationGroup) ?? {};
      expect(
        entry[post.locale],
        `Duplicate ${post.locale} post in translationGroup "${post.translationGroup}"`
      ).toBeUndefined();
      entry[post.locale] = post;
      groups.set(post.translationGroup, entry);
    }

    expect(groups.size).toBe(frPosts.length);
    for (const [group, pair] of groups.entries()) {
      expect(pair.fr, `Missing FR post for ${group}`).toBeDefined();
      expect(pair.en, `Missing EN post for ${group}`).toBeDefined();
      if (pair.fr && pair.en) {
        expect(pair.fr.slug).not.toBe(pair.en.slug);
        expect(pair.fr.primaryKeyword.toLowerCase()).not.toBe(
          pair.en.primaryKeyword.toLowerCase()
        );
      }
    }
  });

  it("valide tous les articles contre validateArticleSeoGeo avec 0 erreur", () => {
    for (const post of INITIAL_BLOG_POSTS) {
      const result = validateArticleSeoGeo(post);
      expect(
        result.errors,
        `Validation errors for ${post.slug} (${post.locale}): ${result.errors.join(" | ")}`
      ).toEqual([]);
      expect(result.valid).toBe(true);
      expect(result.wordCount).toBeGreaterThanOrEqual(450);
    }
  });

  it("vérifie que chaque article possède un visuel de couverture et une infographie WebP valides", () => {
    const publicDir = path.join(process.cwd(), "public");
    for (const post of INITIAL_BLOG_POSTS) {
      expect(post.coverImageUrl, `Missing coverImageUrl for ${post.slug}`).toMatch(
        /^\/images\/blog\/cover-(fr|en)-.+\.webp$/
      );
      expect(post.coverImageAlt && post.coverImageAlt.length).toBeGreaterThan(15);

      const coverAbs = path.join(publicDir, post.coverImageUrl!.replace(/^\//, ""));
      expect(fs.existsSync(coverAbs), `Missing local cover WebP: ${coverAbs}`).toBe(true);

      const inlineMatch = /!\[([^\]]+)\]\((\/images\/blog\/chart-[^)]+\.webp)\)/.exec(
        post.contentMarkdown
      );
      expect(inlineMatch, `Missing inline chart WebP in ${post.slug}`).not.toBeNull();
      if (inlineMatch) {
        const chartAbs = path.join(publicDir, inlineMatch[2].replace(/^\//, ""));
        expect(fs.existsSync(chartAbs), `Missing local chart WebP: ${chartAbs}`).toBe(true);
      }
    }
  });
});

describe("Hreflang, Routing, Sitemap, Robots & LLMs Endpoints", () => {
  it("construit correctement les balises hreflang bidirectionnelles et les transitions de routes", () => {
    const frAlt = buildLanguageAlternates(
      "/pays/canada",
      "/en/countries/canada",
      "fr",
      "https://nichot.vercel.app"
    );
    expect(frAlt.canonical).toBe("https://nichot.vercel.app/pays/canada");
    expect(frAlt.languages.fr).toBe("https://nichot.vercel.app/pays/canada");
    expect(frAlt.languages.en).toBe("https://nichot.vercel.app/en/countries/canada");
    expect(frAlt.languages["x-default"]).toBe("https://nichot.vercel.app/en/countries/canada");

    const enAlt = buildLanguageAlternates(
      "/simulateur",
      "/en/cost-calculator",
      "en",
      "https://nichot.vercel.app"
    );
    expect(enAlt.canonical).toBe("https://nichot.vercel.app/en/cost-calculator");

    expect(switchLocalePathname("/simulateur", "en")).toBe("/en/cost-calculator");
    expect(switchLocalePathname("/en/cost-calculator", "fr")).toBe("/simulateur");
    expect(switchLocalePathname("/pays/canada", "en")).toBe("/en/countries/canada");
    expect(switchLocalePathname("/opportunites", "en")).toBe("/en/opportunities");
    expect(switchLocalePathname("/en/opportunities/visa-visiteur-dubai-emirats-30-60-jours", "fr")).toBe(
      "/opportunites/visa-visiteur-dubai-emirats-30-60-jours"
    );
    expect(
      switchLocalePathname(
        "/blog/entree-express-canada-2026-fonds-c16",
        "en",
        "/en/blog/canada-express-entry-2026-proof-of-funds"
      )
    ).toBe("/en/blog/canada-express-entry-2026-proof-of-funds");
  });

  it("génère un sitemap bilingue complet avec alternances fr / en / x-default et un robots.txt autorisant les moteurs IA", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls.some((u) => u.endsWith("/pays/canada"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/en/countries/canada"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/opportunites"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/en/opportunities"))).toBe(true);
    expect(urls.some((u) => u.includes("/opportunites/visa-visiteur-dubai-emirats-30-60-jours"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/en/cost-calculator"))).toBe(true);
    expect(
      urls.some((u) => u.includes("/blog/") && !u.includes("/en/blog/"))
    ).toBe(true);
    expect(urls.some((u) => u.includes("/en/blog/"))).toBe(true);

    const homeEntry = entries.find((e) => !e.url.includes("/en") && e.url.endsWith("/"));
    expect(homeEntry?.url).toBe("https://www.nichot.com/");
    expect(homeEntry?.alternates?.languages).toHaveProperty("fr");
    expect(homeEntry?.alternates?.languages).toHaveProperty("en");
    expect(homeEntry?.alternates?.languages).toHaveProperty("x-default");

    const robotsConfig = await robots();
    const rulesList = Array.isArray(robotsConfig.rules)
      ? robotsConfig.rules
      : [robotsConfig.rules];
    expect(rulesList[0]?.allow).toContain("/llms.txt");
    expect(rulesList[0]?.allow).toContain("/llms-full.txt");
    expect(rulesList[0]?.allow).toContain("/pricing.md");
    expect(rulesList[0]?.allow).toContain("/en");
    expect(rulesList[1]?.userAgent).toContain("Googlebot");
    expect(rulesList[1]?.userAgent).toContain("GPTBot");
    expect(rulesList[1]?.userAgent).toContain("PerplexityBot");
    expect(rulesList[1]?.userAgent).toContain("Perplexity-User");
    expect(rulesList[1]?.userAgent).toContain("ClaudeBot");
    expect(robotsConfig.sitemap).toBe("https://www.nichot.com/sitemap.xml");
  });

  it("sert llms.txt, llms-full.txt et pricing.md bilingues FR + EN", async () => {
    const resShort = await getLlmsTxt();
    expect(resShort.status).toBe(200);
    const shortBody = await resShort.text();
    expect(shortBody).toContain("/llms-full.txt");
    expect(shortBody).toContain("/pricing.md");
    expect(shortBody).toContain("/en/countries/");
    expect(shortBody).toContain("/en/blog/");

    const resFull = await getLlmsFullTxt();
    expect(resFull.status).toBe(200);
    const fullBody = await resFull.text();
    expect(fullBody).toContain("SECTION 4: FRENCH EDITORIAL GUIDES");
    expect(fullBody).toContain("SECTION 5: ENGLISH EDITORIAL GUIDES");
    expect(fullBody).toContain("Express Entry");
    expect(fullBody).toContain("Entrée Express");

    const resPricing = await getPricingMd();
    expect(resPricing.status).toBe(200);
    const pricingBody = await resPricing.text();
    expect(pricingBody).toContain("Pass CV Pro");
    expect(pricingBody).toContain("€8");
    expect(pricingBody).toContain("€39");
    expect(pricingBody).toContain("€79");
  });
});
