import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { CvStudioView } from "@/components/views/cv-studio-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "cvStudio",
  "en",
  "/cv-studio",
  "/en/cv-studio"
);

export default async function EnglishCvStudioPage({
  searchParams,
}: {
  searchParams: Promise<{
    standard?: string;
    country?: string;
    jobId?: string;
    program?: string;
    profession?: string;
    mode?: string;
    cvId?: string;
    receipt?: string;
  }>;
}) {
  const sp = await searchParams;
  return (
    <CvStudioView
      locale="en"
      standard={sp.standard}
      country={sp.country}
      jobId={sp.jobId}
      program={sp.program}
      profession={sp.profession}
      mode={sp.mode}
      cvId={sp.cvId}
      receipt={sp.receipt}
    />
  );
}
