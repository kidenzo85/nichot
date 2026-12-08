import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { CountriesListView } from "@/components/views/countries-list-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "countries",
  "en",
  "/pays",
  "/en/countries"
);

export default async function EnglishCountriesPage({
  searchParams,
}: {
  searchParams: Promise<{ geo?: string }>;
}) {
  const sp = await searchParams;
  return <CountriesListView locale="en" geo={sp.geo} />;
}
