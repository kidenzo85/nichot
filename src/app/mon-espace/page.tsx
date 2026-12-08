import type { Metadata } from "next";
import { buildLanguageAlternates, getSiteUrl } from "@/lib/i18n/routes";
import { AccountView } from "@/components/views/account-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon Espace Candidat | Offres, CV & Procédures",
  robots: { index: false, follow: false },
  alternates: buildLanguageAlternates("/mon-espace", "/en/account", "fr", getSiteUrl()),
};

export default function MyAccountPage() {
  return <AccountView locale="fr" />;
}
