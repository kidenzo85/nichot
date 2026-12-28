"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Coins,
  Database,
  MessageCircle,
  RefreshCw,
  Save,
  ShieldCheck,
  Users,
} from "lucide-react";
import { VISITOR_COUNTRY_OPTIONS } from "@/lib/geo-shared";
import { COUNTRY_NAME_EN_BY_SLUG, getLocalizedCountryLabel } from "@/lib/i18n/data-en";
import { DEFAULT_PLATFORM_PRICING } from "@/lib/pricing-defaults";
import {
  cloneDefaultSupportSettings,
  isWhatsAppSupportActive,
} from "@/lib/support-config";
import { useLocale } from "./locale-provider";
import { isAdminRole, isSuperAdminRole, type UserRole } from "@/lib/roles";
import { AdminAnalyticsDashboard } from "./admin-analytics-dashboard";
import { AdminSupportManager } from "./admin-support-manager";
import {
  AdminPricingManager,
  type AdminOpportunityPricingItem,
  type AdminProgramPricingItem,
} from "./admin-pricing-manager";
import type {
  AdminAnalyticsPayload,
  OrderRecord,
  PlatformPricingConfig,
  PublicUser,
  SupportSettingsRecord,
  SyncLogRecord,
  SyncSettingsRecord,
} from "@/types/domain";

interface AdminPanelClientProps {
  isAdminAuthenticated: boolean;
  currentUserRole?: UserRole | null;
  currentUserId?: string | null;
  initialUsers?: PublicUser[];
  initialSettings: SyncSettingsRecord | null;
  initialLogs: SyncLogRecord[];
  initialDbHealth: {
    connected: boolean;
    mode: string;
    latencyMs: number | null;
    message: string;
  } | null;
  initialEmailStatus?: {
    configured: boolean;
    mode: string;
    provider: string;
  } | null;
  initialStats: {
    countriesCount: number;
    programsCount: number;
    opportunitiesCount?: number;
    jobsCount: number;
    blogPostsCount: number;
    ordersCount: number;
    totalRevenueEur: number;
    totalRevenueXaf: number;
  } | null;
  initialOrders: OrderRecord[];
  initialPricing?: PlatformPricingConfig;
  initialSupport?: SupportSettingsRecord;
  initialProgramPricing?: AdminProgramPricingItem[];
  initialOpportunityPricing?: AdminOpportunityPricingItem[];
  initialAnalytics?: AdminAnalyticsPayload | null;
}

const PRESET_MINUTES = [60, 180, 360, 720, 1440];

