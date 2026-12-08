import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { VisaFreeView } from "@/components/views/visa-free-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "visaFree",
  "fr",
  "/sans-visa",
  "/en/visa-free"
);

export default async function VisaFreePage({
  searchParams,
}: {
  searchParams: Promise<{ geo?: string }>;
}) {
  const sp = await searchParams;
  return <VisaFreeView locale="fr" geo={sp.geo} />;
}
