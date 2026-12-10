import { listJobs } from "@/db/repository";
import { apiSuccess } from "@/lib/api-response";
import type { JobScope } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const countrySlug = searchParams.get("country") ?? undefined;
  const scopeParam = searchParams.get("scope") ?? "all";
  const sector = searchParams.get("sector") ?? undefined;
  const visaOnly = searchParams.get("visa") === "true";
  const query = searchParams.get("q") ?? undefined;

  const jobScope: JobScope | "all" =
    scopeParam === "international" || scopeParam === "local" ? scopeParam : "all";

  const results = await listJobs({
    countrySlug,
    jobScope,
    sector,
    visaOnly,
    query,
  });

  const res = apiSuccess(results, undefined, 200, { total: results.length });
  res.headers.set("Cache-Control", "public, s-maxage=300, stale-while-revalidate=900");
  return res;
}
