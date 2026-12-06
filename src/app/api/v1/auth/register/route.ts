import { z } from "zod";
import { createUser, getUserByEmail } from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import type { UserRecord } from "@/types/domain";

const registerSchema = z.object({
  fullName: z.string().min(2, "Entrez votre nom complet."),
  email: z.string().email("Adresse e-mail invalide."),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères."),
  originCountry: z.string().default("cameroun"),
  targetCountry: z.string().default("canada"),
  profession: z.string().default(""),
  experienceYears: z.number().int().min(0).max(50).default(2),
  languages: z.array(z.string()).default(["Français"]),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Certains champs sont incomplets ou invalides.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const existing = await getUserByEmail(parsed.data.email);
    if (existing) {
      return apiError(
        "EMAIL_ALREADY_EXISTS",
        "Un compte existe déjà avec cette adresse e-mail.",
        409
      );
    }

    const nowIso = new Date().toISOString();
    const passwordHash = await hashPassword(parsed.data.password);
    const user: UserRecord = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      email: parsed.data.email.trim().toLowerCase(),
      passwordHash,
      fullName: parsed.data.fullName.trim(),
      role: "user",
      originCountry: parsed.data.originCountry,
      targetCountry: parsed.data.targetCountry,
      profession: parsed.data.profession.trim(),
      experienceYears: parsed.data.experienceYears,
      languages: parsed.data.languages,
      cvCredits: 1,
      hasAllAccessPass: false,
      unlockedProgramSlugs: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await createUser(user);
    await setSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    return apiSuccess(
      {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        cvCredits: user.cvCredits,
        hasAllAccessPass: user.hasAllAccessPass,
        unlockedProgramSlugs: user.unlockedProgramSlugs,
      },
      "Compte créé avec succès. 1 crédit CV offert !",
      201
    );
  } catch {
    return apiError("INTERNAL_ERROR", "Erreur serveur lors de l'inscription.", 500);
  }
}
