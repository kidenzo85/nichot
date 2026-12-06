import { z } from "zod";
import {
  createOrder,
  getProgramBySlug,
  getUserById,
  updateUserProfile,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession } from "@/lib/auth";
import type { OrderRecord } from "@/types/domain";

const checkoutSchema = z.object({
  productType: z.enum(["cv_pro", "program_pack", "horizon_pass", "expert_review"]),
  productRef: z.string().min(1).default("general"),
  email: z.string().email("Adresse e-mail requise pour le reçu."),
  currency: z.enum(["EUR", "XAF", "CAD", "USD"]).default("XAF"),
  paymentMethod: z.enum(["mobile_money", "card", "simulation"]).default("mobile_money"),
});

const PRODUCT_PRICING: Record<
  OrderRecord["productType"],
  { eur: number; xaf: number; label: string }
> = {
  cv_pro: { eur: 8, xaf: 4900, label: "Pass CV Pro (10 exports ATS + lettres)" },
  program_pack: { eur: 25, xaf: 14900, label: "Pack Procédure Guidée Pays" },
  horizon_pass: { eur: 39, xaf: 24900, label: "Pass Horizon Tout-Accès (3 mois)" },
  expert_review: { eur: 79, xaf: 49000, label: "Vérification Express Dossier & CV" },
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Vérifiez les informations de paiement.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    let amountEur = PRODUCT_PRICING[parsed.data.productType].eur;
    let amountXaf = PRODUCT_PRICING[parsed.data.productType].xaf;

    if (parsed.data.productType === "program_pack") {
      const program = await getProgramBySlug(parsed.data.productRef);
      if (!program) {
        return apiError("NOT_FOUND", "Programme demandé introuvable.", 404);
      }
      amountEur = program.guidePriceEur;
      amountXaf = program.guidePriceXaf;
    }

    const session = await getCurrentSession();
    const nowIso = new Date().toISOString();
    const referenceCode = `NCH-${new Date().getFullYear()}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    const order: OrderRecord = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: session?.userId ?? null,
      email: parsed.data.email.trim().toLowerCase(),
      productType: parsed.data.productType,
      productRef: parsed.data.productRef,
      amountEur,
      amountXaf,
      currency: parsed.data.currency,
      paymentMethod: parsed.data.paymentMethod,
      status: "paid",
      referenceCode,
      createdAt: nowIso,
    };

    await createOrder(order);

    // Accorder immédiatement les droits à l'utilisateur connecté
    if (session) {
      const user = await getUserById(session.userId);
      if (user) {
        if (parsed.data.productType === "cv_pro") {
          await updateUserProfile(user.id, {
            cvCredits: user.cvCredits + 10,
          });
        } else if (parsed.data.productType === "program_pack") {
          const nextSlugs = Array.from(
            new Set([...user.unlockedProgramSlugs, parsed.data.productRef])
          );
          await updateUserProfile(user.id, {
            unlockedProgramSlugs: nextSlugs,
            cvCredits: user.cvCredits + 2,
          });
        } else if (parsed.data.productType === "horizon_pass") {
          await updateUserProfile(user.id, {
            hasAllAccessPass: true,
            cvCredits: user.cvCredits + 20,
          });
        } else if (parsed.data.productType === "expert_review") {
          await updateUserProfile(user.id, {
            cvCredits: user.cvCredits + 5,
          });
        }
      }
    }

    return apiSuccess(
      {
        order,
        unlocked: true,
        requiresLoginToSync: !session,
      },
      "Paiement confirmé ! Votre accès est activé.",
      201
    );
  } catch {
    return apiError("INTERNAL_ERROR", "Erreur lors de la validation de la commande.", 500);
  }
}
