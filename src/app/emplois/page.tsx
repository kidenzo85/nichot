import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { JobsListView } from "@/components/views/jobs-list-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "jobs",
  "fr",
  "/emplois",
  "/en/jobs"
);

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ country?: string; program?: string; q?: string; geo?: string }>;
}) {
  const sp = await searchParams;
  return (
    <JobsListView
      locale="fr"
      country={sp.country}
      program={sp.program}
      q={sp.q}
      geo={sp.geo}
    />
  );
}
