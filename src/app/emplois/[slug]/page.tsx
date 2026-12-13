import type { Metadata } from "next";
import { getJobBySlugOrId } from "@/db/repository";
import { buildLanguageAlternates } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { JobDetailView } from "@/components/views/job-detail-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJobBySlugOrId(slug);
  if (!job) return { title: "Offre introuvable" };

  return {
    title: `${job.title} - ${job.company} (${job.city})`,
    description: job.description,
    keywords: job.keywords,
    alternates: buildLanguageAlternates(
      `/emplois/${job.slug}`,
      `/en/jobs/${job.slug}`,
      "fr",
      await resolveRequestSiteUrl()
    ),
    openGraph: {
      type: "website",
      locale: "fr_FR",
      alternateLocale: ["en_US"],
      title: `${job.title} - ${job.company}`,
      description: job.description,
    },
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <JobDetailView locale="fr" slug={slug} />;
}
