import { resolveBlogImageUrl } from "./blog-images";

/**
 * Convertit un document Markdown éditorial en HTML sémantique propre.
 * Élimine tout résidu d'astérisques orphelins ou de dièses bruts.
 */
function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("mailto:")
  ) {
    return trimmed;
  }
  return "#";
}

function formatInline(text: string): string {
  let out = escapeHtml(text.trim());

  // Images inline éventuelles ![alt](url)
  out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt: string, url: string) => {
    const resolved = resolveBlogImageUrl(url) ?? url;
    const safeUrl = sanitizeUrl(resolved);
    return `<img src="${safeUrl}" alt="${alt}" loading="lazy" decoding="async" />`;
  });

  // Liens [texte](url)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, url: string) => {
    const safeUrl = sanitizeUrl(url);
    const isExternal = safeUrl.startsWith("http");
    const rel = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${safeUrl}"${rel}>${label}</a>`;
  });

  // Gras **texte** et __texte__
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/__([^_]+)__/g, "<strong>$1</strong>");

  // Italique *texte*
  out = out.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>");

  // Code inline `texte`
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");

  // Purge de tout astérisque double orphelin
  out = out.replace(/\*\*/g, "");

  return out;
}

function parseTable(lines: string[]): string {
  if (lines.length < 2) {
    return lines.map((line) => `<p>${formatInline(line)}</p>`).join("\n");
  }

  const splitRow = (row: string): string[] =>
    row
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());

  const headers = splitRow(lines[0]);
  const bodyRows = lines.slice(2).map(splitRow);

  const thead = `<thead><tr>${headers
    .map((h) => `<th>${formatInline(h)}</th>`)
    .join("")}</tr></thead>`;

  const tbody = `<tbody>${bodyRows
    .map(
      (cells) =>
        `<tr>${cells
          .map((c) => `<td>${formatInline(c)}</td>`)
          .join("")}</tr>`
    )
    .join("")}</tbody>`;

  return `<table>${thead}${tbody}</table>`;
}

export function markdownToBasicHtml(markdown: string): string {
  if (!markdown) return "";

  // Passe 1 : purge des caractères invisibles Unicode
  const cleaned = markdown
    .replace(/[\u200B-\u200F\uFEFF]/g, "")
    .replace(/\r\n/g, "\n");

  const lines = cleaned.split("\n");
  const blocks: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Images autonomes ![alt](url)
    const imageMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line);
    if (imageMatch) {
      const altText = escapeHtml(imageMatch[1].trim());
      const resolved = resolveBlogImageUrl(imageMatch[2].trim()) ?? imageMatch[2].trim();
      const safeSrc = sanitizeUrl(resolved);
      blocks.push(
        `<figure><img src="${safeSrc}" alt="${altText}" loading="lazy" decoding="async" />${
          altText ? `<figcaption>${altText}</figcaption>` : ""
        }</figure>`
      );
      i += 1;
      continue;
    }

    // Titres H2, H3, H4
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = Math.min(Math.max(headingMatch[1].length, 2), 4);
      const titleText = headingMatch[2].replace(/^#+\s*/, "");
      blocks.push(`<h${level}>${formatInline(titleText)}</h${level}>`);
      i += 1;
      continue;
    }

    // Tableaux Markdown
    if (line.startsWith("|") && i + 1 < lines.length && lines[i + 1].includes("---")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i]);
        i += 1;
      }
      blocks.push(parseTable(tableLines));
      continue;
    }

    // Citations >
    if (line.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(`<blockquote><p>${formatInline(quoteLines.join(" "))}</p></blockquote>`);
      continue;
    }

    // Listes à puces
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      blocks.push(
        `<ul>${items.map((item) => `<li>${formatInline(item)}</li>`).join("")}</ul>`
      );
      continue;
    }

    // Listes numérotées
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        `<ol>${items.map((item) => `<li>${formatInline(item)}</li>`).join("")}</ol>`
      );
      continue;
    }

    // Paragraphe standard
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith("|") &&
      !lines[i].trim().startsWith(">") &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim().replace(/^#+\s*/, ""));
      i += 1;
    }
    blocks.push(`<p>${formatInline(paraLines.join(" "))}</p>`);
  }

  return blocks.join("\n");
}
