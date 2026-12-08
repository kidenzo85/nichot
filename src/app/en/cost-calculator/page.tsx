import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { SimulatorView } from "@/components/views/simulator-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "simulator",
  "en",
  "/simulateur",
  "/en/cost-calculator"
);

export default async function EnglishCostCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ program?: string; geo?: string }>;
}) {
  const sp = await searchParams;
  return <SimulatorView locale="en" program={sp.program} geo={sp.geo} />;
}
