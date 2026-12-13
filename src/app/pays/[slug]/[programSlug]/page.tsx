import type { Metadata } from "next";
import { getProgramBySlug } from "@/db/repository";
import { buildLanguageAlternates } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { ProgramDetailView } from "@/components/views/program-detail-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; programSlug: string }>;
}): Promise<Metadata> {
  const { slug, programSlug } = await params;
  const program = await getProgramBySlug(programSlug);
  if (!program) return { title: "Programme introuvable" };

  return {
    title: program.seoTitle,
    description: program.seoDescription,
    alternates: buildLanguageAlternates(
      `/pays/${slug}/${programSlug}`,
      `/en/countries/${slug}/${programSlug}`,
      "fr",
      await resolveRequestSiteUrl()
    ),
    openGraph: {
      type: "website",
      locale: "fr_FR",
      alternateLocale: ["en_US"],
      title: program.seoTitle,
      description: program.seoDescription,
    },
  };
}

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string; programSlug: string }>;
}) {
  const { slug, programSlug } = await params;
  return <ProgramDetailView locale="fr" slug={slug} programSlug={programSlug} />;
}
