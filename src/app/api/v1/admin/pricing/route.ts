import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  getPlatformPricingConfig,
  getUserById,
  listOpportunities,
  listPrograms,
  updateOpportunityPricing,
  updatePlatformPricingConfig,
  updateProgramPricing,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import { cloneDefaultPlatformPricing } from "@/lib/pricing-defaults";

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

function revalidatePricingRoutes() {
  const paths = [
    "/",
    "/en",
    "/tarifs",
    "/en/pricing",
    "/pricing.md",
    "/llms.txt",
    "/llms-full.txt",
    "/a-propos",
    "/en/about",
    "/cv-studio",
    "/en/cv-studio",
    "/pays",
    "/en/countries",
    "/procedures",
    "/en/procedures",
    "/opportunites",
    "/en/opportunities",
    "/emplois",
    "/en/jobs",
    "/simulateur",
    "/en/cost-calculator",
  ];
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {
      // Ignoré hors contexte serveur Next.js
    }
  }
  try {
    revalidatePath("/", "layout");
  } catch {
    // Ignoré hors contexte serveur Next.js
  }
}

export async function GET() {
  const guard = await ensureAdmin();
  if ("error" in guard && guard.error) return guard.error;

  const [pricing, programs, opportunities] = await Promise.all([
    getPlatformPricingConfig({ bypassCache: true }),
    listPrograms(undefined, { bypassCache: true }),
    listOpportunities({}, { bypassCache: true }),
  ]);

  return apiSuccess({
    pricing,
    programs: programs.map((p) => ({
      id: p.id,
      slug: p.slug,
      countrySlug: p.countrySlug,
      name: p.name,
      category: p.category,
      isPaidGuide: p.isPaidGuide,
      guidePriceEur: p.guidePriceEur,
      guidePriceXaf: p.guidePriceXaf,
      updatedAt: p.updatedAt,
    })),
    opportunities: opportunities.map((o) => ({
      id: o.id,
      slug: o.slug,
      countrySlug: o.countrySlug,
      title: o.title,
      category: o.category,
      isPaidGuide: o.isPaidGuide ?? true,
      guidePriceEur: o.guidePriceEur ?? pricing.products.opportunity_pack.eur,
      guidePriceXaf: o.guidePriceXaf ?? pricing.products.opportunity_pack.xaf,
      updatedAt: o.updatedAt,
    })),
  });
}

