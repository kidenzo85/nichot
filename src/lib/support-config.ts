import type { SupportSettingsRecord } from "@/types/domain";

export const DEFAULT_SUPPORT_TEAM_NAME_FR = "Support Nichot";
export const DEFAULT_SUPPORT_TEAM_NAME_EN = "Nichot Support";
export const DEFAULT_RESPONSE_TIME_FR = "Réponse rapide (Lun-Sam, 8h-20h)";
export const DEFAULT_RESPONSE_TIME_EN = "Fast reply (Mon-Sat, 8am-8pm)";
export const DEFAULT_WELCOME_MESSAGE_FR =
  "Besoin d'aide pour un CV, un paiement, une offre d'emploi ou une procédure officielle ? Écris-nous directement sur WhatsApp.";
export const DEFAULT_WELCOME_MESSAGE_EN =
  "Need help with a resume, payment, job application, or official visa checklist? Message our team directly on WhatsApp.";
export const DEFAULT_PREFILL_FR =
  "Bonjour l'équipe Nichot, j'ai besoin d'assistance concernant :";
export const DEFAULT_PREFILL_EN =
  "Hello Nichot team, I need assistance regarding:";

export interface WhatsAppPhoneValidationResult {
  valid: boolean;
  normalized: string;
  digits: string;
  errorFr?: string;
  errorEn?: string;
}

/**
 * Nettoie un numéro de téléphone saisi par l'administrateur vers le format international E.164 (+XXXXXXXX).
 * Retourne une chaîne vide si la saisie est vide.
 */
export function sanitizeWhatsAppPhone(raw: string | null | undefined): string {
  if (!raw) return "";
  let trimmed = raw.trim();
  if (!trimmed) return "";

  // Remplace le préfixe international "00" par "+"
  if (trimmed.startsWith("00")) {
    trimmed = `+${trimmed.slice(2)}`;
  }

  // Conserve uniquement les chiffres (le préfixe "+" sera ajouté à la normalisation)
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";

  return `+${digits}`;
}

/**
 * Valide un numéro WhatsApp au format international E.164 (8 à 15 chiffres avec indicatif pays).
 */
export function validateWhatsAppPhone(
  raw: string | null | undefined
): WhatsAppPhoneValidationResult {
  const input = (raw ?? "").trim();
  if (!input) {
    return {
      valid: false,
      normalized: "",
      digits: "",
      errorFr: "Saisis un numéro WhatsApp avec l'indicatif pays (ex : +237 6 90 00 00 00).",
      errorEn: "Enter a WhatsApp number with country code (e.g. +237 6 90 00 00 00).",
    };
  }

  // Refuse les caractères non téléphoniques (lettres, symboles inattendus)
  if (/[^0-9+\s().-]/.test(input)) {
    return {
      valid: false,
      normalized: "",
      digits: "",
      errorFr: "Le numéro ne doit contenir que des chiffres et le préfixe international (+).",
      errorEn: "The number may only contain digits and the international (+) prefix.",
    };
  }

  const normalized = sanitizeWhatsAppPhone(input);
  const digits = normalized.replace(/\D/g, "");

  if (digits.startsWith("0")) {
    return {
      valid: false,
      normalized,
      digits,
      errorFr:
        "Inclue l'indicatif pays sans le zéro initial (ex : +237690000000 ou +33612345678).",
      errorEn:
        "Include the country code without a leading zero (e.g. +237690000000 or +33612345678).",
    };
  }

  if (digits.length < 8 || digits.length > 15) {
    return {
      valid: false,
      normalized,
      digits,
      errorFr:
        "Un numéro WhatsApp international valide comporte entre 8 et 15 chiffres (indicatif pays inclus).",
      errorEn:
        "A valid international WhatsApp number must contain between 8 and 15 digits (including country code).",
    };
  }

  return {
    valid: true,
    normalized: `+${digits}`,
    digits,
  };
}

/**
 * Formate proprement un numéro E.164 pour l'affichage utilisateur (+237 690 000 000).
 */
