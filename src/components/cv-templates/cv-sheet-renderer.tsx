"use client";

import type {
  CvAccentColorId,
  CvCountryStandard,
  CvDensityMode,
  CvEducationItem,
  CvExperienceItem,
  CvLanguageCode,
  CvLanguageItem,
  CvProgramMeta,
  CvTemplateId,
} from "@/types/domain";
import {
  CV_ACCENT_COLORS,
  type CvProgramSpec,
} from "@/lib/cv-standards";

export interface CvSheetRendererProps {
  templateId: CvTemplateId;
  standardCountry: CvCountryStandard;
  pageSize: "Lettre US" | "US Letter" | "A4";
  language: CvLanguageCode;
  accentColor: CvAccentColorId;
  density: CvDensityMode;
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skills: string[];
  certifications: string[];
  experiences: CvExperienceItem[];
  education: CvEducationItem[];
  languages: CvLanguageItem[];
  effectivePhotoAllowed: boolean;
  photoDataUrl: string | null;
  programMeta?: CvProgramMeta;
  programSpec?: CvProgramSpec;
  showReferencesFooter: boolean;
}

interface SheetLabels {
  profile: string;
  skills: string;
  experiences: string;
  education: string;
  languages: string;
  certifications: string;
  eligibility: string;
  references: string;
  languageCol: string;
  levelCol: string;
  weeklyHoursPrefix: string;
  availableLabel: string;
  nationalityLabel: string;
  licenseLabel: string;
}

function getLabels(lang: CvLanguageCode): SheetLabels {
  if (lang === "en") {
    return {
      profile: "Professional Summary",
      skills: "Core Skills",
      experiences: "Work Experience",
      education: "Education",
      languages: "Languages",
      certifications: "Certifications & Tools",
      eligibility: "Visa & Qualification Profile",
      references: "References available upon request.",
      languageCol: "Language",
      levelCol: "Proficiency / Standard",
      weeklyHoursPrefix: "Hours",
      availableLabel: "Availability",
      nationalityLabel: "Nationality",
      licenseLabel: "Licence",
    };
  }
  return {
    profile: "Profil Professionnel",
    skills: "Compétences Clés",
    experiences: "Expériences Professionnelles",
    education: "Formation",
    languages: "Langues",
    certifications: "Certifications & Outils",
    eligibility: "Éligibilité & Informations Dossier",
    references: "Références professionnelles disponibles sur demande.",
    languageCol: "Langue",
    levelCol: "Niveau",
    weeklyHoursPrefix: "Volume",
    availableLabel: "Disponibilité",
    nationalityLabel: "Nationalité",
    licenseLabel: "Permis / Habilitation",
  };
}

function buildMetaBadges(
  programMeta: CvProgramMeta | undefined,
  programSpec: CvProgramSpec | undefined,
  labels: SheetLabels
): string[] {
  const badges: string[] = [];
  if (programMeta?.workAuthStatus?.trim()) {
    badges.push(programMeta.workAuthStatus.trim());
  } else if (programSpec?.defaultWorkAuthLabel) {
    badges.push(programSpec.defaultWorkAuthLabel);
  }
  if (programMeta?.nocCode?.trim()) {
    const prefix =
      programSpec?.countryStandard === "australie" ||
      programSpec?.countryStandard === "nouvelle-zelande"
        ? "ANZSCO"
        : "CNP / FEER";
    badges.push(`${prefix}: ${programMeta.nocCode.trim()}`);
  }
  if (programMeta?.languageTestScore?.trim()) {
    badges.push(programMeta.languageTestScore.trim());
  }
  if (programMeta?.diplomaEquivalence?.trim()) {
    badges.push(programMeta.diplomaEquivalence.trim());
  }
  if (programMeta?.nationality?.trim()) {
    badges.push(`${labels.nationalityLabel}: ${programMeta.nationality.trim()}`);
  }
  if (programMeta?.availability?.trim()) {
    badges.push(`${labels.availableLabel}: ${programMeta.availability.trim()}`);
  }
  if (programMeta?.drivingLicense?.trim()) {
    badges.push(`${labels.licenseLabel}: ${programMeta.drivingLicense.trim()}`);
  }
  return badges;
}

