import type { Locale } from "@/lib/i18n/config";
import { localizedHref } from "@/lib/i18n/routes";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { VerifyEmailClient } from "@/components/verify-email-client";

export function VerifyEmailView({
  locale,
  email,
}: {
  locale: Locale;
  email: string;
}) {
  const isEn = locale === "en";

  return (
    <div>
      <PageBreadcrumb
        backHref={localizedHref("account", locale)}
        backLabel={isEn ? "<- Back to my account" : "<- Retour à mon espace"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "My Account" : "Mon espace", href: localizedHref("account", locale) },
          { label: isEn ? "Verify email" : "Confirmation e-mail" },
        ]}
      />

      <VerifyEmailClient initialEmail={email} />
    </div>
  );
}
