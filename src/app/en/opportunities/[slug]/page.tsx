import type { Metadata } from "next";
import { getOpportunityBySlug } from "@/db/repository";
import { buildLanguageAlternates } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { OpportunityDetailView } from "@/components/views/opportunity-detail-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const opp = await getOpportunityBySlug(slug);
  if (!opp) return { title: "Opportunity not found" };

  return {
    title: opp.seoTitleEn,
    description: opp.seoDescriptionEn,
    alternates: buildLanguageAlternates(
      `/opportunites/${slug}`,
      `/en/opportunities/${slug}`,
      "en",
      await resolveRequestSiteUrl()
    ),
    openGraph: {
      type: "website",
      locale: "en_US",
      alternateLocale: ["fr_FR"],
      title: opp.seoTitleEn,
      description: opp.seoDescriptionEn,
    },
  };
}

export default async function EnglishOpportunityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <OpportunityDetailView locale="en" slug={slug} />;
}