export function formatWhatsAppPhoneDisplay(raw: string | null | undefined): string {
  const validation = validateWhatsAppPhone(raw);
  if (!validation.valid) return (raw ?? "").trim();

  const d = validation.digits;
  // Indicatifs courants à 3 chiffres (Afrique centrale/ouest, etc.)
  const threeDigitCodes = ["237", "241", "225", "221", "229", "228", "242", "243", "212", "213", "216", "370", "351", "971"];
  for (const code of threeDigitCodes) {
    if (d.startsWith(code) && d.length > code.length + 3) {
      const rest = d.slice(code.length);
      return `+${code} ${groupPhoneDigits(rest)}`;
    }
  }

  // Indicatif 1 chiffre (Canada / USA)
  if (d.startsWith("1") && d.length === 11) {
    return `+1 ${d.slice(1, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  }

  // Indicatifs 2 chiffres (France, UK, Allemagne, Belgique, Suisse, etc.)
  const twoDigitCodes = ["33", "32", "41", "44", "49", "34", "39", "31", "61", "64", "86", "27", "20"];
  for (const code of twoDigitCodes) {
    if (d.startsWith(code) && d.length > code.length + 3) {
      const rest = d.slice(code.length);
      return `+${code} ${groupPhoneDigits(rest)}`;
    }
  }

  // Repli générique lisible
  return `+${groupPhoneDigits(d)}`;
}

function groupPhoneDigits(digits: string): string {
  if (digits.length <= 4) return digits;
  if (digits.length === 9) {
    return `${digits.slice(0, 1)} ${digits.slice(1, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 8) {
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6)}`;
  }
  return digits.replace(/(\d{3})(?=\d)/g, "$1 ").trim();
}

/**
 * Construit le lien officiel WhatsApp (https://wa.me/<digits>?text=...).
 * Retourne null si le numéro n'est pas valide.
 */
export function buildWhatsAppUrl(
  phone: string | null | undefined,
  message?: string | null
): string | null {
  const validation = validateWhatsAppPhone(phone);
  if (!validation.valid) return null;

  const base = `https://wa.me/${validation.digits}`;
  const trimmedMsg = (message ?? "").trim();
  if (!trimmedMsg) return base;

  return `${base}?text=${encodeURIComponent(trimmedMsg)}`;
}

/**
 * Vérifie si le widget de support WhatsApp doit être affiché sur le site public.
 */
export function isWhatsAppSupportActive(
  config: Partial<SupportSettingsRecord> | null | undefined
): boolean {
  if (!config || !config.whatsappEnabled) return false;
  return validateWhatsAppPhone(config.whatsappPhone).valid;
}

function resolveEnvDefaultWhatsAppPhone(): string {
  const raw =
    process.env.SUPPORT_WHATSAPP_NUMBER?.trim() ||
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP_NUMBER?.trim() ||
    "";
  const validation = validateWhatsAppPhone(raw);
  return validation.valid ? validation.normalized : "";
}

export function cloneDefaultSupportSettings(): SupportSettingsRecord {
  const envPhone = resolveEnvDefaultWhatsAppPhone();
  return {
    id: "default",
    whatsappEnabled: Boolean(envPhone),
    whatsappPhone: envPhone,
    supportTeamNameFr: DEFAULT_SUPPORT_TEAM_NAME_FR,
    supportTeamNameEn: DEFAULT_SUPPORT_TEAM_NAME_EN,
    responseTimeLabelFr: DEFAULT_RESPONSE_TIME_FR,
    responseTimeLabelEn: DEFAULT_RESPONSE_TIME_EN,
    welcomeMessageFr: DEFAULT_WELCOME_MESSAGE_FR,
    welcomeMessageEn: DEFAULT_WELCOME_MESSAGE_EN,
    defaultPrefillFr: DEFAULT_PREFILL_FR,
    defaultPrefillEn: DEFAULT_PREFILL_EN,
    updatedBy: null,
    updatedAt: new Date(0).toISOString(),
  };
}

export function normalizeSupportSettings(
  input?: Partial<SupportSettingsRecord> | null
): SupportSettingsRecord {
  const defaults = cloneDefaultSupportSettings();
  if (!input) return defaults;

  const sanitizedPhone = sanitizeWhatsAppPhone(input.whatsappPhone);
  const hasValidPhone = validateWhatsAppPhone(sanitizedPhone).valid;

  const cleanText = (val: unknown, fallback: string, maxLen: number): string => {
    if (typeof val !== "string") return fallback;
    const trimmed = val.trim();
    if (!trimmed) return fallback;
    return trimmed.slice(0, maxLen);
  };

  return {
    id: "default",
    whatsappEnabled:
      typeof input.whatsappEnabled === "boolean"
        ? input.whatsappEnabled && hasValidPhone
        : defaults.whatsappEnabled,
    whatsappPhone: hasValidPhone ? sanitizedPhone : "",
    supportTeamNameFr: cleanText(input.supportTeamNameFr, defaults.supportTeamNameFr, 80),
    supportTeamNameEn: cleanText(input.supportTeamNameEn, defaults.supportTeamNameEn, 80),
    responseTimeLabelFr: cleanText(input.responseTimeLabelFr, defaults.responseTimeLabelFr, 90),
    responseTimeLabelEn: cleanText(input.responseTimeLabelEn, defaults.responseTimeLabelEn, 90),
    welcomeMessageFr: cleanText(input.welcomeMessageFr, defaults.welcomeMessageFr, 320),
    welcomeMessageEn: cleanText(input.welcomeMessageEn, defaults.welcomeMessageEn, 320),
    defaultPrefillFr: cleanText(input.defaultPrefillFr, defaults.defaultPrefillFr, 240),
    defaultPrefillEn: cleanText(input.defaultPrefillEn, defaults.defaultPrefillEn, 240),
    updatedBy: typeof input.updatedBy === "string" ? input.updatedBy : null,
    updatedAt:
      typeof input.updatedAt === "string" && input.updatedAt.trim()
        ? input.updatedAt
        : defaults.updatedAt,
  };
}

export const WHATSAPP_COUNTRY_CODE_PRESETS = [
  { flag: "🇨🇲", label: "CM", code: "+237" },
  { flag: "🇬🇦", label: "GA", code: "+241" },
  { flag: "🇨🇮", label: "CI", code: "+225" },
  { flag: "🇸🇳", label: "SN", code: "+221" },
  { flag: "🇫🇷", label: "FR", code: "+33" },
  { flag: "🇨🇦", label: "CA", code: "+1" },
] as const;
