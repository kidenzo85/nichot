import type { Metadata } from "next";
import { checkNeonHealth } from "@/db";
import {
  getSyncSettings,
  listBlogPosts,
  listCountries,
  listJobs,
  listOrders,
  listPrograms,
  listSyncLogs,
} from "@/db/repository";
import { getCurrentSession } from "@/lib/auth";
import { getEmailServiceStatus } from "@/lib/mailer";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { AdminPanelClient } from "@/components/admin-panel-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administration Nichot | Synchronisation & Contenus",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const session = await getCurrentSession().catch(() => null);
  const isAdmin = session?.role === "admin";

  if (!isAdmin) {
    return (
      <div>
        <PageBreadcrumb
          backHref="/"
          backLabel="← Retour à l'accueil"
          items={[{ label: "Accueil", href: "/" }, { label: "Administration" }]}
        />
        <AdminPanelClient
          isAdminAuthenticated={false}
          initialSettings={null}
          initialLogs={[]}
          initialDbHealth={null}
          initialEmailStatus={null}
          initialStats={null}
          initialOrders={[]}
        />
      </div>
    );
  }

  const [settings, logs, dbHealth, countries, programs, jobs, posts, orders] =
    await Promise.all([
      getSyncSettings(),
      listSyncLogs(25),
      checkNeonHealth(),
      listCountries(),
      listPrograms(),
      listJobs(),
      listBlogPosts(true),
      listOrders(),
    ]);

  const emailStatus = getEmailServiceStatus();

  const totalRevenueEur = orders
    .filter((o) => o.status === "paid")
    .reduce((sum, o) => sum + o.amountEur, 0);
  const totalRevenueXaf = orders
    .filter((o) => o.status === "paid")
    .reduce((sum, o) => sum + o.amountXaf, 0);

  return (
    <div>
      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour au site public"
        items={[{ label: "Accueil", href: "/" }, { label: "Administration" }]}
      />

      <header className="mb-8">
        <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A]">
          Panneau d&apos;Administration Nichot
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pilote la fréquence de mise à jour automatique (« X minutes »), publie des offres ou
          articles du guide et suis les revenus.
        </p>
      </header>

      <AdminPanelClient
        isAdminAuthenticated={true}
        initialSettings={settings}
        initialLogs={logs}
        initialDbHealth={dbHealth}
        initialEmailStatus={emailStatus}
        initialStats={{
          countriesCount: countries.length,
          programsCount: programs.length,
          jobsCount: jobs.length,
          blogPostsCount: posts.length,
          ordersCount: orders.length,
          totalRevenueEur,
          totalRevenueXaf,
        }}
        initialOrders={orders.slice(0, 20)}
      />
    </div>
  );
}
