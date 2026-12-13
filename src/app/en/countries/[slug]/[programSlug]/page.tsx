import type { Metadata } from "next";
import { getProgramBySlug } from "@/db/repository";
import { localizeProgram } from "@/lib/i18n/data-en";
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
  const rawProgram = await getProgramBySlug(programSlug);
  if (!rawProgram) return { title: "Program not found" };

  const program = localizeProgram(rawProgram, "en");
  return {
    title: program.seoTitle,
    description: program.seoDescription,
    alternates: buildLanguageAlternates(
      `/pays/${slug}/${programSlug}`,
      `/en/countries/${slug}/${programSlug}`,
      "en",
      await resolveRequestSiteUrl()
    ),
    openGraph: {
      type: "website",
      locale: "en_US",
      alternateLocale: ["fr_FR"],
      title: program.seoTitle,
      description: program.seoDescription,
    },
  };
}

export default async function EnglishProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string; programSlug: string }>;
}) {
  const { slug, programSlug } = await params;
  return <ProgramDetailView locale="en" slug={slug} programSlug={programSlug} />;
}
