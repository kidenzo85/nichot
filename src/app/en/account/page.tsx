import type { Metadata } from "next";
import { buildLanguageAlternates, getSiteUrl } from "@/lib/i18n/routes";
import { AccountView } from "@/components/views/account-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Candidate Portal | Jobs, Resumes & Work Visas",
  robots: { index: false, follow: false },
  alternates: buildLanguageAlternates(
    "/mon-espace",
    "/en/account",
    "en",
    getSiteUrl()
  ),
};

export default function EnglishAccountPage() {
  return <AccountView locale="en" />;
}
