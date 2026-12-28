import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { CV_ACCENT_COLORS } from "@/lib/cv-standards";
import type {
  CvAccentColorId,
  CvLanguageCode,
  CvProfileRecord,
  CvTemplateId,
} from "@/types/domain";

function sanitizePdfText(input: string | undefined | null): string {
  if (!input) return "";
  const replaced = input
    .replace(/\u2014/g, "-")
    .replace(/\u2013/g, "-")
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u0153/g, "oe")
    .replace(/\u0152/g, "OE")
    .replace(/\u2022/g, "-")
    .replace(/\u2192/g, "->")
    .replace(/\u00A0/g, " ");

  let out = "";
  for (let i = 0; i < replaced.length; i += 1) {
    const code = replaced.charCodeAt(i);
    if (
      code === 0x09 ||
      code === 0x0a ||
      (code >= 0x20 && code <= 0x7e) ||
      (code >= 0xa0 && code <= 0xff) ||
      code === 0x20ac
    ) {
      out += replaced[i];
    } else if (code > 0xff) {
      out += " ";
    }
  }
  return out.replace(/[ \t]+/g, " ").trim();
}

function hexToRgb(hex: string): ReturnType<typeof rgb> {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return rgb(0.06, 0.16, 0.29);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(
    Number.isFinite(r) ? r : 0.06,
    Number.isFinite(g) ? g : 0.16,
    Number.isFinite(b) ? b : 0.29
  );
}

function wrapLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const clean = sanitizePdfText(text);
  if (!clean) return [];
  const paragraphs = clean.split(/\n+/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          current = "";
        }
        if (font.widthOfTextAtSize(word, fontSize) <= maxWidth) {
          current = word;
        } else {
          let chunk = "";
          for (const ch of word) {
            const testChunk = chunk + ch;
            if (font.widthOfTextAtSize(testChunk, fontSize) <= maxWidth) {
              chunk = testChunk;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

function getPdfLabels(lang: CvLanguageCode) {
  if (lang === "en") {
    return {
      profile: "PROFESSIONAL SUMMARY",
      skills: "CORE SKILLS",
      experiences: "WORK EXPERIENCE",
      education: "EDUCATION",
      languages: "LANGUAGES",
      certifications: "CERTIFICATIONS & TOOLS",
      eligibility: "VISA & QUALIFICATION PROFILE",
      references: "References available upon request.",
      coverLetterTitle: "COVER LETTER",
      contact: "CONTACT",
    };
  }
  return {
    profile: "PROFIL PROFESSIONNEL",
    skills: "COMPÉTENCES CLÉS",
    experiences: "EXPÉRIENCES PROFESSIONNELLES",
    education: "FORMATION",
    languages: "LANGUES",
    certifications: "CERTIFICATIONS & OUTILS",
    eligibility: "ÉLIGIBILITÉ & INFORMATIONS DOSSIER",
    references: "Références professionnelles disponibles sur demande.",
    coverLetterTitle: "LETTRE D'ACCOMPAGNEMENT",
    contact: "COORDONNÉES",
  };
}

function buildMetaList(profile: CvProfileRecord, lang: CvLanguageCode): string[] {
  const meta = profile.programMeta;
  if (!meta) return [];
  const items: string[] = [];
  if (meta.workAuthStatus?.trim()) items.push(meta.workAuthStatus.trim());
  if (meta.nocCode?.trim()) items.push(`Code CNP / NOC: ${meta.nocCode.trim()}`);
  if (meta.languageTestScore?.trim()) items.push(meta.languageTestScore.trim());
  if (meta.diplomaEquivalence?.trim()) items.push(meta.diplomaEquivalence.trim());
  if (meta.nationality?.trim()) {
    items.push(`${lang === "en" ? "Nationality" : "Nationalité"}: ${meta.nationality.trim()}`);
  }
  if (meta.availability?.trim()) {
    items.push(`${lang === "en" ? "Availability" : "Disponibilité"}: ${meta.availability.trim()}`);
  }
  if (meta.drivingLicense?.trim()) {
    items.push(`${lang === "en" ? "Licence" : "Permis"}: ${meta.drivingLicense.trim()}`);
  }
  return items;
}

export async function generateCvPdfBuffer(
  profile: CvProfileRecord,
  options?: { includeCoverLetter?: boolean }
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(sanitizePdfText(profile.title || `${profile.fullName} - CV`));
  pdfDoc.setAuthor(sanitizePdfText(profile.fullName));
  pdfDoc.setCreator("Nichot ATS Resume Studio");
  pdfDoc.setProducer("Nichot PDF Engine");

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const isLetter =
    profile.standardCountry === "canada" || profile.standardCountry === "usa";
  const pageSize: [number, number] = isLetter ? [612, 792] : [595.28, 841.89];
  const [pageW, pageH] = pageSize;

  const accentKey: CvAccentColorId = profile.accentColor ?? "navy";
  const palette = CV_ACCENT_COLORS[accentKey] ?? CV_ACCENT_COLORS.navy;
  const primaryColor = hexToRgb(palette.primary);
  const secondaryColor = hexToRgb(palette.secondary);
  const softBgColor = hexToRgb(palette.softBg);
  const inkColor = rgb(0.11, 0.16, 0.23);
  const mutedColor = rgb(0.35, 0.42, 0.51);
  const borderColor = rgb(0.85, 0.88, 0.92);
  const whiteColor = rgb(1, 1, 1);

  const lang: CvLanguageCode = profile.cvLanguage ?? "fr";
  const labels = getPdfLabels(lang);
  const templateId: CvTemplateId = profile.templateId ?? "canadien-ats";
  const isBannerHeader =
    templateId === "executif-prestige" ||
    templateId === "creatif-impact" ||
    templateId === "international-visa";
  const isSidebarTemplate =
    templateId === "moderne-colonne" || templateId === "epure-suisse";
  const isCenteredHeader =
    templateId === "canadien-ats" ||
    templateId === "usa-ats" ||
    templateId === "uk-anz-standard";

  const marginX = 40;
  const marginBottom = 42;
  const sidebarWidth = isSidebarTemplate ? 174 : 0;
  const contentStartX = isSidebarTemplate ? sidebarWidth + 24 : marginX;
  const contentWidth = pageW - contentStartX - marginX;

  let page: PDFPage = pdfDoc.addPage(pageSize);
  let y = pageH - 36;

  const drawSidebarBackground = (targetPage: PDFPage) => {
    if (!isSidebarTemplate) return;
    if (templateId === "moderne-colonne") {
      targetPage.drawRectangle({
        x: 0,
        y: 0,
        width: sidebarWidth,
        height: pageH,
        color: primaryColor,
      });
    } else {
      targetPage.drawRectangle({
        x: 0,
        y: 0,
        width: sidebarWidth,
        height: pageH,
        color: rgb(0.96, 0.97, 0.98),
      });
      targetPage.drawLine({
        start: { x: sidebarWidth, y: 0 },
        end: { x: sidebarWidth, y: pageH },
        thickness: 1.5,
        color: primaryColor,
      });
    }
  };

  drawSidebarBackground(page);

  if (isSidebarTemplate) {
    const sideTextColor = templateId === "moderne-colonne" ? whiteColor : inkColor;
    const sideHeadingColor =
      templateId === "moderne-colonne" ? rgb(0.75, 0.92, 0.9) : primaryColor;
    let sy = pageH - 42;
    const sx = 20;
    const sw = sidebarWidth - 40;

    const nameLines = wrapLines(profile.fullName, fontBold, 15, sw);
    for (const line of nameLines) {
      page.drawText(line, { x: sx, y: sy, size: 15, font: fontBold, color: sideTextColor });
      sy -= 18;
    }
    const headLines = wrapLines(profile.headline, fontRegular, 9.5, sw);
    for (const line of headLines) {
      page.drawText(line, { x: sx, y: sy, size: 9.5, font: fontRegular, color: sideHeadingColor });
      sy -= 12;
    }
    sy -= 12;

    const drawSidebarHeading = (title: string) => {
      page.drawText(title, {
        x: sx,
        y: sy,
        size: 8.5,
        font: fontBold,
        color: sideHeadingColor,
      });
      sy -= 5;
      page.drawLine({
        start: { x: sx, y: sy },
        end: { x: sx + sw, y: sy },
        thickness: 0.75,
        color: sideHeadingColor,
      });
      sy -= 12;
    };

    drawSidebarHeading(labels.contact);
    for (const item of [profile.email, profile.phone, profile.location].filter(Boolean)) {
      const lines = wrapLines(item, fontRegular, 8.5, sw);
      for (const l of lines) {
        if (sy > marginBottom) {
          page.drawText(l, { x: sx, y: sy, size: 8.5, font: fontRegular, color: sideTextColor });
          sy -= 11.5;
        }
      }
    }
    sy -= 10;

    if (profile.skills.length > 0 && sy > marginBottom + 24) {
      drawSidebarHeading(labels.skills);
      for (const skill of profile.skills.slice(0, 14)) {
        const sLines = wrapLines(`- ${skill}`, fontRegular, 8.5, sw);
        for (const l of sLines) {
          if (sy > marginBottom) {
            page.drawText(l, { x: sx, y: sy, size: 8.5, font: fontRegular, color: sideTextColor });
            sy -= 11;
          }
        }
      }
      sy -= 10;
    }

    if (profile.languages.length > 0 && sy > marginBottom + 24) {
      drawSidebarHeading(labels.languages);
      for (const item of profile.languages) {
        const lText = `${item.name}: ${item.level}`;
        for (const l of wrapLines(lText, fontRegular, 8.5, sw)) {
          if (sy > marginBottom) {
            page.drawText(l, { x: sx, y: sy, size: 8.5, font: fontRegular, color: sideTextColor });
            sy -= 11;
          }
        }
      }
      sy -= 10;
    }

    if ((profile.certifications?.length ?? 0) > 0 && sy > marginBottom + 24) {
      drawSidebarHeading(labels.certifications);
      for (const cert of (profile.certifications ?? []).slice(0, 6)) {
        for (const l of wrapLines(`- ${cert}`, fontRegular, 8, sw)) {
          if (sy > marginBottom) {
            page.drawText(l, { x: sx, y: sy, size: 8, font: fontRegular, color: sideTextColor });
            sy -= 10.5;
          }
        }
      }
    }

    y = pageH - 42;
  } else if (isBannerHeader) {
    const headerHeight = 96;
    page.drawRectangle({
      x: 0,
      y: pageH - headerHeight,
      width: pageW,
      height: headerHeight,
      color: primaryColor,
    });
    const safeName = sanitizePdfText(profile.fullName).toUpperCase();
    page.drawText(safeName, {
      x: marginX,
      y: pageH - 36,
      size: 19,
      font: fontBold,
      color: whiteColor,
    });
    const headLines = wrapLines(profile.headline, fontRegular, 11, pageW - marginX * 2);
    if (headLines[0]) {
      page.drawText(headLines[0], {
        x: marginX,
        y: pageH - 54,
        size: 11,
        font: fontRegular,
        color: rgb(0.88, 0.96, 0.98),
      });
    }
    const contactLine = sanitizePdfText(
      [profile.email, profile.phone, profile.location].filter(Boolean).join("  |  ")
    );
    for (const [idx, cl] of wrapLines(
      contactLine,
      fontRegular,
      9,
      pageW - marginX * 2
    ).entries()) {
      page.drawText(cl, {
        x: marginX,
        y: pageH - 72 - idx * 11,
        size: 9,
        font: fontRegular,
        color: whiteColor,
      });
    }
    y = pageH - headerHeight - 20;
  } else {
    const safeName = sanitizePdfText(profile.fullName);
    const nameSize = 18;
    const nameW = fontBold.widthOfTextAtSize(safeName, nameSize);
    const nameX = isCenteredHeader
      ? Math.max(marginX, (pageW - nameW) / 2)
      : marginX;
    page.drawText(safeName, {
      x: nameX,
      y,
      size: nameSize,
      font: fontBold,
      color: primaryColor,
    });
    y -= 17;

    const headLines = wrapLines(profile.headline, fontBold, 10.5, contentWidth);
    for (const line of headLines) {
      const lw = fontBold.widthOfTextAtSize(line, 10.5);
      const lx = isCenteredHeader ? Math.max(marginX, (pageW - lw) / 2) : marginX;
      page.drawText(line, {
        x: lx,
        y,
        size: 10.5,
        font: fontBold,
        color: secondaryColor,
      });
      y -= 13;
    }

    const contactLine = sanitizePdfText(
      [profile.location, profile.phone, profile.email].filter(Boolean).join("  |  ")
    );
    for (const cl of wrapLines(contactLine, fontRegular, 9, contentWidth)) {
      const cw = fontRegular.widthOfTextAtSize(cl, 9);
      const cx = isCenteredHeader ? Math.max(marginX, (pageW - cw) / 2) : marginX;
      page.drawText(cl, {
        x: cx,
        y,
        size: 9,
        font: fontRegular,
        color: mutedColor,
      });
      y -= 12;
    }
    y -= 4;
    page.drawLine({
      start: { x: marginX, y },
      end: { x: pageW - marginX, y },
      thickness: 1.4,
      color: primaryColor,
    });
    y -= 16;
  }

  const ensureSpace = (needed: number) => {
    if (y - needed >= marginBottom) return;
    page = pdfDoc.addPage(pageSize);
    drawSidebarBackground(page);
    y = pageH - 40;
  };

  const drawSectionHeader = (title: string) => {
    ensureSpace(34);
    page.drawText(sanitizePdfText(title), {
      x: contentStartX,
      y,
      size: 10,
      font: fontBold,
      color: primaryColor,
    });
    y -= 5;
    page.drawLine({
      start: { x: contentStartX, y },
      end: { x: pageW - marginX, y },
      thickness: 0.85,
      color: borderColor,
    });
    y -= 13;
  };

  const metaBadges = buildMetaList(profile, lang);
  if (metaBadges.length > 0) {
    const metaText = metaBadges.join("  |  ");
    const metaLines = wrapLines(metaText, fontRegular, 8.5, contentWidth - 14);
    const boxH = metaLines.length * 11 + 10;
    ensureSpace(boxH + 10);
    page.drawRectangle({
      x: contentStartX,
      y: y - boxH + 12,
      width: contentWidth,
      height: boxH,
      color: softBgColor,
    });
    for (const line of metaLines) {
      page.drawText(line, {
        x: contentStartX + 7,
        y,
        size: 8.5,
        font: fontBold,
        color: primaryColor,
      });
      y -= 11;
    }
    y -= 10;
  }

  // Professional summary
  if (profile.summary?.trim()) {
    drawSectionHeader(labels.profile);
    for (const line of wrapLines(profile.summary, fontRegular, 9.5, contentWidth)) {
      ensureSpace(14);
      page.drawText(line, {
        x: contentStartX,
        y,
        size: 9.5,
        font: fontRegular,
        color: inkColor,
      });
      y -= 13;
    }
    y -= 8;
  }

  // Skills (main column for non-sidebar templates)
  if (!isSidebarTemplate && profile.skills.length > 0) {
    drawSectionHeader(labels.skills);
    const skillsLine = profile.skills.join("  -  ");
    for (const line of wrapLines(skillsLine, fontRegular, 9.5, contentWidth)) {
      ensureSpace(13);
      page.drawText(line, {
        x: contentStartX,
        y,
        size: 9.5,
        font: fontRegular,
        color: inkColor,
      });
      y -= 12.5;
    }
    y -= 8;
  }

  // Experiences
  if (profile.experiences.length > 0) {
    drawSectionHeader(labels.experiences);
    for (const exp of profile.experiences) {
      ensureSpace(44);
      const roleStr = sanitizePdfText(exp.role);
      const periodStr = sanitizePdfText(
        exp.weeklyHours ? `${exp.period} (${exp.weeklyHours})` : exp.period
      );
      const periodW = fontRegular.widthOfTextAtSize(periodStr, 8.8);
      const maxRoleW = Math.max(120, contentWidth - periodW - 10);
      const roleLines = wrapLines(roleStr, fontBold, 10, maxRoleW);

      for (let i = 0; i < roleLines.length; i += 1) {
        page.drawText(roleLines[i], {
          x: contentStartX,
          y,
          size: 10,
          font: fontBold,
          color: inkColor,
        });
        if (i === 0 && periodStr) {
          page.drawText(periodStr, {
            x: pageW - marginX - periodW,
            y,
            size: 8.8,
            font: fontRegular,
            color: mutedColor,
          });
        }
        y -= 12.5;
      }

      const orgStr = sanitizePdfText(
        [exp.company, exp.location].filter(Boolean).join(" - ")
      );
      if (orgStr) {
        for (const ol of wrapLines(orgStr, fontBold, 9, contentWidth)) {
          ensureSpace(12);
          page.drawText(ol, {
            x: contentStartX,
            y,
            size: 9,
            font: fontBold,
            color: secondaryColor,
          });
          y -= 12;
        }
      }

      for (const bullet of exp.achievements) {
        const bLines = wrapLines(`- ${bullet}`, fontRegular, 9.2, contentWidth - 8);
        for (const bl of bLines) {
          ensureSpace(12.5);
          page.drawText(bl, {
            x: contentStartX + 6,
            y,
            size: 9.2,
            font: fontRegular,
            color: inkColor,
          });
          y -= 12.2;
        }
      }
      y -= 6;
    }
  }

  // Education
  if (profile.education.length > 0) {
    drawSectionHeader(labels.education);
    for (const edu of profile.education) {
      ensureSpace(26);
      const degreeStr = sanitizePdfText(edu.degree);
      const yearStr = sanitizePdfText(edu.year);
      const yearW = fontRegular.widthOfTextAtSize(yearStr, 8.8);
      for (const [idx, dl] of wrapLines(
        degreeStr,
        fontBold,
        9.6,
        Math.max(120, contentWidth - yearW - 10)
      ).entries()) {
        page.drawText(dl, {
          x: contentStartX,
          y,
          size: 9.6,
          font: fontBold,
          color: inkColor,
        });
        if (idx === 0 && yearStr) {
          page.drawText(yearStr, {
            x: pageW - marginX - yearW,
            y,
            size: 8.8,
            font: fontRegular,
            color: mutedColor,
          });
        }
        y -= 12;
      }
      if (edu.school?.trim()) {
        for (const sl of wrapLines(edu.school, fontRegular, 9, contentWidth)) {
          ensureSpace(12);
          page.drawText(sl, {
            x: contentStartX,
            y,
            size: 9,
            font: fontRegular,
            color: mutedColor,
          });
          y -= 11.5;
        }
      }
      y -= 4;
    }
    y -= 4;
  }

  // Languages & Certifications for single-column templates
  if (!isSidebarTemplate && profile.languages.length > 0) {
    drawSectionHeader(labels.languages);
    const langsLine = profile.languages.map((l) => `${l.name} (${l.level})`).join("  |  ");
    for (const line of wrapLines(langsLine, fontRegular, 9.2, contentWidth)) {
      ensureSpace(13);
      page.drawText(line, {
        x: contentStartX,
        y,
        size: 9.2,
        font: fontRegular,
        color: inkColor,
      });
      y -= 12.5;
    }
    y -= 6;
  }

  if (!isSidebarTemplate && (profile.certifications?.length ?? 0) > 0) {
    drawSectionHeader(labels.certifications);
    const certsLine = (profile.certifications ?? []).join("  -  ");
    for (const line of wrapLines(certsLine, fontRegular, 9.2, contentWidth)) {
      ensureSpace(13);
      page.drawText(line, {
        x: contentStartX,
        y,
        size: 9.2,
        font: fontRegular,
        color: inkColor,
      });
      y -= 12.5;
    }
    y -= 6;
  }

  if (profile.showReferencesFooter !== false) {
    ensureSpace(18);
    y -= 4;
    page.drawText(sanitizePdfText(labels.references), {
      x: contentStartX,
      y,
      size: 8.5,
      font: fontRegular,
      color: mutedColor,
    });
  }

  // Cover letter page (optional, default true when non-empty)
  if (options?.includeCoverLetter !== false && profile.coverLetter?.trim()) {
    let coverPage = pdfDoc.addPage(pageSize);
    let cy = pageH - 46;

    coverPage.drawText(sanitizePdfText(profile.fullName).toUpperCase(), {
      x: marginX,
      y: cy,
      size: 14,
      font: fontBold,
      color: primaryColor,
    });
    cy -= 15;
    coverPage.drawText(
      sanitizePdfText(
        [profile.email, profile.phone, profile.location].filter(Boolean).join("  |  ")
      ),
      {
        x: marginX,
        y: cy,
        size: 9,
        font: fontRegular,
        color: mutedColor,
      }
    );
    cy -= 12;
    coverPage.drawLine({
      start: { x: marginX, y: cy },
      end: { x: pageW - marginX, y: cy },
      thickness: 1.2,
      color: primaryColor,
    });
    cy -= 22;
    coverPage.drawText(labels.coverLetterTitle, {
      x: marginX,
      y: cy,
      size: 10.5,
      font: fontBold,
      color: secondaryColor,
    });
    cy -= 18;

    const rawParas = profile.coverLetter
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const fullW = pageW - marginX * 2;
    for (const para of rawParas) {
      const pLines = wrapLines(para, fontRegular, 10, fullW);
      for (const pl of pLines) {
        if (cy < marginBottom) {
          coverPage = pdfDoc.addPage(pageSize);
          cy = pageH - 46;
        }
        coverPage.drawText(pl, {
          x: marginX,
          y: cy,
          size: 10,
          font: fontRegular,
          color: inkColor,
        });
        cy -= 14.5;
      }
      cy -= 8;
    }
  }

  // Page numbering footer on all pages
  const totalPages = pdfDoc.getPageCount();
  for (let i = 0; i < totalPages; i += 1) {
    const p = pdfDoc.getPage(i);
    const label = sanitizePdfText(`${i + 1} / ${totalPages}`);
    const labelW = fontRegular.widthOfTextAtSize(label, 8);
    p.drawText(label, {
      x: pageW - marginX - labelW,
      y: 20,
      size: 8,
      font: fontRegular,
      color: mutedColor,
    });
  }

  return pdfDoc.save();
}
