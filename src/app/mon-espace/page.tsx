import type { Metadata } from "next";
import {
  getUserById,
  listCountries,
  listCvProfilesByUser,
  listJobs,
  listOrders,
  listPrograms,
} from "@/db/repository";
import { getCurrentSession, toPublicUser } from "@/lib/auth";
import type { PublicUser } from "@/types/domain";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { AccountPortalClient } from "@/components/account-portal-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon Espace Candidat | Offres, CV & Procédures",
  robots: { index: false, follow: false },
};

export default async function MyAccountPage() {
  const session = await getCurrentSession().catch(() => null);
  const [countries, programs, jobs] = await Promise.all([
    listCountries(),
    listPrograms(),
    listJobs(),
  ]);

  let safeUser: PublicUser | null = null;
  let cvs: Awaited<ReturnType<typeof listCvProfilesByUser>> = [];
  let orders: Awaited<ReturnType<typeof listOrders>> = [];

  if (session) {
    const user = await getUserById(session.userId);
    if (user && user.emailVerified) {
      safeUser = toPublicUser(user);
      [cvs, orders] = await Promise.all([
        listCvProfilesByUser(user.id),
        listOrders(user.id),
      ]);
    }
  }

  return (
    <div>
      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[{ label: "Accueil", href: "/" }, { label: "Mon espace" }]}
      />

      <AccountPortalClient
        initialUser={safeUser}
        initialCvs={cvs}
        initialOrders={orders}
        countries={countries}
        programs={programs}
        jobs={jobs}
      />
    </div>
  );
}
