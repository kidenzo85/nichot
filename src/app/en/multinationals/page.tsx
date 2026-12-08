import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { MultinationalsView } from "@/components/views/multinationals-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "multinationals",
  "en",
  "/implantations",
  "/en/multinationals"
);

export default async function EnglishMultinationalsPage({
  searchParams,
}: {
  searchParams: Promise<{ geo?: string }>;
}) {
  const sp = await searchParams;
  return <MultinationalsView locale="en" geo={sp.geo} />;
}
