import type { BlogPostRecord } from "@/types/domain";

export interface SeoGeoValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  wordCount: number;
}

const BANNED_AI_CLICHES = [
  "plongeons",
  "mosaïque",
  "révolutionnaire",
  "force est de constater",
  "il est crucial",
  "à l'ère numérique",
  "paysage en constante évolution",
  "en conclusion, il convient",
  "il convient de noter",
  "sans plus attendre",
  "un véritable levier",
  "delve",
  "tapestry",
  "game-changer",
  "in today's fast-paced world",
  "it is important to note",
  "it is crucial to note",
  "revolutionize",
  "landscape is ever-evolving",
  "navigating the complexities",
  "unlock your potential",
  "seamlessly",
  "in conclusion, it is",
  "at the end of the day",
];

// Invisible zero-width, directional override, BOM, and exotic whitespace watermarks
const INVISIBLE_WATERMARK_REGEX =
  /[\u00AD\u200B\u200C\u200D\u200E\u200F\u202A-\u202E\u2060\u2061-\u2064\uFEFF\u2000-\u200A\u202F\u205F\u3000]/u;

function countPlainWords(markdown: string): number {
  const plain = markdown
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/[#>*`|_-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return 0;
  return plain.split(" ").filter(Boolean).length;
}

export function validateArticleSeoGeo(
  post: BlogPostRecord
): SeoGeoValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (post.locale !== "fr" && post.locale !== "en") {
    errors.push(`Invalid locale "${String(post.locale)}"; expected "fr" or "en".`);
  }

  if (!post.translationGroup || post.translationGroup.trim().length < 3) {
    errors.push("Missing or invalid translationGroup identifier.");
  }

  const titleLen = post.seoTitle.trim().length;
  if (titleLen < 42 || titleLen > 64) {
    errors.push(
      `seoTitle length must be between 42 and 64 characters (got ${titleLen}: "${post.seoTitle}").`
    );
  }

  const descLen = post.seoDescription.trim().length;
  if (descLen < 120 || descLen > 160) {
    errors.push(
      `seoDescription length must be between 120 and 160 characters (got ${descLen}).`
    );
  }
  if (post.seoDescription.includes('"')) {
    errors.push("seoDescription must not contain straight double quotes.");
  }

  if (!post.aioSummary || post.aioSummary.length < 3) {
    errors.push(
      `aioSummary must contain at least 3 key takeaways (got ${post.aioSummary?.length ?? 0}).`
    );
  }

  const wordCount = countPlainWords(post.contentMarkdown);
  if (wordCount < 450) {
    errors.push(
      `Article plain-text body must be at least 450 words (got ${wordCount}).`
    );
  }

  const h2Matches = post.contentMarkdown.match(/(^|\n)##\s+/g) ?? [];
  if (h2Matches.length < 2) {
    errors.push(
      `Article must contain at least 2 level-2 Markdown headings (## ) (got ${h2Matches.length}).`
    );
  }

  const hasMarkdownTable = /(^|\n)\|[^\n]+\|\s*\n\|\s*:?---+/m.test(
    post.contentMarkdown
  );
  if (!hasMarkdownTable) {
    errors.push("Article must include at least 1 Markdown comparison/fee table.");
  }

  const hasNumberedList = /(^|\n)\s*\d+\.\s+/.test(post.contentMarkdown);
  if (!hasNumberedList) {
    errors.push("Article must include at least 1 numbered step list (1. ...).");
  }

  if (!post.faq || post.faq.length < 3) {
    errors.push(
      `Article FAQ must contain at least 3 questions (got ${post.faq?.length ?? 0}).`
    );
  } else {
    post.faq.forEach((item, index) => {
      if (!item.question.trim().endsWith("?")) {
        errors.push(`FAQ #${index + 1} question must end with "?".`);
      }
      const answerLen = item.answer.trim().length;
      if (answerLen < 40 || answerLen > 450) {
        errors.push(
          `FAQ #${index + 1} answer length must be between 40 and 450 characters (got ${answerLen}).`
        );
      }
    });
  }

  const combinedText = [
    post.title,
    post.excerpt,
    post.seoTitle,
    post.seoDescription,
    post.contentMarkdown,
    ...post.aioSummary,
    ...post.faq.flatMap((f) => [f.question, f.answer]),
  ].join("\n");

  if (combinedText.includes("—")) {
    errors.push('Em-dash character ("—") is forbidden.');
  }

  if (INVISIBLE_WATERMARK_REGEX.test(combinedText)) {
    errors.push("Invisible Unicode watermark or exotic whitespace detected.");
  }

  const lower = combinedText.toLowerCase();
  for (const cliche of BANNED_AI_CLICHES) {
    if (lower.includes(cliche)) {
      errors.push(`Banned cliché detected: "${cliche}".`);
    }
  }

  if (!post.secondaryKeywords || post.secondaryKeywords.length < 2) {
    warnings.push("Recommend at least 2 secondary long-tail keywords.");
  }

  if (descLen < 125 || descLen > 155) {
    warnings.push(
      `seoDescription length (${descLen}) is close to snippet truncation boundary (120-160).`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    wordCount,
  };
}
