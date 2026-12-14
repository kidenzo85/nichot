import { apiSuccess } from "@/lib/api-response";
import { setAdminGateCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  await setAdminGateCookie();
  return apiSuccess({ unlocked: true }, "Accès authentification prêt.");
}
