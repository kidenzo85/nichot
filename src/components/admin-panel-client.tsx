"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Database, RefreshCw, Save, ShieldCheck } from "lucide-react";
import type { OrderRecord, SyncLogRecord, SyncSettingsRecord } from "@/types/domain";

interface AdminPanelClientProps {
  isAdminAuthenticated: boolean;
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
    jobsCount: number;
    blogPostsCount: number;
    ordersCount: number;
    totalRevenueEur: number;
    totalRevenueXaf: number;
  } | null;
  initialOrders: OrderRecord[];
}

const PRESET_MINUTES = [5, 10, 15, 30, 60, 180];

export function AdminPanelClient({
  isAdminAuthenticated,
  initialSettings,
  initialLogs,
  initialDbHealth,
  initialEmailStatus,
  initialStats,
  initialOrders,
}: AdminPanelClientProps) {
  const router = useRouter();
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [settings, setSettings] = useState(initialSettings);
  const [logs, setLogs] = useState(initialLogs);
  const [intervalMinutes, setIntervalMinutes] = useState(
    initialSettings?.intervalMinutes ?? 15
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

  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [countdownLabel, setCountdownLabel] = useState("");

  // Publication rapide offre / article / multinationale
  const [activeTab, setActiveTab] = useState<"sync" | "publish" | "orders">("sync");
  const [pubType, setPubType] = useState<"job" | "blog" | "multinational">("job");
  const [pubTitle, setPubTitle] = useState("");
  const [pubSubtitle, setPubSubtitle] = useState("");
  const [pubCountry, setPubCountry] = useState("gabon");
  const [pubBody, setPubBody] = useState("");
  const [pubJobsCount, setPubJobsCount] = useState(250);
  const [pubNotice, setPubNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    const updateCountdown = () => {
      if (!settings.autoSyncEnabled) {
        setCountdownLabel("Synchro automatique en pause");
        return;
      }
      const diffSec = Math.max(
        0,
        Math.floor((new Date(settings.nextSyncAt).getTime() - Date.now()) / 1000)
      );
      const min = Math.floor(diffSec / 60);
      const sec = diffSec % 60;
      setCountdownLabel(
        diffSec === 0 ? "Prête à exécuter" : `Prochaine mise à jour dans ${min}m ${sec}s`
      );
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [settings]);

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
      setLoginError(json.error?.message || "Identifiants invalides.");
      return;
    }
    if (json.data.role !== "admin") {
      setLoginError("Ce compte n'a pas les droits administrateur.");
      return;
    }
    router.refresh();
    window.location.reload();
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
        }),
      });
      const json = await res.json();
      if (json.success) {
        setSettings(json.data);
        setSyncNotice(json.message);
      } else {
        setSyncNotice(json.error?.message || "Erreur lors de l'enregistrement.");
      }
    } finally {
      setSyncBusy(false);
    }
  };

  const handleTriggerSyncNow = async () => {
    setSyncBusy(true);
    setSyncNotice(null);
    try {
      const res = await fetch("/api/v1/admin/sync", { method: "POST" });
      const json = await res.json();
      if (json.success) {
        setSettings(json.data.settings);
        if (json.data.log) {
          setLogs((prev) => [json.data.log, ...prev]);
        }
        setSyncNotice(json.data.log?.summary || "Synchronisation exécutée.");
      }
    } finally {
      setSyncBusy(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPubNotice(null);

    const localMarkets = new Set(["cameroun", "gabon", "cote-divoire", "senegal"]);
    const payload =
      pubType === "job"
        ? {
            type: "job",
            title: pubTitle,
            company: pubSubtitle || "Employeur Partenaire Vérifié",
            countrySlug: pubCountry,
            city: pubCountry.toUpperCase(),
            jobScope: localMarkets.has(pubCountry) ? "local" : "international",
            visaSponsorship: !localMarkets.has(pubCountry),
            sector: "Mobilité Internationale",
            contractType: "CDI",
            salaryLabel: "Selon profil",
            description: pubBody,
            keywords: [pubCountry, "Recrutement"],
            applyUrl: "https://nichot.vercel.app/emplois",
          }
        : pubType === "multinational"
          ? {
              type: "multinational",
              companyName: pubTitle,
              originCountry: "International",
              targetCountrySlug: pubCountry,
              city: pubSubtitle || pubCountry.toUpperCase(),
              sector: "Industrie, Tech & Infrastructures",
              investmentSummary: pubBody,
              estimatedJobsCount: Number(pubJobsCount) || 100,
              hiringTimeline: "Recrutement ouvert",
              targetProfiles: [
                "Ingénieurs & Techniciens qualifiés",
                "Logistique & Supply Chain",
                "Gestion & Finance",
              ],
            }
          : {
              type: "blog",
              title: pubTitle,
              excerpt: pubSubtitle,
              contentMarkdown: pubBody,
              category: "Guides Pays",
              countrySlug: pubCountry,
              primaryKeyword: pubTitle,
            };

    const res = await fetch("/api/v1/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (json.success) {
      setPubNotice(`✓ ${json.message}`);
      setPubTitle("");
      setPubSubtitle("");
      setPubBody("");
    } else {
      setPubNotice(json.error?.message || "Erreur de publication.");
    }
  };

  if (!isAdminAuthenticated) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xs">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#0F766E]">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          <span>Accès Administrateur Protégé</span>
        </div>
        <h1 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
          Connexion Panneau Admin
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Connectez-vous avec un compte administrateur pour régler la synchronisation toutes les
          « X minutes » et gérer le contenu.
        </p>

        {loginError && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">
            {loginError}
          </p>
        )}

        <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">E-mail Admin</label>
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="admin@nichot.com"
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">Mot de passe</label>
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
            Ouvrir l&apos;administration
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* KPI & Santé Neon PostgreSQL */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-500">
            <Database className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
            <span>Backend Neon PostgreSQL</span>
          </div>
          <p className="mt-2 font-display text-lg font-extrabold text-[#0F2A4A]">
            {initialDbHealth?.connected ? "Connecté (Cloud)" : "Aperçu Local"}
          </p>
          <p className="mt-1 text-xs text-slate-600">{initialDbHealth?.message}</p>
          <p className="mt-2 border-t border-slate-100 pt-2 text-xs font-semibold text-slate-700">
            E-mails Gmail :{" "}
            {initialEmailStatus?.configured
              ? "Actif (SMTP Gmail)"
              : "Non configuré (GMAIL_USER / GMAIL_APP_PASSWORD)"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-slate-500">Offres &amp; Pays</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
            {initialStats?.jobsCount ?? 0} offres
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {initialStats?.countriesCount ?? 0} pays · {initialStats?.programsCount ?? 0}{" "}
            programmes
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-slate-500">Articles &amp; guides</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
            {initialStats?.blogPostsCount ?? 0} articles
          </p>
          <p className="mt-1 text-xs text-slate-600">Articles publiés &amp; indexés</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-slate-500">Revenus encaissés</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0F766E]">
            {(initialStats?.totalRevenueXaf ?? 0).toLocaleString("fr-FR")} FCFA
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {initialStats?.ordersCount ?? 0} commande(s) ({initialStats?.totalRevenueEur ?? 0} €)
          </p>
        </div>
      </section>

      {/* Onglets Admin */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("sync")}
          className={`min-h-[48px] rounded-xl px-5 py-2.5 text-sm font-bold ${
            activeTab === "sync"
              ? "bg-[#0F2A4A] text-white"
              : "border border-slate-200 bg-white text-slate-700"
          }`}
        >
          Synchro toutes les X minutes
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
          Publier une offre ou un article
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
          Commandes &amp; revenus
        </button>
      </div>

      {/* Onglet 1 : Configuration X minutes */}
      {activeTab === "sync" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold text-[#0F2A4A]">
                Planification automatique (toutes les X minutes)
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
                  Fréquence de mise à jour (en minutes) :
                </label>
                <div className="mb-2 flex flex-wrap gap-2">
                  {PRESET_MINUTES.map((m) => (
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
                      Toutes les {m} min
                    </button>
                  ))}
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
                  <span>Activer la mise à jour automatique (via cron-job.org → /api/v1/cron/sync)</span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={syncJobsEnabled}
                    onChange={(e) => setSyncJobsEnabled(e.target.checked)}
                    className="h-5 w-5 accent-[#0D9488]"
                  />
                  <span>Synchroniser les flux d&apos;offres d&apos;emploi internationales</span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={syncProgramsEnabled}
                    onChange={(e) => setSyncProgramsEnabled(e.target.checked)}
                    className="h-5 w-5 accent-[#0D9488]"
                  />
                  <span>Actualiser les statuts et horodatages des programmes pays</span>
                </label>
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={syncBlogCacheEnabled}
                    onChange={(e) => setSyncBlogCacheEnabled(e.target.checked)}
                    className="h-5 w-5 accent-[#0D9488]"
                  />
                  <span>Actualiser le cache des pages et du sitemap</span>
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="submit"
                  disabled={syncBusy}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-bold text-white hover:bg-[#1E3A5F] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Enregistrer ({intervalMinutes} min)</span>
                </button>

                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={handleTriggerSyncNow}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#0F766E] disabled:opacity-60"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Mettre à jour maintenant</span>
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
            <h2 className="mb-4 font-display text-xl font-extrabold text-[#0F2A4A]">
              Journal des mises à jour ({logs.length})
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
                      {new Date(log.createdAt).toLocaleString("fr-FR")}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-slate-800">{log.summary}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Onglet 2 : Publication rapide */}
      {activeTab === "publish" && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 font-display text-xl font-extrabold text-[#0F2A4A]">
            Publier immédiatement une nouvelle offre ou un article de blog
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
                  Type de contenu
                </label>
                <select
                  value={pubType}
                  onChange={(e) =>
                    setPubType(e.target.value as "job" | "blog" | "multinational")
                  }
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
                >
                  <option value="job">Nouvelle offre d&apos;emploi</option>
                  <option value="multinational">Alerte multinationale / grand projet</option>
                  <option value="blog">Nouvel article du guide</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">Pays associé</label>
                <select
                  value={pubCountry}
                  onChange={(e) => setPubCountry(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
                >
                  <option value="gabon">🇬🇦 Gabon</option>
                  <option value="cameroun">🇨🇲 Cameroun</option>
                  <option value="cote-divoire">🇨🇮 Côte d&apos;Ivoire</option>
                  <option value="senegal">🇸🇳 Sénégal</option>
                  <option value="canada">🇨🇦 Canada</option>
                  <option value="australie">🇦🇺 Australie</option>
                  <option value="royaume-uni">🇬🇧 Royaume-Uni</option>
                  <option value="portugal">🇵🇹 Portugal</option>
                  <option value="emirats">🇦🇪 Émirats / Dubaï</option>
                  <option value="lituanie">🇱🇹 Lituanie</option>
                  <option value="france">🇫🇷 France</option>
                  <option value="allemagne">🇩🇪 Allemagne</option>
                  <option value="chine">🇨🇳 Chine</option>
                  <option value="russie">🇷🇺 Russie</option>
                  <option value="usa">🇺🇸 États-Unis</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                {pubType === "multinational" ? "Nom de la multinationale / projet" : "Titre"}
              </label>
              <input
                type="text"
                required
                value={pubTitle}
                onChange={(e) => setPubTitle(e.target.value)}
                placeholder={
                  pubType === "job"
                    ? "Ex : Soudeur Industriel Qualifié (Visa MIGRIS)"
                    : pubType === "multinational"
                      ? "Ex : Extension Terminaux Portuaires d'Owendo"
                      : "Ex : Mobilité Francophone Canada 2026 : comment partir sans EIMT"
                }
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
            </div>

            {pubType === "multinational" && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                  Nombre estimé de recrutements prévus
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

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                {pubType === "job"
                  ? "Nom de l'entreprise"
                  : pubType === "multinational"
                    ? "Ville(s) d'implantation"
                    : "Résumé court (Meta Description)"}
              </label>
              <input
                type="text"
                required
                value={pubSubtitle}
                onChange={(e) => setPubSubtitle(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#0F2A4A]">
                {pubType === "job"
                  ? "Description détaillée du poste"
                  : pubType === "multinational"
                    ? "Résumé du projet d'implantation & spécialités recherchées"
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
              Publier maintenant
            </button>
          </form>
        </section>
      )}

      {/* Onglet 3 : Commandes */}
      {activeTab === "orders" && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 font-display text-xl font-extrabold text-[#0F2A4A]">
            Dernières commandes ({initialOrders.length})
          </h2>

          {/* Vue cartes lisible sur smartphone */}
          <div className="space-y-3 sm:hidden">
            {initialOrders.map((o) => (
              <div
                key={o.id}
                className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-4 text-xs"
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="text-[#0F2A4A]">{o.referenceCode}</span>
                  <span className="text-[#0F766E]">
                    {o.amountXaf.toLocaleString("fr-FR")} FCFA
                  </span>
                </div>
                <p className="mt-1 truncate text-slate-700">{o.email}</p>
                <p className="mt-0.5 text-slate-500">
                  {o.productRef} · {o.paymentMethod} ·{" "}
                  {new Date(o.createdAt).toLocaleDateString("fr-FR")}
                </p>
              </div>
            ))}
          </div>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 pr-4">Référence</th>
                  <th className="py-3 pr-4">Client</th>
                  <th className="py-3 pr-4">Produit</th>
                  <th className="py-3 pr-4">Montant</th>
                  <th className="py-3 pr-4">Moyen</th>
                  <th className="py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {initialOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 pr-4 font-bold text-[#0F2A4A]">{o.referenceCode}</td>
                    <td className="py-3 pr-4">{o.email}</td>
                    <td className="py-3 pr-4">{o.productRef}</td>
                    <td className="py-3 pr-4 font-bold text-[#0F766E]">
                      {o.amountXaf.toLocaleString("fr-FR")} FCFA ({o.amountEur} €)
                    </td>
                    <td className="py-3 pr-4">{o.paymentMethod}</td>
                    <td className="py-3 text-xs text-slate-500">
                      {new Date(o.createdAt).toLocaleDateString("fr-FR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
