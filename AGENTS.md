# Nichot Project Governance & Agent Instructions

## Mandatory Content, Language & SEO/AIO/AEO/GEO Rules

Before creating, modifying, or auditing any page, component copy, metadata, structured data (`JSON-LD`), sitemap, `robots.ts`, `llms.txt`, `llms-full.txt`, country/program/job seed, or blog article in this repository:

1. **Read `.agents/skills/nichot-seo-aio-aeo-geo/SKILL.md` first**, along with its keyword references:
   - French keywords: `.agents/skills/nichot-seo-aio-aeo-geo/references/keywords-fr.md`
   - English keywords: `.agents/skills/nichot-seo-aio-aeo-geo/references/keywords-en.md`
   - Bilingual article blueprint: `.agents/skills/nichot-seo-aio-aeo-geo/references/article-template-bilingual.md`
2. **Consult the specialized MIT skills deposited in `.agents/skills/`** whenever working on their domains:
   - `ai-seo` & `seo-geo` & `geo-citability` & `geo-platform-optimizer`: AI Overviews, AI Mode, ChatGPT, Perplexity, Gemini, Copilot citation rules and self-contained answer blocks.
   - `seo-content` & `seo-content-brief` & `content-strategy`: Information gain, E-E-A-T, meta tag character budgets, topic clusters.
   - `seo-hreflang`: Bilingual `fr` / `en` / `x-default` bidirectional `hreflang` and canonical alignment.
   - `seo-schema`: Active 2026 Schema.org JSON-LD validation.
   - `geo-llmstxt`: Maintaining `/llms.txt` and `/llms-full.txt`.
3. **Strict 2-Language Isolation (`fr` & `en` only):**
   - French (`fr`) lives on `/` and French routes; English (`en`) lives on `/en` and `/en/*` English routes.
   - Every blog topic MUST be published as a paired FR article (`/blog/[slug]`) + EN article (`/en/blog/[slug]`) sharing a `translationGroup`, with strictly separated Google-sourced keywords.
4. **Zero-AI-Trace & Automated Verification Gate:**
   - Never use em-dashes (`—`), decorative AI icons (`Sparkles`, `Rocket`, `Wand2`, `Wand`, `Bot`, `Brain`), decorative emojis, or banned FR/EN AI clichés.
   - Always run `npm test && npm run typecheck && npm run lint && npm run build` after any content or code edit.