export function AdminPanelClient({
  isAdminAuthenticated,
  currentUserRole = null,
  currentUserId = null,
  initialUsers = [],
  initialSettings,
  initialLogs,
  initialDbHealth,
  initialEmailStatus,
  initialStats,
  initialOrders,
  initialPricing = DEFAULT_PLATFORM_PRICING,
  initialSupport,
  initialProgramPricing = [],
  initialOpportunityPricing = [],
  initialAnalytics = null,
}: AdminPanelClientProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const isEn = locale === "en";
  const isSuperAdmin = isSuperAdminRole(currentUserRole);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [supportConfig, setSupportConfig] = useState<SupportSettingsRecord>(
    () => initialSupport ?? cloneDefaultSupportSettings()
  );
  const [users, setUsers] = useState<PublicUser[]>(initialUsers);
  const [userSearch, setUserSearch] = useState("");
  const [roleBusyUserId, setRoleBusyUserId] = useState<string | null>(null);
  const [roleNotice, setRoleNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [settings, setSettings] = useState(initialSettings);
  const [logs, setLogs] = useState(initialLogs);
  const [intervalMinutes, setIntervalMinutes] = useState(
    initialSettings?.intervalMinutes ?? 720
  );
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(
    initialSettings?.autoSyncEnabled ?? true
  );
  const [syncJobsEnabled, setSyncJobsEnabled] = useState(
    initialSettings?.syncJobsEnabled ?? true
  );
  const [syncProgramsEnabled, setSyncProgramsEnabled] = useState(
    initialSettings?.syncProgramsEnabled ?? true
  );
  const [syncBlogCacheEnabled, setSyncBlogCacheEnabled] = useState(
    initialSettings?.syncBlogCacheEnabled ?? true
  );
  const [syncOpportunitiesEnabled, setSyncOpportunitiesEnabled] = useState(
    initialSettings?.syncOpportunitiesEnabled ?? true
  );
  const [weeklyIntervalDays, setWeeklyIntervalDays] = useState(
    initialSettings?.weeklyIntervalDays ?? 7
  );

  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [countdownLabel, setCountdownLabel] = useState("");

  // Quick publish state (job / blog / multinational)
  const [activeTab, setActiveTab] = useState<
    "analytics" | "sync" | "pricing" | "support" | "publish" | "orders" | "users"
  >(initialAnalytics ? "analytics" : "sync");
  const [pubType, setPubType] = useState<"job" | "blog" | "multinational">("job");
  const [pubLocale, setPubLocale] = useState<"fr" | "en">(locale);
  const [pubTranslationGroup, setPubTranslationGroup] = useState("");
  const [pubPrimaryKeyword, setPubPrimaryKeyword] = useState("");
  const [pubSecondaryKeywords, setPubSecondaryKeywords] = useState("");
  const [pubTitle, setPubTitle] = useState("");
  const [pubSubtitle, setPubSubtitle] = useState("");
  const [pubContactEmail, setPubContactEmail] = useState("");
  const [pubCountry, setPubCountry] = useState("gabon");
  const [pubBody, setPubBody] = useState("");
  const [pubJobsCount, setPubJobsCount] = useState(250);
  const [pubNotice, setPubNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    const updateCountdown = () => {
      if (!settings.autoSyncEnabled) {
        setCountdownLabel(
          isEn ? "Automatic sync paused" : "Synchro automatique en pause"
        );
        return;
      }
      const diffSec = Math.max(
        0,
        Math.floor((new Date(settings.nextSyncAt).getTime() - Date.now()) / 1000)
      );
      const min = Math.floor(diffSec / 60);
      const sec = diffSec % 60;
      setCountdownLabel(
        diffSec === 0
          ? isEn
            ? "Ready to run"
            : "Prête à exécuter"
          : isEn
            ? `Next update in ${min}m ${sec}s`
            : `Prochaine mise à jour dans ${min}m ${sec}s`
      );
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [settings, isEn]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginEmail, password: loginPassword }),
    });
    const json = await res.json();
    if (!json.success) {
      setLoginError(
        json.error?.message || (isEn ? "Invalid credentials." : "Identifiants invalides.")
      );
      return;
    }
    if (!isAdminRole(json.data.role)) {
      setLoginError(
        isEn
          ? "This account does not have administrator privileges."
          : "Ce compte n'a pas les droits administrateur."
      );
      return;
    }
    router.refresh();
    window.location.reload();
  };

  const handleChangeUserRole = async (userId: string, nextRole: UserRole) => {
    setRoleBusyUserId(userId);
    setRoleNotice(null);
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role: nextRole }),
      });
      const json = await res.json();
      if (!json.success) {
        setRoleNotice({
          type: "error",
          text:
            json.error?.message ||
            (isEn ? "Unable to update role." : "Impossible de modifier ce rôle."),
        });
        return;
      }
      const updatedUser = json.data.user as PublicUser;
      setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
      setRoleNotice({
        type: "success",
        text:
          json.message ||
          (isEn
            ? `Updated role for ${updatedUser.email}.`
            : `Rôle mis à jour pour ${updatedUser.email}.`),
      });
    } catch {
      setRoleNotice({
        type: "error",
        text: isEn ? "Network error while updating role." : "Erreur réseau lors de la mise à jour.",
      });
    } finally {
      setRoleBusyUserId(null);
    }
  };

  const handleSaveSyncConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncBusy(true);
    setSyncNotice(null);
    try {
      const res = await fetch("/api/v1/admin/sync", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intervalMinutes: Number(intervalMinutes),
          autoSyncEnabled,
          syncJobsEnabled,
          syncProgramsEnabled,
          syncBlogCacheEnabled,
          syncOpportunitiesEnabled,
          weeklyIntervalDays: Number(weeklyIntervalDays),
        }),
      });
      const json = await res.json();
      if (json.success) {
        setSettings(json.data);
        setSyncNotice(
          isEn ? "Sync schedule saved." : json.message
        );
      } else {
        setSyncNotice(
          json.error?.message || (isEn ? "Error saving configuration." : "Erreur lors de l'enregistrement.")
        );
      }
    } finally {
      setSyncBusy(false);
    }
  };

  const handleTriggerSyncNow = async (scope: "jobs" | "weekly" = "jobs") => {
    setSyncBusy(true);
    setSyncNotice(null);
    try {
      const res = await fetch("/api/v1/admin/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope }),
      });
      const json = await res.json();
      if (json.success) {
        setSettings(json.data.settings);
        if (json.data.log) {
          setLogs((prev) => [json.data.log, ...prev]);
        }
        setSyncNotice(
          json.data.log?.summary ||
            (isEn ? "Synchronization completed." : "Synchronisation exécutée.")
        );
      }
    } finally {
      setSyncBusy(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPubNotice(null);

    const localMarkets = new Set(["cameroun", "gabon", "cote-divoire", "senegal"]);
    const countryLabel = isEn
      ? COUNTRY_NAME_EN_BY_SLUG[pubCountry] ?? pubCountry.toUpperCase()
      : pubCountry.toUpperCase();

    const payload =
      pubType === "job"
        ? {
            type: "job",
            title: pubTitle,
            company:
              pubSubtitle ||
              (isEn ? "Verified Partner Employer" : "Employeur Partenaire Vérifié"),
            countrySlug: pubCountry,
            city: countryLabel,
            jobScope: localMarkets.has(pubCountry) ? "local" : "international",
            visaSponsorship: !localMarkets.has(pubCountry),
            sector: isEn ? "International Mobility" : "Mobilité Internationale",
            contractType: isEn ? "Permanent Full-Time" : "CDI",
            salaryLabel: isEn ? "Competitive based on experience" : "Selon profil",
            description: pubBody,
            keywords: [pubCountry, isEn ? "Hiring" : "Recrutement"],
            applyUrl: isEn
              ? "https://nichot.vercel.app/en/jobs"
              : "https://nichot.vercel.app/emplois",
            contactEmail: pubContactEmail.trim() || undefined,
          }
        : pubType === "multinational"
          ? {
              type: "multinational",
              companyName: pubTitle,
              originCountry: "International",
              targetCountrySlug: pubCountry,
              city: pubSubtitle || countryLabel,
              sector: isEn
                ? "Industry, Tech & Infrastructure"
                : "Industrie, Tech & Infrastructures",
              investmentSummary: pubBody,
              estimatedJobsCount: Number(pubJobsCount) || 100,
              hiringTimeline: isEn ? "Actively hiring" : "Recrutement ouvert",
              targetProfiles: isEn
                ? [
                    "Qualified Engineers & Technicians",
                    "Logistics & Supply Chain",
                    "Finance & Operations",
                  ]
                : [
                    "Ingénieurs & Techniciens qualifiés",
                    "Logistique & Supply Chain",
                    "Gestion & Finance",
                  ],
            }
          : {
              type: "blog",
              locale: pubLocale,
              translationGroup: pubTranslationGroup.trim() || undefined,
              title: pubTitle,
              excerpt: pubSubtitle,
              contentMarkdown: pubBody,
              category: pubLocale === "en" ? "Country Guides" : "Guides Pays",
              countrySlug: pubCountry,
              primaryKeyword: pubPrimaryKeyword.trim() || pubTitle,
              secondaryKeywords: pubSecondaryKeywords
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean),
            };

    const res = await fetch("/api/v1/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (json.success) {
      setPubNotice(isEn ? `✓ Published (${json.message})` : `✓ ${json.message}`);
      setPubTitle("");
      setPubSubtitle("");
      setPubContactEmail("");
      setPubBody("");
      setPubTranslationGroup("");
      setPubPrimaryKeyword("");
      setPubSecondaryKeywords("");
    } else {
      setPubNotice(
        json.error?.message || (isEn ? "Publishing error." : "Erreur de publication.")
      );
    }
  };

  if (!isAdminAuthenticated) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xs">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#0F766E]">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          <span>
            {isEn ? "Protected Administrator Access" : "Accès Administrateur Protégé"}
          </span>
        </div>
        <h1 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
          {isEn ? "Admin Panel Sign In" : "Connexion Panneau Admin"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEn
            ? "Sign in with an administrator account to adjust the sync schedule (every X minutes) and publish bilingual content."
            : "Connectez-vous avec un compte administrateur pour régler la synchronisation toutes les « X minutes » et gérer le contenu."}
        </p>

        {loginError && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">
            {loginError}
          </p>
        )}

        <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
              {isEn ? "Admin Email" : "E-mail Admin"}
            </label>
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder={isEn ? "name@domain.com" : "nom@domaine.com"}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
              {isEn ? "Password" : "Mot de passe"}
            </label>
            <input
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[52px] w-full rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#1E3A5F]"
          >
            {isEn ? "Open Administration" : "Ouvrir l'administration"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* KPI & Neon PostgreSQL health */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-500">
            <Database className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
            <span>{isEn ? "Neon PostgreSQL Backend" : "Backend Neon PostgreSQL"}</span>
          </div>
          <p className="mt-2 font-display text-lg font-extrabold text-[#0F2A4A]">
            {initialDbHealth?.connected
              ? isEn
                ? "Connected (Cloud)"
                : "Connecté (Cloud)"
              : isEn
                ? "Local Preview"
                : "Aperçu Local"}
          </p>
          <p className="mt-1 text-xs text-slate-600">{initialDbHealth?.message}</p>
          <p className="mt-2 border-t border-slate-100 pt-2 text-xs font-semibold text-slate-700">
            {isEn ? "Gmail Email: " : "E-mails Gmail : "}
            {initialEmailStatus?.configured
              ? isEn
                ? "Active (Gmail SMTP)"
                : "Actif (SMTP Gmail)"
              : isEn
                ? "Not configured (GMAIL_USER / GMAIL_APP_PASSWORD)"
                : "Non configuré (GMAIL_USER / GMAIL_APP_PASSWORD)"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-slate-500">
            {isEn ? "Jobs & Countries" : "Offres & Pays"}
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
            {initialStats?.jobsCount ?? 0} {isEn ? "jobs" : "offres"}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {initialStats?.countriesCount ?? 0} {isEn ? "countries" : "pays"} ·{" "}
            {initialStats?.programsCount ?? 0} {isEn ? "programs" : "programmes"} ·{" "}
            {initialStats?.opportunitiesCount ?? 0} {isEn ? "opportunities" : "opportunités"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-slate-500">
            {isEn ? "Articles & Guides" : "Articles & guides"}
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
            {initialStats?.blogPostsCount ?? 0} {isEn ? "articles" : "articles"}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {isEn ? "Published & indexed articles" : "Articles publiés & indexés"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-slate-500">
            {isEn ? "Revenue Collected" : "Revenus encaissés"}
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0F766E]">
            {(initialStats?.totalRevenueXaf ?? 0).toLocaleString(isEn ? "en-US" : "fr-FR")} FCFA
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {initialStats?.ordersCount ?? 0}{" "}
            {isEn ? "order(s)" : "commande(s)"} ({initialStats?.totalRevenueEur ?? 0} €)
          </p>
        </div>
      </section>

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("analytics")}
          className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold ${
            activeTab === "analytics"
              ? "bg-[#0F2A4A] text-white"
              : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
          <span>{isEn ? "Analytics & Stats" : "Analytics & Statistiques"}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("sync")}
          className={`min-h-[48px] rounded-xl px-5 py-2.5 text-sm font-bold ${
            activeTab === "sync"
              ? "bg-[#0F2A4A] text-white"
              : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          {isEn ? "Sync every X minutes" : "Synchro toutes les X minutes"}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("pricing")}
          className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold ${
            activeTab === "pricing"
              ? "bg-[#0F2A4A] text-white"
              : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          <Coins className="h-4 w-4" aria-hidden="true" />
          <span>{isEn ? "Pricing & Tariffs" : "Tarifs & Prix"}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("support")}
          className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold ${
            activeTab === "support"
              ? "bg-[#0F2A4A] text-white"
              : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>{isEn ? "WhatsApp Support" : "Support WhatsApp"}</span>
          <span
            className={`h-2 w-2 rounded-full ${
              isWhatsAppSupportActive(supportConfig) ? "bg-emerald-400" : "bg-amber-400"
            }`}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("publish")}
          className={`min-h-[48px] rounded-xl px-5 py-2.5 text-sm font-bold ${
            activeTab === "publish"
              ? "bg-[#0F2A4A] text-white"
              : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          {isEn ? "Publish job or article" : "Publier une offre ou un article"}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`min-h-[48px] rounded-xl px-5 py-2.5 text-sm font-bold ${
            activeTab === "orders"
              ? "bg-[#0F2A4A] text-white"
              : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          {isEn ? "Orders & revenue" : "Commandes & revenus"}
        </button>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold ${
              activeTab === "users"
                ? "bg-[#0F2A4A] text-white"
                : "border border-slate-200 bg-white text-slate-700"
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>
              {isEn
                ? `Users & Roles (${users.length})`
                : `Utilisateurs & Rôles (${users.length})`}
            </span>
          </button>
        )}
      </div>

      {/* Tab 0: Analytics & Statistics */}
      {activeTab === "analytics" && (
        <AdminAnalyticsDashboard
          initialData={initialAnalytics}
          isSuperAdmin={isSuperAdmin}
        />
      )}

      {/* Tab 1: Sync configuration */}
      {activeTab === "sync" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold text-[#0F2A4A]">
                {isEn
                  ? "Automatic schedule (every X minutes)"
                  : "Planification automatique (toutes les X minutes)"}
              </h2>
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
                {countdownLabel}
              </span>
            </div>

            {syncNotice && (
              <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
                {syncNotice}
              </p>
            )}

            <form onSubmit={handleSaveSyncConfig} className="space-y-5">
              <div>
                <label
                  htmlFor="sync-interval-input"
                  className="mb-2 block text-sm font-bold text-[#0F2A4A]"
                >
                  {isEn
                    ? "Update interval (in minutes):"
                    : "Fréquence de mise à jour (en minutes) :"}
                </label>
                <div className="mb-2 flex flex-wrap gap-2">
                  {PRESET_MINUTES.map((m) => {
                    const label =
                      m === 720
                        ? isEn
                          ? "2x / day (12h)"
                          : "2x / jour (12h)"
                        : m === 1440
                          ? isEn
                            ? "1x / day (24h)"
                            : "1x / jour (24h)"
                          : m >= 60
                            ? isEn
                              ? `Every ${m / 60}h`
                              : `Toutes les ${m / 60}h`
                            : isEn
                              ? `Every ${m} min`
                              : `Toutes les ${m} min`;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setIntervalMinutes(m)}
                        className={`rounded-xl px-3 py-2 text-xs font-bold ${
                          intervalMinutes === m
                            ? "bg-[#0D9488] text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <input
                  id="sync-interval-input"
                  type="number"
                  min={1}
                  max={1440}
                  value={intervalMinutes}
                  onChange={(e) => setIntervalMinutes(Number(e.target.value) || 1)}
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-base font-bold"
                />
              </div>

              <div className="space-y-2.5 rounded-2xl bg-[#FAF9F6] p-4 text-sm">
                <label className="flex items-center gap-3 font-semibold">
                  <input
                    type="checkbox"
                    checked={autoSyncEnabled}
                    onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                    className="h-5 w-5 accent-[#0D9488]"
                  />
                  <span>
                    {isEn
                      ? "Enable automatic updates (via cron-job.org -> /api/v1/cron/sync)"
                      : "Activer la mise à jour automatique (via cron-job.org -> /api/v1/cron/sync)"}
                  </span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={syncJobsEnabled}
                    onChange={(e) => setSyncJobsEnabled(e.target.checked)}
                    className="h-5 w-5 accent-[#0D9488]"
                  />
                  <span>
                    {isEn
                      ? "Sync international and multi-country job feeds"
                      : "Synchroniser les flux d'offres d'emploi internationales"}
                  </span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={syncProgramsEnabled}
                    onChange={(e) => setSyncProgramsEnabled(e.target.checked)}
                    className="h-5 w-5 accent-[#0D9488]"
                  />
                  <span>
                    {isEn
                      ? "Refresh country program statuses and timestamps"
                      : "Actualiser les statuts et horodatages des programmes pays"}
                  </span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={syncBlogCacheEnabled}
                    onChange={(e) => setSyncBlogCacheEnabled(e.target.checked)}
                    className="h-5 w-5 accent-[#0D9488]"
                  />
                  <span>
                    {isEn
                      ? "Refresh bilingual pages, llms.txt, and sitemap cache"
                      : "Actualiser le cache des pages bilingues, llms.txt et sitemap"}
                  </span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={syncOpportunitiesEnabled}
                    onChange={(e) => setSyncOpportunitiesEnabled(e.target.checked)}
                    className="h-5 w-5 accent-[#0D9488]"
                  />
                  <span>
                    {isEn
                      ? "Weekly auto-sync: Study, Scholarships, Visitor & Business Visas"
                      : "Mise à jour hebdomadaire auto : Études, Bourses, Visiteur & Affaires"}
                  </span>
                </label>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label htmlFor="weekly-interval-days" className="text-xs font-bold text-[#0F2A4A]">
                    {isEn ? "Opportunities cycle (days):" : "Cycle opportunités (jours) :"}
                  </label>
                  <input
                    id="weekly-interval-days"
                    type="number"
                    min={1}
                    max={30}
                    value={weeklyIntervalDays}
                    onChange={(e) => setWeeklyIntervalDays(Number(e.target.value) || 7)}
                    className="min-h-[40px] w-24 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <button
                  type="submit"
                  disabled={syncBusy}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-bold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isEn ? `Save (${intervalMinutes}m)` : `Enregistrer (${intervalMinutes}m)`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={() => handleTriggerSyncNow("jobs")}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#0F766E] disabled:opacity-60"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>{isEn ? "Sync jobs now" : "Synchro offres"}</span>
                </button>

                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={() => handleTriggerSyncNow("weekly")}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-[#0D9488] bg-teal-50 px-4 py-3 text-sm font-extrabold text-[#0F766E] hover:bg-teal-100 disabled:opacity-60"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>{isEn ? "Sync weekly opp." : "Synchro hebdo"}</span>
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
            <h2 className="mb-4 font-display text-xl font-extrabold text-[#0F2A4A]">
              {isEn ? `Sync execution logs (${logs.length})` : `Journal des mises à jour (${logs.length})`}
            </h2>
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="uppercase text-[#0F766E]">
                      {log.triggerType} · {log.status}
                    </span>
                    <span className="text-slate-500">
                      {new Date(log.createdAt).toLocaleString(isEn ? "en-US" : "fr-FR")}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-slate-800">{log.summary}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Tab 2: Pricing & Tariffs */}
      {activeTab === "pricing" && (
        <AdminPricingManager
          initialPricing={initialPricing}
          initialPrograms={initialProgramPricing}
          initialOpportunities={initialOpportunityPricing}
        />
      )}

      {/* Tab 2b: WhatsApp Support */}
      {activeTab === "support" && (
        <AdminSupportManager
          initialSupport={supportConfig}
          onUpdated={(next) => setSupportConfig(next)}
        />
      )}

      {/* Tab 3: Quick publish */}
      {activeTab === "publish" && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 font-display text-xl font-extrabold text-[#0F2A4A]">
            {isEn
              ? "Publish a new job, multinational project, or bilingual guide article"
              : "Publier immédiatement une nouvelle offre ou un article de blog"}
          </h2>

          {pubNotice && (
            <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-900">
              {pubNotice}
            </p>
          )}

          <form onSubmit={handlePublish} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                  {isEn ? "Content type" : "Type de contenu"}
                </label>
                <select
                  value={pubType}
                  onChange={(e) =>
                    setPubType(e.target.value as "job" | "blog" | "multinational")
                  }
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
                >
                  <option value="job">
                    {isEn ? "New job offer" : "Nouvelle offre d'emploi"}
                  </option>
                  <option value="multinational">
                    {isEn
                      ? "Multinational project / expansion alert"
                      : "Alerte multinationale / grand projet"}
                  </option>
                  <option value="blog">
                    {isEn ? "New guide article (FR or EN)" : "Nouvel article du guide (FR ou EN)"}
                  </option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                  {isEn ? "Associated country" : "Pays associé"}
                </label>
                <select
                  value={pubCountry}
                  onChange={(e) => setPubCountry(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
                >
                  {VISITOR_COUNTRY_OPTIONS.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.flagEmoji} {getLocalizedCountryLabel(c, locale)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {pubType === "blog" && (
              <div className="grid gap-4 rounded-2xl border border-teal-200 bg-teal-50/60 p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                    {isEn ? "Article language route" : "Langue & route de l'article"}
                  </label>
                  <select
                    value={pubLocale}
                    onChange={(e) => setPubLocale(e.target.value as "fr" | "en")}
                    className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
                  >
                    <option value="fr">Français (/blog/*)</option>
                    <option value="en">English (/en/blog/*)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                    {isEn
                      ? "Translation Group ID (links FR + EN hreflang)"
                      : "Identifiant de paire translationGroup (lien FR + EN)"}
                  </label>
                  <input
                    type="text"
                    value={pubTranslationGroup}
                    onChange={(e) => setPubTranslationGroup(e.target.value)}
                    placeholder="e.g. canada-express-entry-2026"
                    className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                    {isEn ? "Primary Google keyword" : "Mot-clé principal sourcé Google"}
                  </label>
                  <input
                    type="text"
                    value={pubPrimaryKeyword}
                    onChange={(e) => setPubPrimaryKeyword(e.target.value)}
                    placeholder={
                      pubLocale === "en"
                        ? "e.g. canada express entry 2026 proof of funds"
                        : "Ex : entree express canada 2026 preuve fonds"
                    }
                    className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                    {isEn
                      ? "Long-tail secondary keywords (comma-separated)"
                      : "Mots-clés longue traîne (séparés par des virgules)"}
                  </label>
                  <input
                    type="text"
                    value={pubSecondaryKeywords}
                    onChange={(e) => setPubSecondaryKeywords(e.target.value)}
                    placeholder={
                      pubLocale === "en"
                        ? "francophone mobility c16, canadian resume no photo"
                        : "mobilite francophone c16, cv canadien sans photo"
                    }
                    className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                {pubType === "multinational"
                  ? isEn
                    ? "Multinational or project name"
                    : "Nom de la multinationale / projet"
                  : isEn
                    ? "Title (42 to 64 chars for SEO)"
                    : "Titre (42 à 64 caractères pour le SEO)"}
              </label>
              <input
                type="text"
                required
                value={pubTitle}
                onChange={(e) => setPubTitle(e.target.value)}
                placeholder={
                  pubType === "job"
                    ? isEn
                      ? "e.g. Industrial Welder (MIGRIS Work Permit)"
                      : "Ex : Soudeur Industriel Qualifié (Visa MIGRIS)"
                    : pubType === "multinational"
                      ? isEn
                        ? "e.g. Owendo Port Terminal Expansion"
                        : "Ex : Extension Terminaux Portuaires d'Owendo"
                      : pubLocale === "en"
                        ? "e.g. Canada Express Entry 2026: Official Funds & CRS Guide"
                        : "Ex : Mobilité Francophone Canada 2026 : partir sans EIMT"
                }
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
            </div>

            {pubType === "multinational" && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                  {isEn
                    ? "Estimated planned hires"
                    : "Nombre estimé de recrutements prévus"}
                </label>
                <input
                  type="number"
                  min={1}
                  value={pubJobsCount}
                  onChange={(e) => setPubJobsCount(Number(e.target.value) || 50)}
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
                />
              </div>
            )}

            {pubType === "job" && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                  {isEn
                    ? "Recruiter application email (optional)"
                    : "E-mail de candidature du recruteur (optionnel)"}
                </label>
                <input
                  type="email"
                  value={pubContactEmail}
                  onChange={(e) => setPubContactEmail(e.target.value)}
                  placeholder="recrutement@entreprise.com"
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                {pubType === "job"
                  ? isEn
                    ? "Company name"
                    : "Nom de l'entreprise"
                  : pubType === "multinational"
                    ? isEn
                      ? "Deployment city / region"
                      : "Ville(s) d'implantation"
                    : isEn
                      ? "Meta Description summary (120 to 160 chars)"
                      : "Résumé court / Meta Description (120 à 160 caractères)"}
              </label>
              <input
                type="text"
                required
                value={pubSubtitle}
                onChange={(e) => setPubSubtitle(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
            </div>

            {pubType === "job" && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                  {isEn
                    ? "Recruiter application email (optional)"
                    : "E-mail de candidature du recruteur (optionnel)"}
                </label>
                <input
                  type="email"
                  value={pubContactEmail}
                  onChange={(e) => setPubContactEmail(e.target.value)}
                  placeholder="recrutement@entreprise.com"
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                {pubType === "job"
                  ? isEn
                    ? "Detailed role description"
                    : "Description détaillée du poste"
                  : pubType === "multinational"
                    ? isEn
                      ? "Expansion summary & priority roles"
                      : "Résumé du projet d'implantation & spécialités recherchées"
                    : isEn
                      ? "Structured Markdown content (## headings, | tables |, numbered steps)"
                      : "Contenu Markdown structuré (titres ##, tableaux |, listes)"}
              </label>
              <textarea
                rows={6}
                required
                value={pubBody}
                onChange={(e) => setPubBody(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-3.5 text-sm"
              />
            </div>

            <button
              type="submit"
              className="min-h-[52px] rounded-xl bg-[#0D9488] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#0F766E]"
            >
              {isEn ? "Publish now" : "Publier maintenant"}
            </button>
          </form>
        </section>
      )}

      {/* Tab 3: Orders */}
      {activeTab === "orders" && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 font-display text-xl font-extrabold text-[#0F2A4A]">
            {isEn
              ? `Recent orders (${initialOrders.length})`
              : `Dernières commandes (${initialOrders.length})`}
          </h2>

          {/* Mobile cards */}
          <div className="space-y-3 sm:hidden">
            {initialOrders.map((o) => (
              <div
                key={o.id}
                className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 text-xs"
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="text-[#0F2A4A]">{o.referenceCode}</span>
                  <span className="text-[#0F766E]">
                    {o.amountXaf.toLocaleString(isEn ? "en-US" : "fr-FR")} FCFA
                  </span>
                </div>
                <p className="mt-1 truncate text-slate-700">{o.email}</p>
                <p className="mt-0.5 text-slate-500">
                  {o.productRef} · {o.paymentMethod} · {o.status} ·{" "}
                  {new Date(o.createdAt).toLocaleDateString(isEn ? "en-US" : "fr-FR")}
                </p>
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 pr-4">{isEn ? "Reference" : "Référence"}</th>
                  <th className="py-3 pr-4">{isEn ? "Customer" : "Client"}</th>
                  <th className="py-3 pr-4">{isEn ? "Product" : "Produit"}</th>
                  <th className="py-3 pr-4">{isEn ? "Amount" : "Montant"}</th>
                  <th className="py-3 pr-4">{isEn ? "Method" : "Moyen"}</th>
                  <th className="py-3 pr-4">{isEn ? "Status" : "Statut"}</th>
                  <th className="py-3">{isEn ? "Date" : "Date"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 pr-4 font-bold text-[#0F2A4A]">{o.referenceCode}</td>
                    <td className="py-3 pr-4">{o.email}</td>
                    <td className="py-3 pr-4">{o.productRef}</td>
                    <td className="py-3 pr-4 font-bold text-[#0F766E]">
                      {o.amountXaf.toLocaleString(isEn ? "en-US" : "fr-FR")} FCFA ({o.amountEur} €)
                    </td>
                    <td className="py-3 pr-4">{o.paymentMethod}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          o.status === "paid"
                            ? "bg-emerald-100 text-emerald-800"
                            : o.status === "pending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-800"
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-slate-500">
                      {new Date(o.createdAt).toLocaleDateString(isEn ? "en-US" : "fr-FR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 4: Super Admin User & Role Management */}
      {activeTab === "users" && isSuperAdmin && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#0F2A4A]">
                {isEn
                  ? "Administrator & Super Admin Governance"
                  : "Gestion des Administrateurs & Super Admins"}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {isEn
                  ? "Grant or revoke admin privileges and appoint another Super Admin account."
                  : "Attribuez ou retirez le rôle administrateur à des utilisateurs et désignez d'autres super administrateurs."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
                {users.filter((u) => u.role === "super_admin").length}{" "}
                {isEn ? "Super Admin(s)" : "Super Admin(s)"}
              </span>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-900">
                {users.filter((u) => u.role === "admin").length}{" "}
                {isEn ? "Admin(s)" : "Admin(s)"}
              </span>
            </div>
          </div>

          {roleNotice && (
            <p
              className={`mt-4 rounded-xl p-3 text-sm font-bold ${
                roleNotice.type === "success"
                  ? "bg-emerald-50 text-emerald-900"
                  : "bg-red-50 text-red-800"
              }`}
            >
              {roleNotice.text}
            </p>
          )}

          <div className="mt-4">
            <label htmlFor="admin-user-search" className="sr-only">
              {isEn ? "Search users by name or email" : "Rechercher par nom ou e-mail"}
            </label>
            <input
              id="admin-user-search"
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={
                isEn
                  ? "Filter users by name or email..."
                  : "Filtrer les utilisateurs par nom ou e-mail..."
              }
              className="min-h-[48px] w-full max-w-md rounded-xl border border-slate-300 px-3.5 text-sm"
            />
          </div>

          {(() => {
            const superAdminsCount = users.filter((u) => u.role === "super_admin").length;
            const query = userSearch.trim().toLowerCase();
            const filteredUsers = query
              ? users.filter(
                  (u) =>
                    u.email.toLowerCase().includes(query) ||
                    u.fullName.toLowerCase().includes(query)
                )
              : users;

            if (filteredUsers.length === 0) {
              return (
                <p className="mt-6 text-sm text-slate-600">
                  {isEn
                    ? "No users match this filter."
                    : "Aucun utilisateur ne correspond à cette recherche."}
                </p>
              );
            }

            return (
              <div className="mt-5 space-y-3">
                {filteredUsers.map((u) => {
                  const busy = roleBusyUserId === u.id;
                  const isSelf = currentUserId === u.id;
                  const roleBadge =
                    u.role === "super_admin"
                      ? {
                          label: "Super Admin",
                          cls: "bg-amber-100 text-amber-900",
                        }
                      : u.role === "admin"
                        ? {
                            label: "Admin",
                            cls: "bg-emerald-100 text-emerald-900",
                          }
                        : {
                            label: isEn ? "User" : "Utilisateur",
                            cls: "bg-slate-100 text-slate-700",
                          };

                  return (
                    <div
                      key={u.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-[#0F2A4A]">{u.fullName}</p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${roleBadge.cls}`}
                          >
                            {roleBadge.label}
                          </span>
                          {isSelf && (
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-900">
                              {isEn ? "You" : "Vous"}
                            </span>
                          )}
                          {!u.emailVerified && (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              {isEn ? "Unverified" : "Non vérifié"}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-600">{u.email}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {u.role === "user" && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleChangeUserRole(u.id, "admin")}
                              className="min-h-[40px] rounded-xl bg-[#0D9488] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0F766E] disabled:opacity-60"
                            >
                              {isEn ? "Grant Admin" : "Nommer Admin"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleChangeUserRole(u.id, "super_admin")}
                              className="min-h-[40px] rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
                            >
                              {isEn ? "Set Super Admin" : "Définir Super Admin"}
                            </button>
                          </>
                        )}

                        {u.role === "admin" && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleChangeUserRole(u.id, "user")}
                              className="min-h-[40px] rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-800 hover:bg-red-100 disabled:opacity-60"
                            >
                              {isEn ? "Demote to User" : "Rétrograder en Utilisateur"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleChangeUserRole(u.id, "super_admin")}
                              className="min-h-[40px] rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
                            >
                              {isEn ? "Set Super Admin" : "Définir Super Admin"}
                            </button>
                          </>
                        )}

                        {u.role === "super_admin" &&
                          (superAdminsCount > 1 ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleChangeUserRole(u.id, "admin")}
                                className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                              >
                                {isEn ? "Demote to Admin" : "Rétrograder en Admin"}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleChangeUserRole(u.id, "user")}
                                className="min-h-[40px] rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-800 hover:bg-red-100 disabled:opacity-60"
                              >
                                {isEn ? "Demote to User" : "Rétrograder en Utilisateur"}
                              </button>
                            </>
                          ) : (
                            <span className="text-xs font-semibold text-slate-500">
                              {isEn
                                ? "Primary Super Admin (protected)"
                                : "Super Admin principal (protégé)"}
                            </span>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </section>
      )}
    </div>
  );
}
