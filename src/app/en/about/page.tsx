import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/i18n/keywords";
import { AboutView } from "@/components/views/about-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata(
  "about",
  "en",
  "/a-propos",
  "/en/about"
);

export default function EnglishAboutPage() {
  return <AboutView locale="en" />;
}
