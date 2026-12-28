import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  getSupportSettings,
  getUserById,
  updateSupportSettings,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import {
  cloneDefaultSupportSettings,
  validateWhatsAppPhone,
} from "@/lib/support-config";

export const dynamic = "force-dynamic";

async function ensureAdmin() {
  const session = await getCurrentSession();
  if (!session) {
    return {
      error: apiError("UNAUTHORIZED", "Connexion administrateur requise.", 401),
    };
  }
  const user = await getUserById(session.userId, { bypassCache: true });
  if (!user || !isAdminRole(user.role)) {
    return {
      error: apiError("FORBIDDEN", "Accès réservé aux administrateurs.", 403),
    };
  }
  return { session, user };
}

function revalidateSupportRoutes() {
  try {
    revalidatePath("/", "layout");
  } catch {
    // Ignoré hors contexte serveur Next.js
  }
  for (const p of ["/", "/en", "/admin", "/en/admin", "/tarifs", "/en/pricing"]) {
    try {
      revalidatePath(p);
    } catch {
      // Ignoré hors contexte serveur Next.js
    }
  }
}

export async function GET() {
  const guard = await ensureAdmin();
  if ("error" in guard && guard.error) return guard.error;

  const support = await getSupportSettings({ bypassCache: true });
  return apiSuccess({ support });
}

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_support"),
    whatsappEnabled: z.boolean().optional(),
    whatsappPhone: z.string().max(40).optional(),
    supportTeamNameFr: z.string().trim().min(2).max(80).optional(),
    supportTeamNameEn: z.string().trim().min(2).max(80).optional(),
    responseTimeLabelFr: z.string().trim().min(2).max(90).optional(),
    responseTimeLabelEn: z.string().trim().min(2).max(90).optional(),
    welcomeMessageFr: z.string().trim().min(6).max(320).optional(),
    welcomeMessageEn: z.string().trim().min(6).max(320).optional(),
    defaultPrefillFr: z.string().trim().min(4).max(240).optional(),
    defaultPrefillEn: z.string().trim().min(4).max(240).optional(),
  }),
  z.object({
    action: z.literal("reset_defaults"),
    keepPhone: z.boolean().optional(),
  }),
]);

export async function PATCH(request: Request) {
  const guard = await ensureAdmin();
  if ("error" in guard && guard.error) return guard.error;

  try {
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Vérifie les champs de configuration du support WhatsApp.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const adminEmail = guard.user.email;
    const data = parsed.data;

    if (data.action === "reset_defaults") {
      const current = await getSupportSettings({ bypassCache: true });
      const defaults = cloneDefaultSupportSettings();
      const updated = await updateSupportSettings({
        whatsappEnabled: data.keepPhone ? current.whatsappEnabled : defaults.whatsappEnabled,
        whatsappPhone: data.keepPhone ? current.whatsappPhone : defaults.whatsappPhone,
        supportTeamNameFr: defaults.supportTeamNameFr,
        supportTeamNameEn: defaults.supportTeamNameEn,
        responseTimeLabelFr: defaults.responseTimeLabelFr,
        responseTimeLabelEn: defaults.responseTimeLabelEn,
        welcomeMessageFr: defaults.welcomeMessageFr,
        welcomeMessageEn: defaults.welcomeMessageEn,
        defaultPrefillFr: defaults.defaultPrefillFr,
        defaultPrefillEn: defaults.defaultPrefillEn,
        updatedBy: adminEmail,
      });
      revalidateSupportRoutes();
      return apiSuccess(
        { support: updated },
        "Textes du support WhatsApp réinitialisés aux valeurs par défaut."
      );
    }

    const current = await getSupportSettings({ bypassCache: true });
    const rawPhone =
      data.whatsappPhone !== undefined ? data.whatsappPhone.trim() : current.whatsappPhone;
    const nextEnabled =
      data.whatsappEnabled !== undefined ? data.whatsappEnabled : current.whatsappEnabled;

    let normalizedPhone = "";
    if (rawPhone) {
      const phoneCheck = validateWhatsAppPhone(rawPhone);
      if (!phoneCheck.valid) {
        return apiError(
          "VALIDATION_ERROR",
          phoneCheck.errorFr || "Numéro WhatsApp international invalide.",
          400,
          { whatsappPhone: [phoneCheck.errorFr || "Numéro WhatsApp international invalide."] }
        );
      }
      normalizedPhone = phoneCheck.normalized;
    } else if (nextEnabled) {
      const msg =
        "Saisis un numéro WhatsApp international valide pour activer le bouton support.";
      return apiError("VALIDATION_ERROR", msg, 400, {
        whatsappPhone: [msg],
      });
    }

    const updated = await updateSupportSettings({
      whatsappEnabled: nextEnabled && Boolean(normalizedPhone),
      whatsappPhone: normalizedPhone,
      supportTeamNameFr: data.supportTeamNameFr ?? current.supportTeamNameFr,
      supportTeamNameEn: data.supportTeamNameEn ?? current.supportTeamNameEn,
      responseTimeLabelFr: data.responseTimeLabelFr ?? current.responseTimeLabelFr,
      responseTimeLabelEn: data.responseTimeLabelEn ?? current.responseTimeLabelEn,
      welcomeMessageFr: data.welcomeMessageFr ?? current.welcomeMessageFr,
      welcomeMessageEn: data.welcomeMessageEn ?? current.welcomeMessageEn,
      defaultPrefillFr: data.defaultPrefillFr ?? current.defaultPrefillFr,
      defaultPrefillEn: data.defaultPrefillEn ?? current.defaultPrefillEn,
      updatedBy: adminEmail,
    });

    revalidateSupportRoutes();
    return apiSuccess(
      { support: updated },
      updated.whatsappEnabled
        ? "Support WhatsApp activé et appliqué immédiatement sur le site."
        : "Configuration du support WhatsApp enregistrée (bouton masqué sur le site)."
    );
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Erreur lors de la sauvegarde de la configuration WhatsApp.",
      500
    );
  }
}