const productPatchSchema = z.object({
  eur: z.number().min(0).max(50000).optional(),
  xaf: z.number().min(0).max(50000000).optional(),
  creditsGranted: z.number().int().min(0).max(1000).optional(),
  durationMonths: z.number().int().min(1).max(60).nullable().optional(),
  enabled: z.boolean().optional(),
  labelFr: z.string().trim().min(2).max(120).optional(),
  labelEn: z.string().trim().min(2).max(120).optional(),
  badgeFr: z.string().trim().min(2).max(80).optional(),
  badgeEn: z.string().trim().min(2).max(80).optional(),
  summaryFr: z.string().trim().min(4).max(320).optional(),
  summaryEn: z.string().trim().min(4).max(320).optional(),
});

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_platform"),
    products: z
      .object({
        cv_single: productPatchSchema.optional(),
        cv_pro: productPatchSchema.optional(),
        job_apply_single: productPatchSchema.optional(),
        simulator_single: productPatchSchema.optional(),
        monthly_pass: productPatchSchema.optional(),
        horizon_pass: productPatchSchema.optional(),
        expert_review: productPatchSchema.optional(),
        program_pack: productPatchSchema.optional(),
        opportunity_pack: productPatchSchema.optional(),
      })
      .optional(),
    exchangeRates: z
      .object({
        XAF: z.number().positive().max(100000).optional(),
        CAD: z.number().positive().max(1000).optional(),
        USD: z.number().positive().max(1000).optional(),
      })
      .optional(),
  }),
  z.object({
    action: z.literal("update_program"),
    slug: z.string().min(1),
    isPaidGuide: z.boolean().optional(),
    guidePriceEur: z.number().min(0).max(50000).optional(),
    guidePriceXaf: z.number().min(0).max(50000000).optional(),
  }),
  z.object({
    action: z.literal("update_opportunity"),
    slug: z.string().min(1),
    isPaidGuide: z.boolean().optional(),
    guidePriceEur: z.number().min(0).max(50000).optional(),
    guidePriceXaf: z.number().min(0).max(50000000).optional(),
  }),
  z.object({
    action: z.literal("apply_bulk_programs"),
    isPaidGuide: z.boolean().optional(),
    guidePriceEur: z.number().min(0).max(50000),
    guidePriceXaf: z.number().min(0).max(50000000),
  }),
  z.object({
    action: z.literal("apply_bulk_opportunities"),
    isPaidGuide: z.boolean().optional(),
    guidePriceEur: z.number().min(0).max(50000),
    guidePriceXaf: z.number().min(0).max(50000000),
  }),
  z.object({
    action: z.literal("update_premium_actions"),
    actions: z
      .object({
        cv_export: z.boolean().optional(),
        job_apply: z.boolean().optional(),
        simulator_breakdown: z.boolean().optional(),
        program_guides: z.boolean().optional(),
        opportunity_guides: z.boolean().optional(),
      })
      .refine((o) => Object.keys(o).length > 0, {
        message: "Au moins une action premium doit être précisée.",
      }),
  }),
  z.object({
    action: z.literal("reset_defaults"),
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
        "Vérifiez les montants et champs tarifaires saisis.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const adminEmail = guard.user.email;
    const data = parsed.data;

    if (data.action === "update_platform") {
      const updated = await updatePlatformPricingConfig({
        products: data.products,
        exchangeRates: data.exchangeRates,
        updatedBy: adminEmail,
      });
      revalidatePricingRoutes();
      return apiSuccess(
        { pricing: updated },
        "Tarifs globaux et taux de change enregistrés et appliqués immédiatement."
      );
    }

    if (data.action === "update_program") {
      const updated = await updateProgramPricing(data.slug, {
        isPaidGuide: data.isPaidGuide,
        guidePriceEur: data.guidePriceEur,
        guidePriceXaf: data.guidePriceXaf,
      });
      if (!updated) {
        return apiError("NOT_FOUND", "Programme introuvable.", 404);
      }
      revalidatePricingRoutes();
      try {
        revalidatePath(`/pays/${updated.countrySlug}/${updated.slug}`);
        revalidatePath(`/en/countries/${updated.countrySlug}/${updated.slug}`);
      } catch {
        // Ignoré hors contexte serveur Next.js
      }
      return apiSuccess(
        {
          program: {
            id: updated.id,
            slug: updated.slug,
            countrySlug: updated.countrySlug,
            name: updated.name,
            category: updated.category,
            isPaidGuide: updated.isPaidGuide,
            guidePriceEur: updated.guidePriceEur,
            guidePriceXaf: updated.guidePriceXaf,
            updatedAt: updated.updatedAt,
          },
        },
        `Tarif mis à jour pour « ${updated.name} ».`
      );
    }

    if (data.action === "update_opportunity") {
      const updated = await updateOpportunityPricing(data.slug, {
        isPaidGuide: data.isPaidGuide,
        guidePriceEur: data.guidePriceEur,
        guidePriceXaf: data.guidePriceXaf,
      });
      if (!updated) {
        return apiError("NOT_FOUND", "Opportunité introuvable.", 404);
      }
      revalidatePricingRoutes();
      try {
        revalidatePath(`/opportunites/${updated.slug}`);
        revalidatePath(`/en/opportunities/${updated.slug}`);
      } catch {
        // Ignoré hors contexte serveur Next.js
      }
      return apiSuccess(
        {
          opportunity: {
            id: updated.id,
            slug: updated.slug,
            countrySlug: updated.countrySlug,
            title: updated.title,
            category: updated.category,
            isPaidGuide: updated.isPaidGuide ?? true,
            guidePriceEur: updated.guidePriceEur ?? 15,
            guidePriceXaf: updated.guidePriceXaf ?? 9900,
            updatedAt: updated.updatedAt,
          },
        },
        `Tarif mis à jour pour « ${updated.title} ».`
      );
    }

    if (data.action === "apply_bulk_programs") {
      const allPrograms = await listPrograms(undefined, { bypassCache: true });
      const updatedPrograms = [];
      for (const prog of allPrograms) {
        const res = await updateProgramPricing(prog.slug, {
          isPaidGuide: data.isPaidGuide,
          guidePriceEur: data.guidePriceEur,
          guidePriceXaf: data.guidePriceXaf,
        });
        if (res) {
          updatedPrograms.push({
            id: res.id,
            slug: res.slug,
            countrySlug: res.countrySlug,
            name: res.name,
            category: res.category,
            isPaidGuide: res.isPaidGuide,
            guidePriceEur: res.guidePriceEur,
            guidePriceXaf: res.guidePriceXaf,
            updatedAt: res.updatedAt,
          });
        }
      }
      revalidatePricingRoutes();
      return apiSuccess(
        { programs: updatedPrograms },
        `Tarif appliqué aux ${updatedPrograms.length} programmes de la plateforme.`
      );
    }

    if (data.action === "apply_bulk_opportunities") {
      const allOpps = await listOpportunities({}, { bypassCache: true });
      const updatedOpps = [];
      for (const opp of allOpps) {
        const res = await updateOpportunityPricing(opp.slug, {
          isPaidGuide: data.isPaidGuide,
          guidePriceEur: data.guidePriceEur,
          guidePriceXaf: data.guidePriceXaf,
        });
        if (res) {
          updatedOpps.push({
            id: res.id,
            slug: res.slug,
            countrySlug: res.countrySlug,
            title: res.title,
            category: res.category,
            isPaidGuide: res.isPaidGuide ?? true,
            guidePriceEur: res.guidePriceEur ?? data.guidePriceEur,
            guidePriceXaf: res.guidePriceXaf ?? data.guidePriceXaf,
            updatedAt: res.updatedAt,
          });
        }
      }
      revalidatePricingRoutes();
      return apiSuccess(
        { opportunities: updatedOpps },
        `Tarif appliqué aux ${updatedOpps.length} opportunités de la plateforme.`
      );
    }

    if (data.action === "update_premium_actions") {
      const updated = await updatePlatformPricingConfig({
        premiumActions: data.actions,
        updatedBy: adminEmail,
      });
      revalidatePricingRoutes();
      return apiSuccess(
        { pricing: updated },
        "Accès premium mis à jour et appliqué immédiatement."
      );
    }

    const defaults = cloneDefaultPlatformPricing();
    const reset = await updatePlatformPricingConfig({
      products: defaults.products,
      exchangeRates: defaults.exchangeRates,
      updatedBy: adminEmail,
    });
    revalidatePricingRoutes();
    return apiSuccess(
      { pricing: reset },
      "Tarifs globaux et taux de change réinitialisés aux valeurs d'origine."
    );
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Erreur lors de la sauvegarde des tarifs.",
      500
    );
  }
}
