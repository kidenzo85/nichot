import type { Metadata } from "next";
import { buildLanguageAlternates, getSiteUrl } from "@/lib/i18n/routes";
import { AdminView } from "@/components/views/admin-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nichot Admin Console | Sync & Content Publishing",
  robots: { index: false, follow: false },
  alternates: buildLanguageAlternates("/admin", "/en/admin", "en", getSiteUrl()),
};

export default function EnglishAdminPage() {
  return <AdminView locale="en" />;
}
