---
name: nichot-seo-aio-aeo-geo
description: Master SEO, AIO, AEO, and GEO content & technical governance skill for Nichot (FR & EN). Mandatory for creating or editing any page, metadata, schema, blog post, or llms.txt.
---

# Nichot Master SEO, AIO, AEO & GEO Governance Skill

This skill coordinates all specialized SEO/AIO/AEO/GEO skills installed in `.agents/skills/` (`ai-seo`, `content-strategy`, `seo-geo`, `seo-content`, `seo-content-brief`, `seo-hreflang`, `seo-schema`, `geo-citability`, `geo-platform-optimizer`, `geo-llmstxt`). Every page, component copy block, blog post, route, JSON-LD block, sitemap entry, and `llms.txt` / `llms-full.txt` output on Nichot MUST comply with these rules.

## 1. Strict Bilingual Architecture (FR & EN Only)

- **Only two languages are supported:** French (`fr`) and English (`en`).
- **Route segregation:**
  - French lives at root (`/`), preserving all existing indexed French URLs (`/`, `/pays`, `/pays/[slug]`, `/pays/[slug]/[programSlug]`, `/emplois`, `/emplois/[slug]`, `/procedures`, `/simulateur`, `/sans-visa`, `/implantations`, `/cv-studio`, `/blog`, `/blog/[slug]`, `/tarifs`, `/a-propos`).
  - English lives under `/en` with native English SEO slugs (`/en`, `/en/countries`, `/en/countries/[slug]`, `/en/countries/[slug]/[programSlug]`, `/en/jobs`, `/en/jobs/[slug]`, `/en/procedures`, `/en/cost-calculator`, `/en/visa-free`, `/en/multinationals`, `/en/cv-studio`, `/en/blog`, `/en/blog/[slug]`, `/en/pricing`, `/en/about`).
- **Strict keyword & content separation:**
  - Never mix French and English keywords inside the same page metadata, `<html lang>`, `aioSummary`, `contentMarkdown`, or JSON-LD block.
  - French routes link internally ONLY to French routes; English routes link internally ONLY to `/en/*` routes (except the explicit language switcher and bilateral blog banner).
- **Full-mesh bidirectional `hreflang`:**
  - Every indexable FR page and EN page MUST emit self-referencing + reciprocal `hreflang="fr"`, `hreflang="en"`, and `hreflang="x-default"` (pointing to the `/en/*` international fallback) in both Next.js Metadata `alternates` and `/sitemap.xml`.

## 2. Bilingual Blog Dual-Publishing Rule (Mandatory)

Every editorial topic MUST be published as **two distinct, native articles**:
1. One French article (`locale: "fr"`) at `/blog/<fr-seo-slug>` targeting Google-sourced French keywords.
2. One English article (`locale: "en"`) at `/en/blog/<en-seo-slug>` targeting Google-sourced English keywords.
3. Both articles share the same `translationGroup` identifier so Nichot links them via bidirectional `hreflang`, `<AlternateRouteRegistrar />`, and an explicit reader banner.

Read `references/keywords-fr.md`, `references/keywords-en.md`, and `references/article-template-bilingual.md` before drafting any article or page metadata.

## 3. Information Gain & Official 2026 Source Gate (Google Search Central + E-E-A-T)

Per Google Search Central's helpful content and AI search guidance:
- Reject commodity summaries. Every page and article MUST contribute verifiable primary value: official 2026 government fees, proof-of-funds tables, salary thresholds, processing timelines, legal registration checks, or direct interactive calculators/CV tools.
- Verify every official number against primary portals (IRCC Canada, MIGRIS Lithuania, Service-Public / Legifrance France, Make it in Germany / Federal Foreign Office, GOV.UK, Home Affairs Australia, Immigration New Zealand, AIMA Portugal, China Visa / SAFEA, ICP UAE).
- Show explicit author attribution (`authorName`, `authorRole`) and accurate `datePublished` / `dateModified` timestamps. Never fake freshness without substantive updates.

## 4. AEO & GEO Citability Architecture (Princeton KDD 2024 + Answer Engines)

