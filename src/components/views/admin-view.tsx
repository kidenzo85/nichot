import { notFound } from "next/navigation";
import { checkNeonHealth } from "@/db";
import {
  getAnalyticsDashboardData,
  getPlatformPricingConfig,
  getPlatformStats,
  getSupportSettings,
  getSyncSettings,
  getUserById,
  listOpportunities,
  listPrograms,
  listRecentOrders,
  listSyncLogs,
  listUsers,
} from "@/db/repository";
import {
  getCurrentSession,
  hasValidAdminGateCookie,
  isAdminRole,
  isSuperAdminRole,
  toPublicUser,
} from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import { localizedHref } from "@/lib/i18n/routes";
import { getEmailServiceStatus } from "@/lib/mailer";
import { fetchVercelWebAnalytics } from "@/lib/vercel-analytics-api";
import type { AdminAnalyticsPayload } from "@/types/domain";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { AdminPanelClient } from "@/components/admin-panel-client";

export async function AdminView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const session = await getCurrentSession().catch(() => null);
  const sessionUser = session
    ? await getUserById(session.userId, { bypassCache: true }).catch(() => null)
    : null;
  const effectiveRole = sessionUser?.role ?? null;
  const isAdmin = isAdminRole(effectiveRole);

  if (!isAdmin) {
    const gateOpen = await hasValidAdminGateCookie().catch(() => false);
    if (!gateOpen) {
      notFound();
    }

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
          currentUserRole={null}
          currentUserId={null}
          initialUsers={[]}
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

  const isSuperAdmin = isSuperAdminRole(effectiveRole);

  const [
    settings,
    logs,
    dbHealth,
    stats,
    recentOrders,
    rawUsers,
    pricing,
    supportSettings,
    programs,
    opportunities,
    initialFirstPartyAnalytics,
    initialVercelAnalytics,
  ] = await Promise.all([
    getSyncSettings(),
    listSyncLogs(25),
    checkNeonHealth(),
    getPlatformStats(),
    listRecentOrders(20),
    isSuperAdmin ? listUsers() : Promise.resolve([]),
    getPlatformPricingConfig({ bypassCache: true }),
    getSupportSettings({ bypassCache: true }),
    listPrograms(undefined, { bypassCache: true }),
    listOpportunities({}, { bypassCache: true }),
    getAnalyticsDashboardData({
      range: "7d",
      localeFilter: "all",
      categoryFilter: "all",
      uiLocale: locale,
    }).catch(() => null),
    fetchVercelWebAnalytics({
      range: "7d",
      uiLocale: locale,
    }).catch(() => null),
  ]);

  const initialAnalytics: AdminAnalyticsPayload | null =
    initialFirstPartyAnalytics && initialVercelAnalytics
      ? {
          generatedAt: new Date().toISOString(),
          range: "7d",
          localeFilter: "all",
          categoryFilter: "all",
          firstParty: initialFirstPartyAnalytics,
          vercel: initialVercelAnalytics,
        }
      : null;

  const emailStatus = getEmailServiceStatus();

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
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A]">
            {isEn ? "Nichot Administration Console" : "Panneau d'Administration Nichot"}
          </h1>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              isSuperAdmin
                ? "bg-amber-100 text-amber-900"
                : "bg-emerald-100 text-emerald-900"
            }`}
          >
            {isSuperAdmin
              ? isEn
                ? "Super Admin"
                : "Super Admin"
              : isEn
                ? "Admin"
                : "Admin"}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {isEn
            ? "Track visits and actions, manage automatic sync intervals, platform pricing, WhatsApp support, bilingual jobs or guides, and revenue."
            : "Analyse les visites et actions, pilote la fréquence de mise à jour automatique, configure les tarifs et le support WhatsApp, publie des offres ou articles et suis les revenus."}
        </p>
      </header>

      <AdminPanelClient
        isAdminAuthenticated={true}
        currentUserRole={effectiveRole}
        currentUserId={sessionUser?.id ?? null}
        initialUsers={rawUsers.map(toPublicUser)}
        initialSettings={settings}
        initialLogs={logs}
        initialDbHealth={dbHealth}
        initialEmailStatus={emailStatus}
        initialStats={{
          countriesCount: stats.countriesCount,
          programsCount: stats.programsCount,
          opportunitiesCount: stats.opportunitiesCount,
          jobsCount: stats.jobsCount,
          blogPostsCount: stats.blogPostsCount,
          ordersCount: stats.ordersCount,
          totalRevenueEur: stats.totalRevenueEur,
          totalRevenueXaf: stats.totalRevenueXaf,
        }}
        initialOrders={recentOrders}
        initialPricing={pricing}
        initialSupport={supportSettings}
        initialAnalytics={initialAnalytics}
        initialProgramPricing={programs.map((p) => ({
          id: p.id,
          slug: p.slug,
          countrySlug: p.countrySlug,
          name: p.name,
          category: p.category,
          isPaidGuide: p.isPaidGuide,
          guidePriceEur: p.guidePriceEur,
          guidePriceXaf: p.guidePriceXaf,
          updatedAt: p.updatedAt,
        }))}
        initialOpportunityPricing={opportunities.map((o) => ({
          id: o.id,
          slug: o.slug,
          countrySlug: o.countrySlug,
          title: o.title,
          category: o.category,
          isPaidGuide: o.isPaidGuide ?? true,
          guidePriceEur: o.guidePriceEur ?? pricing.products.opportunity_pack.eur,
          guidePriceXaf: o.guidePriceXaf ?? pricing.products.opportunity_pack.xaf,
          updatedAt: o.updatedAt,
        }))}
      />
    </div>
  );
}
