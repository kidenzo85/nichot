import type { Metadata } from "next";
import { buildLanguageAlternates, getSiteUrl } from "@/lib/i18n/routes";
import { VerifyEmailView } from "@/components/views/verify-email-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verify Email Address",
  robots: { index: false, follow: false },
  alternates: buildLanguageAlternates(
    "/confirmer-email",
    "/en/verify-email",
    "en",
    getSiteUrl()
  ),
};

export default async function EnglishVerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const sp = await searchParams;
  const initialEmail = typeof sp.email === "string" ? sp.email : "";
  return <VerifyEmailView locale="en" email={initialEmail} />;
}
