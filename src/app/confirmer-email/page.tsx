import type { Metadata } from "next";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { VerifyEmailClient } from "@/components/verify-email-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Confirmation d'adresse e-mail",
  robots: { index: false, follow: false },
};

export default async function ConfirmEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const sp = await searchParams;
  const initialEmail = typeof sp.email === "string" ? sp.email : "";

  return (
    <div>
      <PageBreadcrumb
        backHref="/mon-espace"
        backLabel="← Retour à mon espace"
        items={[
          { label: "Accueil", href: "/" },
          { label: "Mon espace", href: "/mon-espace" },
          { label: "Confirmation e-mail" },
        ]}
      />

      <VerifyEmailClient initialEmail={initialEmail} />
    </div>
  );
}
