import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { PricingView } from "@/components/views/pricing-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "pricing",
  "fr",
  "/tarifs",
  "/en/pricing"
);

export default function PricingPage() {
  return <PricingView locale="fr" />;
}
