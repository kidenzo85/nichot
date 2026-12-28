import type {
  CvCountryStandard,
  CvEducationItem,
  CvExperienceItem,
  CvLanguageCode,
  CvLanguageItem,
  CvMode,
  CvProgramMeta,
  CvTemplateId,
} from "@/types/domain";

export interface CvFingerprintInput {
  standardCountry: CvCountryStandard | string;
  mode?: CvMode;
  templateId?: CvTemplateId | string | null;
  targetJobId?: string | null;
  targetProgramSlug?: string | null;
  cvLanguage?: CvLanguageCode | string | null;
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  headline?: string;
  summary?: string;
  experiences?: CvExperienceItem[];
  education?: CvEducationItem[];
  skills?: string[];
  certifications?: string[];
  languages?: CvLanguageItem[];
  programMeta?: CvProgramMeta;
}

function canonicalizeMeta(meta?: CvProgramMeta): Record<string, string> {
  if (!meta) return {};
  const entries = Object.entries(meta)
    .map(([key, val]) => [key, typeof val === "string" ? val.trim() : ""] as const)
    .filter(([, val]) => val.length > 0)
    .sort(([a], [b]) => a.localeCompare(b));
  return Object.fromEntries(entries);
}

function fnv1aHex(input: string, seed: number): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export function computeCvUnlockFingerprint(input: CvFingerprintInput): string {
  const mode: CvMode = input.mode ?? "free";
  const canonical = {
    standardCountry: String(input.standardCountry || "").trim(),
    mode,
    templateId: String(input.templateId || "").trim(),
    targetJobId: mode === "job" ? (input.targetJobId || "").trim() || null : null,
    targetProgramSlug:
      mode === "program" ? (input.targetProgramSlug || "").trim() || null : null,
    cvLanguage: String(input.cvLanguage || "fr").trim(),
    fullName: (input.fullName || "").trim() || "Candidat",
    email: ((input.email || "").trim() || "candidat@exemple.com").toLowerCase(),
    phone: (input.phone || "").trim() || "+237 600000000",
    location: (input.location || "").trim() || "Douala",
    headline: (input.headline || "").trim() || "Professionnel",
    summary: (input.summary || "").trim() || "Profil professionnel qualifié.",
    experiences: (input.experiences ?? []).map((e) => ({
      role: (e.role || "").trim(),
      company: (e.company || "").trim(),
      location: (e.location || "").trim(),
      period: (e.period || "").trim(),
      weeklyHours: (e.weeklyHours || "").trim(),
      achievements: (e.achievements ?? []).map((a) => a.trim()).filter(Boolean),
    })),
    education: (input.education ?? []).map((ed) => ({
      degree: (ed.degree || "").trim(),
      school: (ed.school || "").trim(),
      year: (ed.year || "").trim(),
    })),
    skills: (input.skills ?? []).map((s) => s.trim()).filter(Boolean),
    certifications: (input.certifications ?? []).map((c) => c.trim()).filter(Boolean),
    languages: (input.languages ?? []).map((l) => ({
      name: (l.name || "").trim(),
      level: (l.level || "").trim(),
    })),
    programMeta: canonicalizeMeta(input.programMeta),
  };

  const serialized = JSON.stringify(canonical);
  const h1 = fnv1aHex(serialized, 0x811c9dc5);
  const h2 = fnv1aHex(serialized.split("").reverse().join(""), 0x9e3779b9);
  const h3 = fnv1aHex(`${serialized.length}:${serialized}`, 0x85ebca6b);
  return `cvfp_${h1}${h2}${h3}`;
}

export const CV_SINGLE_MAX_REVISIONS = 2;
export const CV_SINGLE_REVISION_WINDOW_MS = 30 * 60_000;

/**
 * Empreinte d'identité stricte permettant d'autoriser une correction mineure
 * sur un CV déjà payé (coquille) tout en bloquant l'export du CV d'une autre personne.
 */
export function computeCvIdentitySignature(input: {
  standardCountry: string;
  fullName?: string;
  email?: string;
  phone?: string;
}): string {
  const canonical = {
    standardCountry: String(input.standardCountry || "").trim().toLowerCase(),
    fullName: (input.fullName || "").trim().replace(/\s+/g, " ").toLowerCase(),
    email: (input.email || "").trim().toLowerCase(),
    phone: (input.phone || "").replace(/[^\d+]/g, "").trim(),
  };
  const serialized = JSON.stringify(canonical);
  const h1 = fnv1aHex(serialized, 0x811c9dc5);
  const h2 = fnv1aHex(serialized.split("").reverse().join(""), 0x9e3779b9);
  return `cvid_${h1}${h2}`;
}

