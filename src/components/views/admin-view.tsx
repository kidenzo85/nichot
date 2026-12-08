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
import type { Locale } from "@/lib/i18n/config";
import { localizedHref } from "@/lib/i18n/routes";
import { getEmailServiceStatus } from "@/lib/mailer";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { AdminPanelClient } from "@/components/admin-panel-client";

export async function AdminView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const session = await getCurrentSession().catch(() => null);
  const isAdmin = session?.role === "admin";

  if (!isAdmin) {
    return (
      <div>
        <PageBreadcrumb
          backHref={localizedHref("home", locale)}
          backLabel={isEn ? "<- Back to home" : "<- Retour à l'accueil"}
          items={[
            { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
            { label: isEn ? "Administration" : "Administration" },
          ]}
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
        backHref={localizedHref("home", locale)}
        backLabel={isEn ? "<- Back to public site" : "<- Retour au site public"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "Administration" : "Administration" },
        ]}
      />

      <header className="mb-8">
        <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A]">
          {isEn ? "Nichot Administration Console" : "Panneau d'Administration Nichot"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEn
            ? "Manage automatic sync intervals (every X minutes), publish bilingual jobs or guides, and track revenue."
            : "Pilote la fréquence de mise à jour automatique (« X minutes »), publie des offres ou articles du guide et suis les revenus."}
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
