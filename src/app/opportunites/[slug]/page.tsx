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
  if (!opp) return { title: "Opportunité introuvable" };

  return {
    title: opp.seoTitle,
    description: opp.seoDescription,
    alternates: buildLanguageAlternates(
      `/opportunites/${slug}`,
      `/en/opportunities/${slug}`,
      "fr",
      await resolveRequestSiteUrl()
    ),
    openGraph: {
      type: "website",
      locale: "fr_FR",
      alternateLocale: ["en_US"],
      title: opp.seoTitle,
      description: opp.seoDescription,
    },
  };
}

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <OpportunityDetailView locale="fr" slug={slug} />;
}
