import { z } from "zod";
import {
  countSuperAdmins,
  getUserById,
  listUsers,
  updateUserRole,
} from "@/db/repository";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  getCurrentSession,
  isSuperAdminRole,
  toPublicUser,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

async function ensureSuperAdmin() {
  const session = await getCurrentSession();
  if (!session) {
    return {
      error: apiError("UNAUTHORIZED", "Connexion administrateur requise.", 401),
    };
  }

  const user = await getUserById(session.userId, { bypassCache: true });
  if (!user || !isSuperAdminRole(user.role)) {
    return {
      error: apiError(
        "FORBIDDEN",
        "Accès réservé au super administrateur.",
        403
      ),
    };
  }

  return { session, user };
}

export async function GET() {
  const guard = await ensureSuperAdmin();
  if ("error" in guard && guard.error) return guard.error;

  const allUsers = await listUsers();
  return apiSuccess({
    users: allUsers.map(toPublicUser),
  });
}

const patchRoleSchema = z.object({
  userId: z.string().min(1, "Identifiant utilisateur requis."),
  role: z.enum(["user", "admin", "super_admin"]),
});

export async function PATCH(request: Request) {
  const guard = await ensureSuperAdmin();
  if ("error" in guard && guard.error) return guard.error;

  try {
    const body = await request.json();
    const parsed = patchRoleSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Données de rôle invalides.",
        400,
        parsed.error.flatten().fieldErrors
      );
    }

    const targetUser = await getUserById(parsed.data.userId, { bypassCache: true });
    if (!targetUser) {
      return apiError("NOT_FOUND", "Utilisateur introuvable.", 404);
    }

    if (
      targetUser.role === "super_admin" &&
      parsed.data.role !== "super_admin"
    ) {
      const superAdminsCount = await countSuperAdmins();
      if (superAdminsCount <= 1) {
        return apiError(
          "LAST_SUPER_ADMIN",
          "Au moins un super administrateur doit rester actif. Définissez d'abord un autre super administrateur.",
          400
        );
      }
    }

    const updated = await updateUserRole(targetUser.id, parsed.data.role);
    if (!updated) {
      return apiError("NOT_FOUND", "Utilisateur introuvable.", 404);
    }

    const roleLabel =
      updated.role === "super_admin"
        ? "Super Administrateur"
        : updated.role === "admin"
          ? "Administrateur"
          : "Utilisateur";

    return apiSuccess(
      { user: toPublicUser(updated) },
      `Rôle de ${updated.email} mis à jour : ${roleLabel}.`
    );
  } catch {
    return apiError(
      "INTERNAL_ERROR",
      "Impossible de modifier le rôle de cet utilisateur.",
      500
    );
  }
}
