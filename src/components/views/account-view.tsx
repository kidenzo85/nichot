import {
  getUserById,
  listCountries,
  listCvProfilesByUser,
  listJobApplicationsByUser,
  listJobs,
  listOrders,
  listPrograms,
} from "@/db/repository";
import { getCurrentSession, toPublicUser } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import {
  localizeCountries,
  localizeJobs,
  localizePrograms,
} from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import type { PublicUser } from "@/types/domain";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { AccountPortalClient } from "@/components/account-portal-client";

export async function AccountView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const session = await getCurrentSession().catch(() => null);
  const [rawCountries, rawPrograms, rawJobs] = await Promise.all([
    listCountries(),
    listPrograms(),
    listJobs(),
  ]);

  const countries = localizeCountries(rawCountries, locale);
  const programs = localizePrograms(rawPrograms, locale);
  const jobs = localizeJobs(rawJobs, locale);

  let safeUser: PublicUser | null = null;
  let cvs: Awaited<ReturnType<typeof listCvProfilesByUser>> = [];
  let orders: Awaited<ReturnType<typeof listOrders>> = [];
  let applications: Awaited<ReturnType<typeof listJobApplicationsByUser>> = [];

  if (session) {
    const user = await getUserById(session.userId, { bypassCache: true });
    if (user && user.emailVerified) {
      safeUser = toPublicUser(user);
      [cvs, orders, applications] = await Promise.all([
        listCvProfilesByUser(user.id),
        listOrders(user.id),
        listJobApplicationsByUser(user.id, user.email),
      ]);
    }
  }

  return (
    <div>
      <PageBreadcrumb
        backHref={localizedHref("home", locale)}
        backLabel={isEn ? "<- Back to home" : "<- Retour à l'accueil"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "My Account" : "Mon espace" },
        ]}
      />

      <AccountPortalClient
        initialUser={safeUser}
        initialCvs={cvs}
        initialOrders={orders}
        initialApplications={applications}
        countries={countries}
        programs={programs}
        jobs={jobs}
      />
    </div>
  );
}