export function CvSheetRenderer(props: CvSheetRendererProps) {
  const {
    templateId,
    standardCountry,
    pageSize,
    language,
    accentColor,
    density,
    fullName,
    headline,
    email,
    phone,
    location,
    summary,
    skills,
    certifications,
    experiences,
    education,
    languages,
    effectivePhotoAllowed,
    photoDataUrl,
    programMeta,
    programSpec,
    showReferencesFooter,
  } = props;

  const palette = CV_ACCENT_COLORS[accentColor];
  const labels = getLabels(language);
  const showPhoto = effectivePhotoAllowed && Boolean(photoDataUrl);
  const metaBadges = buildMetaBadges(programMeta, programSpec, labels);
  const isCompact = density === "compact";
  const blockGap = isCompact ? "space-y-3.5" : "space-y-5";
  const textSize = isCompact ? "text-[11px] leading-[1.42]" : "text-xs leading-relaxed";

  const sheetDataAttrs = {
    "data-page-size": pageSize,
    "data-single-page": isCompact ? "true" : "false",
    "data-template": templateId,
  };

  // 1. MODÈLE MODERNE BICOLONNE (Sidebar gauche colorée pleine hauteur)
  if (templateId === "moderne-colonne") {
    return (
      <div
        {...sheetDataAttrs}
        className="cv-print-sheet grid grid-cols-12 overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        {/* Colonne gauche teintée */}
        <aside
          className="col-span-4 flex flex-col justify-between p-4 text-white sm:p-6"
          style={{ backgroundColor: palette.primary }}
        >
          <div className="space-y-5">
            {showPhoto && photoDataUrl && (
              <div className="flex justify-center">
                <img
                  src={photoDataUrl}
                  alt={fullName}
                  className="h-24 w-24 rounded-full border-2 border-white/80 object-cover shadow-sm"
                />
              </div>
            )}

            <div className="space-y-1.5 border-b border-white/20 pb-3 text-[11px]">
              <p className="font-bold uppercase tracking-wider text-white/80">Contact</p>
              <p className="break-words text-white">{location}</p>
              <p className="break-words text-white">{phone}</p>
              <p className="break-all text-white/95">{email}</p>
            </div>

            {skills.length > 0 && (
              <div>
                <h3 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-white/90">
                  {labels.skills}
                </h3>
                <ul className="space-y-1 text-[11px] text-white/95">
                  {skills.map((skill) => (
                    <li key={skill} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-white/80" />
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {languages.length > 0 && (
              <div>
                <h3 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-white/90">
                  {labels.languages}
                </h3>
                <ul className="space-y-1.5 text-[11px]">
                  {languages.map((langItem, idx) => (
                    <li key={idx}>
                      <span className="block font-bold text-white">{langItem.name}</span>
                      <span className="text-white/80">{langItem.level}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {certifications.length > 0 && (
              <div>
                <h3 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-white/90">
                  {labels.certifications}
                </h3>
                <ul className="space-y-1 text-[11px] text-white/90">
                  {certifications.map((cert) => (
                    <li key={cert}>• {cert}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {metaBadges.length > 0 && (
            <div className="mt-4 border-t border-white/20 pt-3 text-[10px] text-white/90">
              {metaBadges.map((badge) => (
                <p key={badge} className="mt-0.5">
                  {badge}
                </p>
              ))}
            </div>
          )}
        </aside>

        {/* Colonne droite principale */}
        <div className={`col-span-8 flex flex-col justify-between p-5 sm:p-8 ${blockGap}`}>
          <div className={blockGap}>
            <header className="border-b-2 pb-4" style={{ borderColor: palette.primary }}>
              <h2
                className="font-display text-xl font-extrabold uppercase tracking-tight sm:text-2xl"
                style={{ color: palette.primary }}
              >
                {fullName}
              </h2>
              <p className="mt-1 text-xs font-bold sm:text-sm" style={{ color: palette.secondary }}>
                {headline}
              </p>
            </header>

            <section>
              <h3
                className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.profile}
              </h3>
              <p className={`${textSize} text-slate-700`}>{summary}</p>
            </section>

            <section>
              <h3
                className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.experiences}
              </h3>
              <div className="space-y-3 border-l-2 pl-3.5" style={{ borderColor: palette.softBorder }}>
                {experiences.map((exp, idx) => (
                  <div key={idx} className="cv-avoid-break">
                    <div className="flex flex-wrap items-baseline justify-between gap-1">
                      <strong className="text-xs text-slate-900">
                        {exp.role} - {exp.company}
                      </strong>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {exp.location} | {exp.period}
                      </span>
                    </div>
                    <ul className={`mt-1 list-disc space-y-0.5 pl-4 text-slate-700 ${textSize}`}>
                      {exp.achievements.filter(Boolean).map((a, aIdx) => (
                        <li key={aIdx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3
                className="mb-2 text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.education}
              </h3>
              <ul className={`space-y-1.5 text-slate-700 ${textSize}`}>
                {education.map((edu, idx) => (
                  <li key={idx} className="cv-avoid-break">
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}{" "}
                    {edu.year ? `(${edu.year})` : ""}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {showReferencesFooter && (
            <p className="border-t border-slate-100 pt-2 text-[11px] italic text-slate-500">
              {labels.references}
            </p>
          )}
        </div>
      </div>
    );
  }

  // 2. MODÈLE EXÉCUTIF PRESTIGE (Grand bandeau supérieur coloré)
  if (templateId === "executif-prestige") {
    return (
      <div
        {...sheetDataAttrs}
        className="cv-print-sheet overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        <header
          className="flex items-center justify-between gap-4 p-6 text-white sm:p-8"
          style={{ backgroundColor: palette.primary }}
        >
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-white">
              {fullName}
            </h2>
            <p className="mt-1 text-sm font-semibold text-white/90">{headline}</p>
            <p className="mt-2.5 text-xs text-white/85">
              {location} · {phone} · {email}
            </p>
          </div>
          {showPhoto && photoDataUrl && (
            <img
              src={photoDataUrl}
              alt={fullName}
              className="h-20 w-18 shrink-0 rounded-xl border-2 border-white/75 object-cover shadow-sm"
            />
          )}
        </header>

        <div className={`p-6 sm:p-8 ${blockGap}`}>
          {metaBadges.length > 0 && (
            <div
              className="flex flex-wrap gap-2 rounded-xl border px-3.5 py-2 text-[11px] font-semibold"
              style={{
                backgroundColor: palette.softBg,
                borderColor: palette.softBorder,
                color: palette.primary,
              }}
            >
              {metaBadges.map((b) => (
                <span key={b}>{b}</span>
              ))}
            </div>
          )}

          <section>
            <h3
              className="border-b pb-1 text-xs font-extrabold uppercase tracking-wider"
              style={{ color: palette.primary, borderColor: palette.softBorder }}
            >
              {labels.profile}
            </h3>
            <p className={`mt-2 text-slate-700 ${textSize}`}>{summary}</p>
          </section>

          {skills.length > 0 && (
            <section>
              <h3
                className="border-b pb-1 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary, borderColor: palette.softBorder }}
              >
                {labels.skills}
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md border px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: palette.softBg,
                      borderColor: palette.softBorder,
                      color: palette.primary,
                    }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3
              className="border-b pb-1 text-xs font-extrabold uppercase tracking-wider"
              style={{ color: palette.primary, borderColor: palette.softBorder }}
            >
              {labels.experiences}
            </h3>
            <div className="mt-2.5 space-y-3">
              {experiences.map((exp, idx) => (
                <div key={idx} className="cv-avoid-break">
                  <div className="flex flex-wrap justify-between gap-1 text-xs">
                    <strong style={{ color: palette.primary }}>
                      {exp.role} - {exp.company}
                    </strong>
                    <span className="font-semibold text-slate-500">
                      {exp.location} | {exp.period}
                    </span>
                  </div>
                  <ul className={`mt-1 list-disc space-y-0.5 pl-4 text-slate-700 ${textSize}`}>
                    {exp.achievements.filter(Boolean).map((a, aIdx) => (
                      <li key={aIdx}>{a}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <section>
              <h3
                className="border-b pb-1 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary, borderColor: palette.softBorder }}
              >
                {labels.education}
              </h3>
              <ul className={`mt-2 space-y-1 text-slate-700 ${textSize}`}>
                {education.map((edu, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}{" "}
                    {edu.year ? `(${edu.year})` : ""}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3
                className="border-b pb-1 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary, borderColor: palette.softBorder }}
              >
                {labels.languages}
              </h3>
              <ul className={`mt-2 space-y-1 text-slate-700 ${textSize}`}>
                {languages.map((langItem, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{langItem.name}</strong> : {langItem.level}
                  </li>
                ))}
              </ul>
              {certifications.length > 0 && (
                <p className="mt-2 text-[11px] text-slate-600">
                  <strong>{labels.certifications} :</strong> {certifications.join(" · ")}
                </p>
              )}
            </section>
          </div>

          {showReferencesFooter && (
            <p className="border-t border-slate-100 pt-2 text-[11px] italic text-slate-500">
              {labels.references}
            </p>
          )}
        </div>
      </div>
    );
  }

  // 3. MODÈLE IMPACT STRUCTURÉ (Panneau latéral doux à droite + jalons chronologiques)
  if (templateId === "creatif-impact") {
    return (
      <div
        {...sheetDataAttrs}
        className="cv-print-sheet grid grid-cols-12 overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        <div className={`col-span-8 flex flex-col justify-between p-5 sm:p-8 ${blockGap}`}>
          <div className={blockGap}>
            <header className="border-b pb-4" style={{ borderColor: palette.softBorder }}>
              <h2
                className="font-display text-2xl font-extrabold tracking-tight"
                style={{ color: palette.primary }}
              >
                {fullName}
              </h2>
              <p className="mt-1 text-sm font-bold" style={{ color: palette.secondary }}>
                {headline}
              </p>
            </header>

            <section>
              <h3
                className="mb-1.5 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.profile}
              </h3>
              <p className={`text-slate-700 ${textSize}`}>{summary}</p>
            </section>

            <section>
              <h3
                className="mb-2.5 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.experiences}
              </h3>
              <div className="space-y-3">
                {experiences.map((exp, idx) => (
                  <div key={idx} className="cv-avoid-break relative pl-4">
                    <span
                      className="absolute top-1.5 left-0 h-2 w-2 rounded-full"
                      style={{ backgroundColor: palette.primary }}
                    />
                    <div className="flex flex-wrap justify-between gap-1 text-xs">
                      <strong className="text-slate-900">
                        {exp.role} - {exp.company}
                      </strong>
                      <span className="font-semibold text-slate-500">
                        {exp.location} | {exp.period}
                      </span>
                    </div>
                    <ul className={`mt-1 list-disc space-y-0.5 pl-4 text-slate-700 ${textSize}`}>
                      {exp.achievements.filter(Boolean).map((a, aIdx) => (
                        <li key={aIdx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3
                className="mb-1.5 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.education}
              </h3>
              <ul className={`space-y-1 text-slate-700 ${textSize}`}>
                {education.map((edu, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}{" "}
                    {edu.year ? `(${edu.year})` : ""}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {showReferencesFooter && (
            <p className="border-t border-slate-100 pt-2 text-[11px] italic text-slate-500">
              {labels.references}
            </p>
          )}
        </div>

        <aside
          className="col-span-4 space-y-5 border-l p-4 sm:p-6"
          style={{ backgroundColor: palette.softBg, borderColor: palette.softBorder }}
        >
          {showPhoto && photoDataUrl && (
            <div className="flex justify-center">
              <img
                src={photoDataUrl}
                alt={fullName}
                className="h-24 w-20 rounded-xl border-2 object-cover shadow-xs"
                style={{ borderColor: palette.primary }}
              />
            </div>
          )}

          <div className="space-y-1 text-[11px] text-slate-700">
            <h3
              className="text-[11px] font-extrabold uppercase tracking-wider"
              style={{ color: palette.primary }}
            >
              Contact
            </h3>
            <p className="font-medium">{location}</p>
            <p className="font-medium">{phone}</p>
            <p className="break-all font-medium">{email}</p>
          </div>

          {skills.length > 0 && (
            <div>
              <h3
                className="mb-2 text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.skills}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md border bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800"
                    style={{ borderColor: palette.softBorder }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {languages.length > 0 && (
            <div>
              <h3
                className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.languages}
              </h3>
              <ul className="space-y-1 text-[11px] text-slate-700">
                {languages.map((l, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{l.name}</strong> : {l.level}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {certifications.length > 0 && (
            <div>
              <h3
                className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.certifications}
              </h3>
              <ul className="space-y-1 text-[11px] text-slate-700">
                {certifications.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    );
  }

  // 4. MODÈLE EUROPASS MODERNE UE (Lituanie / Portugal / Europe)
  if (templateId === "europass-ue") {
    return (
      <div
        {...sheetDataAttrs}
        className="cv-print-sheet overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-md"
      >
        <header className="flex items-center justify-between gap-4 bg-[#003399] p-6 text-white sm:p-8">
          <div className="min-w-0 flex-1">
            <span className="inline-block rounded bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-900">
              Europass · Curriculum Vitae
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-tight text-white">
              {fullName}
            </h2>
            <p className="mt-1 text-sm font-semibold text-blue-100">{headline}</p>
            <p className="mt-2 text-xs text-blue-100">
              {location} · {phone} · {email}
            </p>
          </div>
          {showPhoto && photoDataUrl && (
            <img
              src={photoDataUrl}
              alt={fullName}
              className="h-20 w-18 shrink-0 rounded-lg border-2 border-white/80 object-cover"
            />
          )}
        </header>

        <div className={`p-6 sm:p-8 ${blockGap}`}>
          {metaBadges.length > 0 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs font-semibold text-[#003399]">
              {metaBadges.join(" | ")}
            </div>
          )}

          <section>
            <h3 className="border-b-2 border-[#003399] pb-1 text-xs font-extrabold uppercase tracking-wider text-[#003399]">
              {labels.profile}
            </h3>
            <p className={`mt-2 text-slate-700 ${textSize}`}>{summary}</p>
          </section>

          <section>
            <h3 className="border-b-2 border-[#003399] pb-1 text-xs font-extrabold uppercase tracking-wider text-[#003399]">
              {labels.experiences}
            </h3>
            <div className="mt-2.5 space-y-3">
              {experiences.map((exp, idx) => (
                <div key={idx} className="cv-avoid-break grid gap-2 sm:grid-cols-12">
                  <div className="text-[11px] font-bold text-[#003399] sm:col-span-3">
                    {exp.period}
                    <span className="block font-normal text-slate-500">{exp.location}</span>
                  </div>
                  <div className="sm:col-span-9">
                    <strong className="text-xs text-slate-900">
                      {exp.role} | {exp.company}
                    </strong>
                    <ul className={`mt-1 list-disc space-y-0.5 pl-4 text-slate-700 ${textSize}`}>
                      {exp.achievements.filter(Boolean).map((a, aIdx) => (
                        <li key={aIdx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="border-b-2 border-[#003399] pb-1 text-xs font-extrabold uppercase tracking-wider text-[#003399]">
              {labels.education}
            </h3>
            <div className="mt-2 space-y-1.5">
              {education.map((edu, idx) => (
                <div key={idx} className={`grid gap-2 sm:grid-cols-12 ${textSize}`}>
                  <span className="font-bold text-[#003399] sm:col-span-3">
                    {edu.year || "-"}
                  </span>
                  <span className="text-slate-700 sm:col-span-9">
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Tableau officiel des langues CECRL / CEFR */}
          {languages.length > 0 && (
            <section>
              <h3 className="border-b-2 border-[#003399] pb-1 text-xs font-extrabold uppercase tracking-wider text-[#003399]">
                {labels.languages} (CECRL / CEFR)
              </h3>
              <table className="mt-2 w-full border-collapse border border-slate-200 text-left text-xs">
                <thead>
                  <tr className="bg-blue-50 text-[#003399]">
                    <th className="border border-slate-200 px-3 py-1.5 font-bold">
                      {labels.languageCol}
                    </th>
                    <th className="border border-slate-200 px-3 py-1.5 font-bold">
                      {labels.levelCol}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {languages.map((l, idx) => (
                    <tr key={idx}>
                      <td className="border border-slate-200 px-3 py-1.5 font-bold text-slate-900">
                        {l.name}
                      </td>
                      <td className="border border-slate-200 px-3 py-1.5 text-slate-700">
                        {l.level}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {skills.length > 0 && (
            <section>
              <h3 className="border-b-2 border-[#003399] pb-1 text-xs font-extrabold uppercase tracking-wider text-[#003399]">
                {labels.skills}
                {certifications.length > 0 ? ` & ${labels.certifications}` : ""}
              </h3>
              <p className={`mt-2 text-slate-700 ${textSize}`}>
                {[...skills, ...certifications].join(" · ")}
              </p>
            </section>
          )}
        </div>
      </div>
    );
  }

  // 5. MODÈLE ALLEMAGNE LEBENSLAUF TABULAIRE
  if (templateId === "allemagne-lebenslauf") {
    return (
      <div
        {...sheetDataAttrs}
        className="cv-print-sheet flex flex-col justify-between rounded-2xl border border-slate-300 bg-white p-6 shadow-md sm:p-9"
      >
        <div className={blockGap}>
          <header
            className="flex items-start justify-between gap-4 border-b-2 pb-4"
            style={{ borderColor: palette.primary }}
          >
            <div>
              <p
                className="text-[10px] font-extrabold uppercase tracking-widest"
                style={{ color: palette.secondary }}
              >
                Lebenslauf / Curriculum Vitae
              </p>
              <h2
                className="mt-1 font-display text-2xl font-extrabold tracking-tight"
                style={{ color: palette.primary }}
              >
                {fullName}
              </h2>
              <p className="mt-0.5 text-sm font-bold text-slate-700">{headline}</p>
              <p className="mt-2 text-xs text-slate-600">
                {location} · {phone} · {email}
              </p>
            </div>
            {showPhoto && photoDataUrl && (
              <img
                src={photoDataUrl}
                alt={fullName}
                className="h-22 w-18 shrink-0 rounded-md border border-slate-300 object-cover"
              />
            )}
          </header>

          {metaBadges.length > 0 && (
            <div
              className="rounded-lg border px-3.5 py-2 text-xs font-semibold"
              style={{
                backgroundColor: palette.softBg,
                borderColor: palette.softBorder,
                color: palette.primary,
              }}
            >
              {metaBadges.join(" | ")}
            </div>
          )}

          <section>
            <h3
              className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider"
              style={{ color: palette.primary }}
            >
              {labels.profile}
            </h3>
            <p className={`mt-2 text-slate-700 ${textSize}`}>{summary}</p>
          </section>

          <section>
            <h3
              className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider"
              style={{ color: palette.primary }}
            >
              {labels.experiences}
            </h3>
            <div className="mt-2.5 space-y-3">
              {experiences.map((exp, idx) => (
                <div key={idx} className="cv-avoid-break grid grid-cols-12 gap-3">
                  <div className="col-span-3 text-[11px] font-bold text-slate-600">
                    {exp.period}
                    <span className="block font-normal text-slate-500">{exp.location}</span>
                  </div>
                  <div className="col-span-9">
                    <strong className="text-xs text-slate-900">
                      {exp.role} | {exp.company}
                    </strong>
                    <ul className={`mt-1 list-disc space-y-0.5 pl-4 text-slate-700 ${textSize}`}>
                      {exp.achievements.filter(Boolean).map((a, aIdx) => (
                        <li key={aIdx}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3
              className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider"
              style={{ color: palette.primary }}
            >
              {labels.education}
            </h3>
            <div className="mt-2 space-y-1.5">
              {education.map((edu, idx) => (
                <div key={idx} className={`grid grid-cols-12 gap-3 ${textSize}`}>
                  <span className="col-span-3 font-bold text-slate-600">{edu.year || "-"}</span>
                  <span className="col-span-9 text-slate-700">
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3
              className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider"
              style={{ color: palette.primary }}
            >
              {labels.skills} &amp; {labels.languages}
            </h3>
            <div className={`mt-2 grid grid-cols-12 gap-3 ${textSize}`}>
              <span className="col-span-3 font-bold text-slate-600">{labels.languages}</span>
              <span className="col-span-9 text-slate-700">
                {languages.map((l) => `${l.name} (${l.level})`).join(" · ")}
              </span>
              <span className="col-span-3 font-bold text-slate-600">{labels.skills}</span>
              <span className="col-span-9 text-slate-700">{skills.join(" · ")}</span>
              {certifications.length > 0 && (
                <>
                  <span className="col-span-3 font-bold text-slate-600">
                    {labels.certifications}
                  </span>
                  <span className="col-span-9 text-slate-700">{certifications.join(" · ")}</span>
                </>
              )}
            </div>
          </section>
        </div>

        <p className="mt-6 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
          {location.split(",")[0] || "Ort"}, {new Date().toLocaleDateString(language === "en" ? "en-GB" : "fr-FR")}
        </p>
      </div>
    );
  }

  // 6. MODÈLE INTERNATIONAL VISA (Chine Visa Z / Russie HQS / Dubaï ÉAU)
  if (templateId === "international-visa") {
    return (
      <div
        {...sheetDataAttrs}
        className="cv-print-sheet rounded-2xl border border-slate-300 bg-white p-6 shadow-md sm:p-9"
      >
        <header
          className="flex items-start justify-between gap-4 border-b-2 pb-4"
          style={{ borderColor: palette.primary }}
        >
          <div className="min-w-0 flex-1">
            <h2
              className="font-display text-2xl font-extrabold uppercase tracking-tight"
              style={{ color: palette.primary }}
            >
              {fullName}
            </h2>
            <p className="mt-1 text-sm font-bold" style={{ color: palette.secondary }}>
              {headline}
            </p>
            <p className="mt-2 text-xs text-slate-600">
              {location} · {phone} · {email}
            </p>
          </div>
          {showPhoto && photoDataUrl && (
            <img
              src={photoDataUrl}
              alt={fullName}
              className="h-22 w-18 shrink-0 rounded-lg border border-slate-300 object-cover"
            />
          )}
        </header>

        <div className={`mt-4 ${blockGap}`}>
          {metaBadges.length > 0 && (
            <div
              className="rounded-xl border p-3 text-xs"
              style={{ backgroundColor: palette.softBg, borderColor: palette.softBorder }}
            >
              <p className="font-extrabold uppercase" style={{ color: palette.primary }}>
                {labels.eligibility}
              </p>
              <p className="mt-1 font-medium text-slate-800">{metaBadges.join(" | ")}</p>
            </div>
          )}

          <section>
            <h3
              className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider"
              style={{ color: palette.primary }}
            >
              {labels.profile}
            </h3>
            <p className={`mt-2 text-slate-700 ${textSize}`}>{summary}</p>
          </section>

          {skills.length > 0 && (
            <section>
              <h3
                className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.skills}
              </h3>
              <p className={`mt-2 font-medium text-slate-800 ${textSize}`}>
                {skills.join(" · ")}
              </p>
            </section>
          )}

          <section>
            <h3
              className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider"
              style={{ color: palette.primary }}
            >
              {labels.experiences}
            </h3>
            <div className="mt-2.5 space-y-3">
              {experiences.map((exp, idx) => (
                <div key={idx} className="cv-avoid-break">
                  <div className="flex flex-wrap justify-between gap-1 text-xs">
                    <strong className="text-slate-900">
                      {exp.role} - {exp.company}
                    </strong>
                    <span className="font-bold" style={{ color: palette.primary }}>
                      {exp.location} | {exp.period}
                    </span>
                  </div>
                  <ul className={`mt-1 list-disc space-y-0.5 pl-4 text-slate-700 ${textSize}`}>
                    {exp.achievements.filter(Boolean).map((a, aIdx) => (
                      <li key={aIdx}>{a}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <section>
              <h3
                className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.education}
              </h3>
              <ul className={`mt-2 space-y-1 text-slate-700 ${textSize}`}>
                {education.map((edu, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}{" "}
                    {edu.year ? `(${edu.year})` : ""}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3
                className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: palette.primary }}
              >
                {labels.languages}
              </h3>
              <ul className={`mt-2 space-y-1 text-slate-700 ${textSize}`}>
                {languages.map((l, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{l.name}</strong> : {l.level}
                  </li>
                ))}
              </ul>
              {certifications.length > 0 && (
                <p className="mt-2 text-[11px] text-slate-600">
                  <strong>{labels.certifications} :</strong> {certifications.join(" · ")}
                </p>
              )}
            </section>
          </div>
        </div>
      </div>
    );
  }

  // 7. MODÈLE ÉPURÉ MINIMALISTE (Suisse / Contemporain)
  if (templateId === "epure-suisse") {
    return (
      <div
        {...sheetDataAttrs}
        className="cv-print-sheet flex flex-col justify-between rounded-2xl border border-slate-300 bg-white p-6 shadow-md sm:p-10"
      >
        <div className={blockGap}>
          <header
            className="flex items-start justify-between gap-4 border-l-4 pl-4"
            style={{ borderColor: palette.primary }}
          >
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
                {fullName}
              </h2>
              <p className="mt-1 text-sm font-bold" style={{ color: palette.secondary }}>
                {headline}
              </p>
              <p className="mt-2 text-xs text-slate-600">
                {location} · {phone} · {email}
              </p>
            </div>
            {showPhoto && photoDataUrl && (
              <img
                src={photoDataUrl}
                alt={fullName}
                className="h-20 w-20 shrink-0 rounded-full border border-slate-200 object-cover"
              />
            )}
          </header>

          <section>
            <h3
              className="text-[11px] font-extrabold uppercase tracking-widest"
              style={{ color: palette.primary }}
            >
              {labels.profile}
            </h3>
            <p className={`mt-1.5 text-slate-700 ${textSize}`}>{summary}</p>
          </section>

          {skills.length > 0 && (
            <section>
              <h3
                className="text-[11px] font-extrabold uppercase tracking-widest"
                style={{ color: palette.primary }}
              >
                {labels.skills}
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: palette.softBg,
                      borderColor: palette.softBorder,
                      color: palette.primary,
                    }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3
              className="text-[11px] font-extrabold uppercase tracking-widest"
              style={{ color: palette.primary }}
            >
              {labels.experiences}
            </h3>
            <div className="mt-2.5 space-y-3">
              {experiences.map((exp, idx) => (
                <div key={idx} className="cv-avoid-break">
                  <div className="flex flex-wrap justify-between gap-1 text-xs">
                    <strong className="text-slate-900">
                      {exp.role} - {exp.company}
                    </strong>
                    <span className="font-semibold text-slate-500">
                      {exp.location} | {exp.period}
                    </span>
                  </div>
                  <ul className={`mt-1 list-disc space-y-0.5 pl-4 text-slate-700 ${textSize}`}>
                    {exp.achievements.filter(Boolean).map((a, aIdx) => (
                      <li key={aIdx}>{a}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-4 border-t border-slate-100 pt-3 sm:grid-cols-2">
            <section>
              <h3
                className="text-[11px] font-extrabold uppercase tracking-widest"
                style={{ color: palette.primary }}
              >
                {labels.education}
              </h3>
              <ul className={`mt-1.5 space-y-1 text-slate-700 ${textSize}`}>
                {education.map((edu, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{edu.degree}</strong> - {edu.school}{" "}
                    {edu.year ? `(${edu.year})` : ""}
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h3
                className="text-[11px] font-extrabold uppercase tracking-widest"
                style={{ color: palette.primary }}
              >
                {labels.languages}
              </h3>
              <ul className={`mt-1.5 space-y-1 text-slate-700 ${textSize}`}>
                {languages.map((l, idx) => (
                  <li key={idx}>
                    <strong className="text-slate-900">{l.name}</strong> : {l.level}
                  </li>
                ))}
              </ul>
              {certifications.length > 0 && (
                <p className="mt-2 text-[11px] text-slate-600">
                  <strong>{labels.certifications} :</strong> {certifications.join(" · ")}
                </p>
              )}
            </section>
          </div>
        </div>

        {showReferencesFooter && (
          <p className="mt-4 border-t border-slate-100 pt-2 text-[11px] italic text-slate-500">
            {labels.references}
          </p>
        )}
      </div>
    );
  }

  // 8, 9, 10 : MODÈLES ATS STRICTS SANS PHOTO (canadien-ats, usa-ats, uk-anz-standard)
  const isCenteredUs = templateId === "usa-ats";
  const isUkAnz = templateId === "uk-anz-standard";
  const isCanada = templateId === "canadien-ats";

  return (
    <div
      {...sheetDataAttrs}
      className="cv-print-sheet rounded-2xl border border-slate-300 bg-white p-6 shadow-md sm:p-9"
    >
      <header
        className={`border-b-2 border-slate-900 pb-3.5 ${isCenteredUs ? "text-center" : ""}`}
      >
        <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-slate-950">
          {fullName}
        </h2>
        <p className="mt-0.5 text-sm font-bold text-[#0F2A4A]">{headline}</p>
        <p className="mt-1.5 text-xs text-slate-700">
          {location} | {phone} | {email}
        </p>
      </header>

      <div className={`mt-4 ${blockGap}`}>
        {metaBadges.length > 0 && (isCanada || isUkAnz) && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-800">
            {metaBadges.join(" | ")}
          </div>
        )}

        <section>
          <h3 className="border-b border-slate-300 pb-0.5 text-xs font-extrabold uppercase tracking-wider text-slate-950">
            {labels.profile}
          </h3>
          <p className={`mt-1.5 text-slate-800 ${textSize}`}>{summary}</p>
        </section>

        {skills.length > 0 && (
          <section>
            <h3 className="border-b border-slate-300 pb-0.5 text-xs font-extrabold uppercase tracking-wider text-slate-950">
              {labels.skills}
            </h3>
            <p className={`mt-1.5 font-medium text-slate-800 ${textSize}`}>
              {skills.join(" | ")}
            </p>
          </section>
        )}

        <section>
          <h3 className="border-b border-slate-300 pb-0.5 text-xs font-extrabold uppercase tracking-wider text-slate-950">
            {labels.experiences}
          </h3>
          <div className="mt-2 space-y-2.5">
            {experiences.map((exp, idx) => (
              <div key={idx} className="cv-avoid-break">
                <div className="flex flex-wrap justify-between gap-1 text-xs">
                  <strong className="text-slate-950">
                    {exp.role}, {exp.company}
                  </strong>
                  <span className="font-semibold text-slate-600">
                    {exp.location} | {exp.period}
                    {isCanada && (exp.weeklyHours || programMeta?.weeklyHours)
                      ? ` (${exp.weeklyHours || programMeta?.weeklyHours})`
                      : ""}
                  </span>
                </div>
                <ul className={`mt-1 list-disc space-y-0.5 pl-4 text-slate-800 ${textSize}`}>
                  {exp.achievements.filter(Boolean).map((a, aIdx) => (
                    <li key={aIdx}>{a}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="border-b border-slate-300 pb-0.5 text-xs font-extrabold uppercase tracking-wider text-slate-950">
            {labels.education}
          </h3>
          <ul className={`mt-1.5 space-y-1 text-slate-800 ${textSize}`}>
            {education.map((edu, idx) => (
              <li key={idx}>
                <strong className="text-slate-950">{edu.degree}</strong> | {edu.school}{" "}
                {edu.year ? `(${edu.year})` : ""}
              </li>
            ))}
          </ul>
        </section>

        {(languages.length > 0 || certifications.length > 0) && (
          <section className="grid gap-3 sm:grid-cols-2">
            {languages.length > 0 && (
              <div>
                <h3 className="border-b border-slate-300 pb-0.5 text-xs font-extrabold uppercase tracking-wider text-slate-950">
                  {labels.languages}
                </h3>
                <ul className={`mt-1.5 space-y-0.5 text-slate-800 ${textSize}`}>
                  {languages.map((l, idx) => (
                    <li key={idx}>
                      <strong>{l.name}</strong>: {l.level}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {certifications.length > 0 && (
              <div>
                <h3 className="border-b border-slate-300 pb-0.5 text-xs font-extrabold uppercase tracking-wider text-slate-950">
                  {labels.certifications}
                </h3>
                <p className={`mt-1.5 text-slate-800 ${textSize}`}>
                  {certifications.join(" · ")}
                </p>
              </div>
            )}
          </section>
        )}

        {(isUkAnz || showReferencesFooter || standardCountry === "nouvelle-zelande") && (
          <p className="border-t border-slate-200 pt-2 text-[11px] italic text-slate-600">
            {labels.references}
          </p>
        )}
      </div>
    </div>
  );
}
