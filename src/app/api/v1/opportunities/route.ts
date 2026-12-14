import { listOpportunities } from "@/db/repository";
import { apiSuccess } from "@/lib/api-response";
import type { OpportunityCategory } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const countrySlug = searchParams.get("country") || undefined;
  const category = (searchParams.get("category") || "all") as OpportunityCategory | "all";
  const query = searchParams.get("q") || undefined;

  const items = await listOpportunities({ countrySlug, category, query });
  return apiSuccess(items);
}
