import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { OpportunitiesListView } from "@/components/views/opportunities-list-view";
import type { OpportunityCategory } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "opportunities",
  "en",
  "/opportunites",
  "/en/opportunities"
);

export default async function EnglishOpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; country?: string; geo?: string }>;
}) {
  const params = await searchParams;
  const rawCat = params.category;
  const initialCategory: OpportunityCategory | "all" =
    rawCat === "etudes" ||
    rawCat === "bourse" ||
    rawCat === "visiteur" ||
    rawCat === "affaires"
      ? rawCat
      : "all";

  return (
    <OpportunitiesListView
      locale="en"
      initialCategory={initialCategory}
      initialCountrySlug={params.country || "all"}
      geo={params.geo}
    />
  );
}
