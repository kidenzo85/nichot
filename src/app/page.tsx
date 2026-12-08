import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { HomeView } from "@/components/views/home-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata("home", "fr", "/", "/en");

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ geo?: string }>;
}) {
  const sp = await searchParams;
  return <HomeView locale="fr" geo={sp.geo} />;
}
