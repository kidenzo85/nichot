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

export default function ProceduresPage() {
  return <ProceduresView locale="fr" />;
}
