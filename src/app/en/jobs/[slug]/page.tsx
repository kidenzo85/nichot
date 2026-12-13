import type { Metadata } from "next";
import { getJobBySlugOrId } from "@/db/repository";
import { localizeJob } from "@/lib/i18n/data-en";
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
  const rawJob = await getJobBySlugOrId(slug);
  if (!rawJob) return { title: "Job opening not found" };

  const job = localizeJob(rawJob, "en");
  return {
    title: `${job.title} - ${job.company} (${job.city})`,
    description: job.description,
    keywords: job.keywords,
    alternates: buildLanguageAlternates(
      `/emplois/${job.slug}`,
      `/en/jobs/${job.slug}`,
      "en",
      await resolveRequestSiteUrl()
    ),
    openGraph: {
      type: "website",
      locale: "en_US",
      alternateLocale: ["fr_FR"],
      title: `${job.title} - ${job.company}`,
      description: job.description,
    },
  };
}

export default async function EnglishJobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <JobDetailView locale="en" slug={slug} />;
}
