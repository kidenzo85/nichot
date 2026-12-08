import type { Metadata } from "next";
import { buildLanguageAlternates, getSiteUrl } from "@/lib/i18n/routes";
import { VerifyEmailView } from "@/components/views/verify-email-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Confirmation d'adresse e-mail",
  robots: { index: false, follow: false },
  alternates: buildLanguageAlternates(
    "/confirmer-email",
    "/en/verify-email",
    "fr",
    getSiteUrl()
  ),
};

export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const sp = await searchParams;
  const initialEmail = typeof sp.email === "string" ? sp.email : "";
  return <VerifyEmailView locale="fr" email={initialEmail} />;
}