Per Aggarwal et al. (*GEO: Generative Engine Optimization*, Princeton / IIT Delhi, ACM SIGKDD 2024) and the `geo-citability` / `ai-seo` frameworks:
1. **Above-the-Fold 3-Point Quantitative `aioSummary`:** Every guide opens with 3 crisp takeaways (`constat mesuré / measured fact`, `règle essentielle / core rule`, `solution / next step`) containing exact 2026 numbers.
2. **Question-Based `##` Headings + Answer-First Opening:** Every major H2 heading mirrors a real Google "People Also Ask" or LLM prompt question, immediately followed by a standalone 40-60 word direct answer naming the subject explicitly (avoiding orphaned pronouns like "it" or "this").
3. **Self-Contained GEO Passage Blocks (130-170 words):** Write factual, extractable blocks pairing verified metrics, dates (`2026`), and official agency names. Adding statistics, named citations, and authoritative wording lifts LLM citation rates by 30-40%, whereas keyword stuffing reduces AI visibility by ~8.3%.
4. **Comparison Tables & Numbered Sequences:** Include at least one clean Markdown table (`| ... |`) comparing costs, thresholds, or visa tracks, plus a numbered step list (`1. ...`) for featured snippet and AI Overview extraction.
5. **Structured FAQ Section:** Every guide ends with 3-5 direct, self-contained Q&As (`question` ending in `?`, factual `answer` under 450 characters) aligned with `FAQPage` JSON-LD.

## 5. Meta Tags & On-Page Budgets

- **Meta Title (`seoTitle`):** Target 50-60 characters (hard compliance gate: 42-64 characters). Put the primary keyword first.
- **Meta Description (`seoDescription`):** Target 130-150 characters (hard compliance gate: 120-160 characters). Active voice, specific 2026 figures, end with a clear call to action, and NO double quotes `"`.
- **Body Depth:** Minimum 450 words per article, clean `H1 -> H2 -> H3` hierarchy (H1 rendered by page template; markdown starts at `##`), short 2-4 sentence paragraphs.

## 6. Zero-AI-Trace Editorial Protocol

Every page, UI string, and blog article MUST pass automated scanning with **zero occurrences** of:
- Em-dash (`—`) — use standard hyphens, colons, parentheses, or commas instead.
- Decorative AI icons (`Sparkles`, `Rocket`, `Wand2`, `Wand`, `Bot`, `Brain`) or decorative emojis (`✨🚀🤖💡🎯🔥⚡🧭🧮💰📄⏱`). (Country flags are permitted.)
- Banned French AI clichés: `plongeons`, `mosaïque`, `révolutionnaire`, `force est de constater`, `il est crucial`, `à l'ère numérique`, `paysage en constante évolution`, `en conclusion, il convient`.
- Banned English AI clichés: `delve into`, `tapestry`, `game-changer`, `in today's fast-paced world`, `it is crucial to note`, `revolutionize`, `landscape is ever-evolving`, `navigating the complexities`, `unlock your potential`.
- UI meta-jargon: `Index IA`, `Propulsé par Next.js`, `Blog SEO`, `AIO / GEO`.

## 7. Technical SEO, Schema.org (2026 Active Types), Crawlers & LLMs.txt

- **JSON-LD:** Emit server-rendered JSON-LD on every key page (`Organization`, `WebSite`, `Article` with `inLanguage` + `keywords`, `BreadcrumbList`, `JobPosting`, `WebApplication`, `AboutPage`, `FAQPage` where useful) with zero relative URLs and zero deprecated schema types (`HowTo` rich results were retired; avoid adding new deprecated types while keeping existing backward-compatible test nodes intact).
- **Crawlers (`robots.ts`):** Explicitly allow Googlebot, Bingbot, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-SearchBot`, `Claude-User`, `Applebot`, `GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended` across all public FR and EN routes + `/llms.txt` + `/llms-full.txt`, while disallowing `/admin`, `/en/admin`, `/api/`, `/mon-espace`, `/en/account`, `/confirmer-email`, `/en/verify-email`.
- **`/llms.txt` and `/llms-full.txt`:** Keep both endpoints synchronized in both French and English with verified 2026 fee tables, direct canonical URLs, and Key Facts.

## 8. Mandatory Verification Gate Before Completing Any Content Change

Run:
```bash
npm test && npm run typecheck && npm run lint && npm run build
```
Never ship or commit content that fails `src/lib/__tests__/seo-geo-compliance.test.ts`, `src/lib/__tests__/core.test.ts`, or `src/lib/__tests__/about.test.ts`.
