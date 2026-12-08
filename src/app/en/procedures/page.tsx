import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { ProceduresView } from "@/components/views/procedures-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "procedures",
  "en",
  "/procedures",
  "/en/procedures"
);

export default function EnglishProceduresPage() {
  return <ProceduresView locale="en" />;
}
