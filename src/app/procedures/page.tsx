import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { ProceduresView } from "@/components/views/procedures-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "procedures",
  "fr",
  "/procedures",
  "/en/procedures"
);

export default async function ProceduresPage({
  searchParams,
}: {
  searchParams: Promise<{ geo?: string }>;
}) {
  const sp = await searchParams;
  return <ProceduresView locale="fr" geo={sp.geo} />;
}
