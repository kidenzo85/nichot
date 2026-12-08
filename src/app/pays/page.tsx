import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { CountriesListView } from "@/components/views/countries-list-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "countries",
  "fr",
  "/pays",
  "/en/countries"
);

export default async function CountriesPage({
  searchParams,
}: {
  searchParams: Promise<{ geo?: string }>;
}) {
  const sp = await searchParams;
  return <CountriesListView locale="fr" geo={sp.geo} />;
}
