# Bilingual Article Blueprint (FR & EN Dual-Publishing)

Every editorial subject MUST produce **2 synchronized entries** in `src/db/seed-blog.ts` (or via Admin Content API):
- One entry with `locale: "fr"` served at `/blog/<fr-slug>`
- One entry with `locale: "en"` served at `/en/blog/<en-slug>`
- Both linked by identical `translationGroup` (e.g., `"canada-express-entry-2026"`).

## Mandatory Structure Checklist

1. **Meta & Identity**
   - `seoTitle`: 50-60 characters (never > 64), primary keyword at the front.
   - `seoDescription`: 130-150 characters (never > 160), active voice, specific 2026 metrics, CTA at the end, zero `"` quotes.
   - `primaryKeyword`: exact match from `keywords-fr.md` or `keywords-en.md`.
   - `secondaryKeywords`: 4 to 6 high-traffic / long-tail keywords in the SAME language.

2. **Above-the-Fold 3-Point AIO Summary (`aioSummary`)**
   - Point 1: Quantitative fact with 2026 official numbers and source.
   - Point 2: Core legal or procedural rule candidates get wrong.
   - Point 3: Direct Nichot tool action (Simulator, Procedure Copilot, or CV Studio).

3. **Markdown Body (`contentMarkdown`, >= 450 words)**
   - **Section 1 (`## Question Heading?`)**:
     - First paragraph MUST be a 40-60 word Answer-First definition/answer naming the topic and official authority explicitly.
     - Second paragraph expands with verified 2026 numbers (fees, thresholds, timelines) in a self-contained ~130-170 word GEO passage.
   - **Section 2 (`## Comparison / Data Table`)**:
     - Include a clean Markdown table (`| Col 1 | Col 2 | Col 3 | ... |`) comparing visa streams, fees, salaries, or requirements with real figures.
   - **Section 3 (`## Step-by-Step Action Plan`)**:
     - Ordered numbered list (`1. **Step** : ...`) actionable without an intermediary.
   - **Section 4 (`## Common Pitfalls & Internal Tool Links`)**:
     - Concrete mistakes to avoid and contextual internal links matching the article's locale (`/pays/...`, `/simulateur`, `/cv-studio` for FR; `/en/countries/...`, `/en/cost-calculator`, `/en/cv-studio` for EN).

4. **FAQ Array (`faq`, >= 3 items)**
   - Real Google PAA / user questions ending with `?`.
   - Direct, self-contained 1-3 sentence answers under 450 characters citing exact amounts/agencies.

5. **Style & Integrity Rules**
   - Zero em-dashes (`—`).
   - Zero AI clichés in FR or EN.
   - Zero unverified claims or invented statistics.
