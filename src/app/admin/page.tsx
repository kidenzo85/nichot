import type { Metadata } from "next";
import { buildLanguageAlternates, getSiteUrl } from "@/lib/i18n/routes";
import { AdminView } from "@/components/views/admin-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administration Nichot | Synchronisation & Contenus",
  robots: { index: false, follow: false },
  alternates: buildLanguageAlternates("/admin", "/en/admin", "fr", getSiteUrl()),
};

export default function AdminPage() {
  return <AdminView locale="fr" />;
}
