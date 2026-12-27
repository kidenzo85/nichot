"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  Filter,
  Globe2,
  Layers,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  ANALYTICS_RANGES,
  formatUtcDateInputValue,
  getActionLabel,
  getCountryDisplayFromIso,
  getProductLabel,
  getRouteGroupLabel,
} from "@/lib/analytics";
import { useLocale } from "./locale-provider";
import type {
  AdminAnalyticsPayload,
  AnalyticsEventCategory,
  AnalyticsRange,
} from "@/types/domain";

interface AdminAnalyticsDashboardProps {
  initialData: AdminAnalyticsPayload | null;
  isSuperAdmin: boolean;
}

type SourceView = "unified" | "nichot" | "vercel";
type ChartMetric = "traffic" | "actions" | "revenue";

const RANGE_LABELS: Record<AnalyticsRange, { fr: string; en: string }> = {
  today: { fr: "Aujourd'hui", en: "Today" },
  "24h": { fr: "24h", en: "24h" },
  week: { fr: "Cette semaine", en: "This week" },
  "7d": { fr: "7 jours", en: "7 days" },
  "30d": { fr: "30 jours", en: "30 days" },
  "90d": { fr: "90 jours", en: "90 days" },
  all: { fr: "Tout", en: "All time" },
  custom: { fr: "Période custom", en: "Custom range" },
};

const FUNNEL_LABELS: Record<string, { fr: string; en: string }> = {
  visitors: { fr: "Visiteurs uniques", en: "Unique visitors" },
  signups: { fr: "Inscriptions", en: "Signups" },
  verified_emails: { fr: "E-mails vérifiés", en: "Verified emails" },
  cv_generated: { fr: "CV générés", en: "Resumes generated" },
  job_applications: { fr: "Candidatures", en: "Job applications" },
  checkout_started: { fr: "Paiements initiés", en: "Checkouts started" },
  paid_orders: { fr: "Commandes payées", en: "Paid orders" },
};

const CATEGORY_FILTER_OPTIONS: Array<{
  key: "all" | AnalyticsEventCategory;
  fr: string;
  en: string;
}> = [
  { key: "all", fr: "Toutes", en: "All" },
  { key: "auth", fr: "Comptes", en: "Auth" },
  { key: "cv", fr: "CV Studio", en: "Resume" },
  { key: "jobs", fr: "Emplois", en: "Jobs" },
  { key: "commerce", fr: "Paiements", en: "Commerce" },
  { key: "procedures", fr: "Procédures", en: "Procedures" },
  { key: "tools", fr: "Outils", en: "Tools" },
  { key: "engagement", fr: "Engagement", en: "Engagement" },
];

const PAYMENT_METHOD_LABELS: Record<string, { fr: string; en: string }> = {
  mobile_money: { fr: "Mobile Money", en: "Mobile Money" },
  paypal: { fr: "PayPal / Carte bancaire", en: "PayPal / Bank card" },
  card: { fr: "Carte bancaire", en: "Bank card" },
  simulation: { fr: "Simulation / Test", en: "Simulation / Test" },
};

function DeltaBadge({
  value,
  isEn,
}: {
  value: number | null;
  isEn: boolean;
}) {
  if (value === null) {
    return (
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
        {isEn ? "All time" : "Cumulé"}
      </span>
    );
  }
  const positive = value >= 0;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
        positive
          ? "bg-emerald-50 text-emerald-800"
          : "bg-red-50 text-red-700"
      }`}
    >
      {positive ? `+${value}%` : `${value}%`}
    </span>
  );
}

function ProgressRow({
  label,
  sublabel,
  value,
  pct,
  barColor = "bg-[#0D9488]",
}: {
  label: string;
  sublabel?: string;
  value: string;
  pct: number;
  barColor?: string;
}) {
  const safePct = Math.max(0, Math.min(100, pct));
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <div className="min-w-0 truncate font-semibold text-[#0F2A4A]">
          {label}
          {sublabel ? (
            <span className="ml-1.5 font-normal text-slate-500">{sublabel}</span>
          ) : null}
        </div>
        <div className="shrink-0 font-bold text-slate-700">
          {value} <span className="font-normal text-slate-500">({safePct}%)</span>
        </div>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${safePct > 0 ? Math.max(safePct, 3) : 0}%` }}
        />
      </div>
    </div>
  );
}

export function AdminAnalyticsDashboard({
  initialData,
  isSuperAdmin,
}: AdminAnalyticsDashboardProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const numLocale = isEn ? "en-US" : "fr-FR";

  const [data, setData] = useState<AdminAnalyticsPayload | null>(initialData);
  const [range, setRange] = useState<AnalyticsRange>(initialData?.range ?? "7d");
  const [customFrom, setCustomFrom] = useState<string>(
    () =>
      initialData?.customFrom ??
      initialData?.firstParty.customFrom ??
      formatUtcDateInputValue(new Date(Date.now() - 6 * 24 * 60 * 60 * 1000))
  );
  const [customTo, setCustomTo] = useState<string>(
    () =>
      initialData?.customTo ??
      initialData?.firstParty.customTo ??
      formatUtcDateInputValue(new Date())
  );
  const [appliedFrom, setAppliedFrom] = useState<string>(
    () =>
      initialData?.customFrom ??
      initialData?.firstParty.customFrom ??
      formatUtcDateInputValue(new Date(Date.now() - 6 * 24 * 60 * 60 * 1000))
  );
  const [appliedTo, setAppliedTo] = useState<string>(
    () =>
      initialData?.customTo ??
      initialData?.firstParty.customTo ??
      formatUtcDateInputValue(new Date())
  );
  const [showCustomPicker, setShowCustomPicker] = useState<boolean>(
    initialData?.range === "custom"
  );
  const customFromInputRef = useRef<HTMLInputElement | null>(null);
  const [localeFilter, setLocaleFilter] = useState<"all" | "fr" | "en">(
    initialData?.localeFilter ?? "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<string>(
    initialData?.categoryFilter ?? "all"
  );
  const [sourceView, setSourceView] = useState<SourceView>("unified");
  const [chartMetric, setChartMetric] = useState<ChartMetric>("traffic");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const [streamTypeFilter, setStreamTypeFilter] = useState<"all" | "page_view" | "action">("all");
  const [streamQuery, setStreamQuery] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [confirmPrune, setConfirmPrune] = useState(false);
  const [pruning, setPruning] = useState(false);

  const fetchAnalytics = async (opts: {
    nextRange: AnalyticsRange;
    nextFrom?: string;
    nextTo?: string;
    nextLocale: "all" | "fr" | "en";
    nextCategory: string;
    refresh?: boolean;
  }) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        range: opts.nextRange,
        locale: opts.nextLocale,
        category: opts.nextCategory,
        uiLocale: locale,
      });
      if (opts.nextRange === "custom" && opts.nextFrom && opts.nextTo) {
        params.set("from", opts.nextFrom);
        params.set("to", opts.nextTo);
      }
      if (opts.refresh) params.set("refresh", "1");

      const res = await fetch(`/api/v1/admin/analytics?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(
          json.error?.message ||
            (isEn
              ? "Unable to load analytics data."
              : "Impossible de charger les données analytiques.")
        );
        return;
      }
      setData(json.data as AdminAnalyticsPayload);
      setHoveredIdx(null);
    } catch {
      setErrorMsg(
        isEn
          ? "Network error while fetching analytics."
          : "Erreur réseau lors du chargement des statistiques."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialData) return;
    let active = true;
    const params = new URLSearchParams({
      range: "7d",
      locale: "all",
      category: "all",
      uiLocale: locale,
    });
    fetch(`/api/v1/admin/analytics?${params.toString()}`, { cache: "no-store" })
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          setErrorMsg(
            json.error?.message ||
              (isEn
                ? "Unable to load analytics data."
                : "Impossible de charger les données analytiques.")
          );
          return;
        }
        setData(json.data as AdminAnalyticsPayload);
      })
      .catch(() => {
        if (!active) return;
        setErrorMsg(
          isEn
            ? "Network error while fetching analytics."
            : "Erreur réseau lors du chargement des statistiques."
        );
      });
    return () => {
      active = false;
    };
  }, [initialData, isEn, locale]);

  const handleRangeChange = (nextRange: AnalyticsRange) => {
    if (nextRange === "custom") {
      setShowCustomPicker(true);
      setTimeout(() => customFromInputRef.current?.focus(), 0);
      return;
    }
    setShowCustomPicker(false);
    setRange(nextRange);
    void fetchAnalytics({
      nextRange,
      nextLocale: localeFilter,
      nextCategory: categoryFilter,
    });
  };

  const handleApplyCustomRange = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!customFrom || !customTo) {
      setErrorMsg(
        isEn
          ? "Please select both a start date and an end date."
          : "Veuillez choisir une date de début et une date de fin."
      );
      return;
    }
    const [nextFrom, nextTo] =
      customFrom <= customTo ? [customFrom, customTo] : [customTo, customFrom];
    setCustomFrom(nextFrom);
    setCustomTo(nextTo);
    setAppliedFrom(nextFrom);
    setAppliedTo(nextTo);
    setRange("custom");
    setShowCustomPicker(true);
    void fetchAnalytics({
      nextRange: "custom",
      nextFrom,
      nextTo,
      nextLocale: localeFilter,
      nextCategory: categoryFilter,
    });
  };

  const handleLocaleChange = (nextLocale: "all" | "fr" | "en") => {
    setLocaleFilter(nextLocale);
    void fetchAnalytics({
      nextRange: range,
      nextFrom: range === "custom" ? appliedFrom : undefined,
      nextTo: range === "custom" ? appliedTo : undefined,
      nextLocale,
      nextCategory: categoryFilter,
    });
  };

  const handleCategoryChange = (nextCategory: string) => {
    setCategoryFilter(nextCategory);
    void fetchAnalytics({
      nextRange: range,
      nextFrom: range === "custom" ? appliedFrom : undefined,
      nextTo: range === "custom" ? appliedTo : undefined,
      nextLocale: localeFilter,
      nextCategory,
    });
  };

  const handlePruneOldEvents = async () => {
    if (!confirmPrune) {
      setConfirmPrune(true);
      return;
    }
    setPruning(true);
    setNoticeMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/admin/analytics?olderThanDays=90", {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(
          json.error?.message ||
            (isEn ? "Unable to prune old events." : "Impossible de purger les anciens événements.")
        );
        return;
      }
      setNoticeMsg(
        isEn
          ? `Pruned ${json.data.deletedCount} event(s) older than 90 days.`
          : json.message || `${json.data.deletedCount} événement(s) supprimé(s).`
      );
      setConfirmPrune(false);
      await fetchAnalytics({
        nextRange: range,
        nextFrom: range === "custom" ? appliedFrom : undefined,
        nextTo: range === "custom" ? appliedTo : undefined,
        nextLocale: localeFilter,
        nextCategory: categoryFilter,
        refresh: true,
      });
    } catch {
      setErrorMsg(isEn ? "Network error during prune." : "Erreur réseau pendant la purge.");
    } finally {
      setPruning(false);
    }
  };

  const csvUrl = useMemo(() => {
    const params = new URLSearchParams({
      range,
      locale: localeFilter,
      category: categoryFilter,
      uiLocale: locale,
      format: "csv",
    });
    if (range === "custom" && appliedFrom && appliedTo) {
      params.set("from", appliedFrom);
      params.set("to", appliedTo);
    }
    return `/api/v1/admin/analytics?${params.toString()}`;
  }, [range, localeFilter, categoryFilter, locale, appliedFrom, appliedTo]);

  const fp = data?.firstParty ?? null;
  const vercel = data?.vercel ?? null;
  const vercelConnected = vercel?.status === "connected";
  const showVercelAudience = sourceView === "vercel" && vercelConnected;

  const activeWindowLabel = useMemo(() => {
    if (!fp) return RANGE_LABELS[range][locale];
    const fmt = (iso: string) =>
      new Date(iso).toLocaleDateString(numLocale, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
    const startLabel = fmt(fp.since);
    const endLabel = fmt(fp.until);
    return startLabel === endLabel ? startLabel : `${startLabel} - ${endLabel}`;
  }, [fp, numLocale, range, locale]);

  const filteredStream = useMemo(() => {
    if (!fp) return [];
    const q = streamQuery.trim().toLowerCase();
    return fp.recentEvents.filter((ev) => {
      if (streamTypeFilter !== "all" && ev.eventType !== streamTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        ev.path.toLowerCase().includes(q) ||
        ev.eventName.toLowerCase().includes(q) ||
        getActionLabel(ev.eventName, locale).toLowerCase().includes(q) ||
        ev.countryCode.toLowerCase().includes(q)
      );
    });
  }, [fp, streamTypeFilter, streamQuery, locale]);

  // Chart data preparation
  const chartPoints = useMemo(() => {
    if (!fp) return [];
    if (sourceView === "vercel" && vercelConnected && vercel.series.length > 0) {
      return vercel.series.map((s) => ({
        label: s.label,
        primary: s.pageviews,
        secondary: s.visitors,
        primaryLabel: isEn ? "Vercel pageviews" : "Pages vues Vercel",
        secondaryLabel: isEn ? "Vercel visitors" : "Visiteurs Vercel",
      }));
    }
    return fp.series.map((s) => {
      if (chartMetric === "actions") {
        return {
          label: s.label,
          primary: s.actions,
          secondary: s.visitors,
          primaryLabel: isEn ? "User actions" : "Actions utilisateur",
          secondaryLabel: isEn ? "Visitors" : "Visiteurs",
        };
      }
      if (chartMetric === "revenue") {
        return {
          label: s.label,
          primary: s.revenueXaf,
          secondary: s.paidOrders,
          primaryLabel: isEn ? "Revenue (FCFA)" : "Revenus (FCFA)",
          secondaryLabel: isEn ? "Paid orders" : "Commandes payées",
        };
      }
      return {
        label: s.label,
        primary: s.pageViews,
        secondary: s.visitors,
        primaryLabel: isEn ? "Page views" : "Pages vues",
        secondaryLabel: isEn ? "Unique visitors" : "Visiteurs uniques",
      };
    });
  }, [fp, vercel, vercelConnected, sourceView, chartMetric, isEn]);

  const maxPrimary = useMemo(
    () => Math.max(1, ...chartPoints.map((p) => p.primary)),
    [chartPoints]
  );

  const labelStep = Math.max(1, Math.ceil(chartPoints.length / 8));
  const hoveredPoint = hoveredIdx !== null ? chartPoints[hoveredIdx] ?? null : null;

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#0D9488]" aria-hidden="true" />
              <h2 className="font-display text-xl font-extrabold text-[#0F2A4A]">
                {isEn
                  ? "Analytics & Statistics Console"
                  : "Analytics & Statistiques en Temps Réel"}
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {isEn
                ? "Unified view of Vercel Web Analytics edge traffic and Nichot First-Party visits, user actions, funnels, and revenue."
                : "Vue unifiée entre Vercel Web Analytics et le suivi First-Party Nichot (visites, actions, entonnoir et revenus)."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                void fetchAnalytics({
                  nextRange: range,
                  nextFrom: range === "custom" ? appliedFrom : undefined,
                  nextTo: range === "custom" ? appliedTo : undefined,
                  nextLocale: localeFilter,
                  nextCategory: categoryFilter,
                  refresh: true,
                })
              }
              disabled={loading}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-[#0F2A4A] hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{isEn ? "Refresh" : "Actualiser"}</span>
            </button>

            <a
              href={csvUrl}
              download={`nichot-analytics-${range === "custom" ? `${appliedFrom}-to-${appliedTo}` : range}.csv`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F2A4A] px-3.5 text-xs font-bold text-white hover:bg-[#1E3A5F]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? "Export CSV" : "Exporter CSV"}</span>
            </a>

            {isSuperAdmin && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pruning}
                  onClick={() => void handlePruneOldEvents()}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold disabled:opacity-60 ${
                    confirmPrune
                      ? "bg-red-600 text-white hover:bg-red-700"
                      : "border border-red-200 bg-red-50 text-red-800 hover:bg-red-100"
                  }`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {confirmPrune
                      ? isEn
                        ? "Confirm prune (>90d)"
                        : "Confirmer purge (>90j)"
                      : isEn
                        ? "Prune > 90d"
                        : "Purger > 90j"}
                  </span>
                </button>
                {confirmPrune && (
                  <button
                    type="button"
                    onClick={() => setConfirmPrune(false)}
                    className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    {isEn ? "Cancel" : "Annuler"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          {/* Period buttons */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={isEn ? "Time range" : "Période"}>
            <Clock className="mr-1 h-4 w-4 text-slate-400" aria-hidden="true" />
            {ANALYTICS_RANGES.map((r) => {
              const isSelected = r === "custom" ? range === "custom" || showCustomPicker : range === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRangeChange(r)}
                  className={`min-h-[36px] rounded-xl px-3 text-xs font-bold transition ${
                    isSelected
                      ? "bg-[#0D9488] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {RANGE_LABELS[r][locale]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Locale filter */}
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
              {(["all", "fr", "en"] as const).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => handleLocaleChange(loc)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    localeFilter === loc
                      ? "bg-white text-[#0F2A4A] shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {loc === "all" ? (isEn ? "FR+EN" : "FR+EN") : loc.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Source switcher */}
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
              {(
                [
                  { id: "unified", fr: "Unifiée", en: "Unified" },
                  { id: "nichot", fr: "First-Party", en: "First-Party" },
                  { id: "vercel", fr: "Vercel API", en: "Vercel API" },
                ] as const
              ).map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => setSourceView(src.id)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    sourceView === src.id
                      ? "bg-[#0F2A4A] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {isEn ? src.en : src.fr}
                </button>
              ))}
            </div>
          </div>
        </div>

        {(showCustomPicker || range === "custom") && (
          <form
            onSubmit={handleApplyCustomRange}
            className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl border border-teal-200 bg-teal-50/50 p-3.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2A4A]">
              <Calendar className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
              <span>{isEn ? "Custom dates:" : "Période personnalisée :"}</span>
            </div>
            <label className="flex flex-col gap-1 text-[11px] font-bold text-slate-600">
              <span>{isEn ? "From" : "Du"}</span>
              <input
                ref={customFromInputRef}
                type="date"
                aria-label={isEn ? "Start date" : "Date de début"}
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-[#0F2A4A]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-bold text-slate-600">
              <span>{isEn ? "To" : "Au"}</span>
              <input
                type="date"
                aria-label={isEn ? "End date" : "Date de fin"}
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-[#0F2A4A]"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[38px] rounded-xl bg-[#0D9488] px-4 text-xs font-bold text-white transition hover:bg-[#0F766E] disabled:opacity-60"
            >
              {isEn ? "Apply period" : "Appliquer la période"}
            </button>
          </form>
        )}

        {errorMsg && (
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-800">
            {errorMsg}
          </p>
        )}
        {noticeMsg && (
          <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
            {noticeMsg}
          </p>
        )}
      </section>

      {/* Vercel Web Analytics Integration Status Banner */}
      {vercel && (
        <section
          className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            vercel.status === "connected"
              ? "border-emerald-200 bg-emerald-50/70"
              : "border-amber-200 bg-amber-50/70"
          }`}
        >
          <div className="flex items-start gap-3">
            {vercel.status === "connected" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            )}
            <div className="text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-[#0F2A4A]">
                  {vercel.status === "connected"
                    ? isEn
                      ? "Vercel Web Analytics API connected"
                      : "API Vercel Web Analytics connectée"
                    : isEn
                      ? "Vercel Web Analytics tracker active (API not yet linked)"
                      : "Script Vercel Web Analytics actif (API non liée)"}
                </span>
                {vercel.status === "connected" && (
                  <span className="rounded-full bg-white px-2 py-0.5 font-bold text-emerald-800">
                    {vercel.summary.pageviews.toLocaleString(numLocale)}{" "}
                    {isEn ? "views" : "vues"} ·{" "}
                    {vercel.summary.visitors.toLocaleString(numLocale)}{" "}
                    {isEn ? "visitors" : "visiteurs"}
                  </span>
                )}
              </div>
              <p className="mt-1 text-slate-700">
                {isEn ? vercel.messageEn : vercel.messageFr}
              </p>
              {vercel.status === "not_configured" && (
                <p className="mt-1 font-mono text-[11px] text-slate-700">
                  VERCEL_API_TOKEN · VERCEL_PROJECT_ID · VERCEL_TEAM_ID ({isEn ? "optional" : "optionnel"})
                </p>
              )}
            </div>
          </div>

          <a
            href={vercel.dashboardUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-[#0F2A4A] hover:bg-slate-50"
          >
            <span>{isEn ? "Open Vercel Analytics" : "Ouvrir Vercel Analytics"}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </section>
      )}

      {!fp ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          {loading
            ? isEn
              ? "Loading analytics metrics..."
              : "Chargement des statistiques..."
            : isEn
              ? "No analytics data available yet."
              : "Aucune donnée analytique disponible pour le moment."}
        </div>
      ) : (
        <>
          {/* 1-Click Unique Visitors Spotlight */}
          <section className="rounded-3xl border border-teal-200 bg-gradient-to-br from-white to-teal-50/40 p-5 shadow-xs">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Users className="h-5 w-5 text-[#0D9488]" aria-hidden="true" />
                  <h3 className="font-display text-base font-extrabold text-[#0F2A4A]">
                    {isEn
                      ? "Unique visitors (1-click lookup)"
                      : "Visiteurs uniques en 1 clic"}
                  </h3>
                  <span className="rounded-full bg-[#0F2A4A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                    {RANGE_LABELS[range][locale]}
                  </span>
                  <span className="text-xs font-medium text-slate-600">
                    ({activeWindowLabel})
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline gap-3 pt-1">
                  <p
                    data-testid="quick-unique-visitors-count"
                    className="font-display text-3xl font-extrabold text-[#0F2A4A]"
                  >
                    {fp.summary.uniqueVisitors.toLocaleString(numLocale)}{" "}
                    <span className="text-sm font-semibold text-slate-600">
                      {isEn ? "unique visitor(s)" : "visiteur(s) unique(s)"}
                    </span>
                  </p>
                  <DeltaBadge value={fp.summary.visitorsDeltaPct} isEn={isEn} />
                  <span className="text-xs text-slate-600">
                    {fp.summary.pageViews.toLocaleString(numLocale)}{" "}
                    {isEn ? "views" : "pages vues"} ·{" "}
                    {fp.summary.sessions.toLocaleString(numLocale)}{" "}
                    {isEn ? "sessions" : "sessions"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRangeChange("today")}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition ${
                    range === "today"
                      ? "border-[#0D9488] bg-[#0D9488] text-white"
                      : "border-slate-300 bg-white text-[#0F2A4A] hover:bg-slate-50"
                  }`}
                >
                  <span>{isEn ? "Today's visitors" : "Visiteurs du jour"}</span>
                  {fp.quickVisitors !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        range === "today"
                          ? "bg-white/20 text-white"
                          : "bg-teal-50 text-[#0F766E]"
                      }`}
                    >
                      {fp.quickVisitors.today.toLocaleString(numLocale)}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleRangeChange("week")}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition ${
                    range === "week"
                      ? "border-[#0D9488] bg-[#0D9488] text-white"
                      : "border-slate-300 bg-white text-[#0F2A4A] hover:bg-slate-50"
                  }`}
                >
                  <span>{isEn ? "This week's visitors" : "Visiteurs de la semaine"}</span>
                  {fp.quickVisitors !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        range === "week"
                          ? "bg-white/20 text-white"
                          : "bg-teal-50 text-[#0F766E]"
                      }`}
                    >
                      {fp.quickVisitors.week.toLocaleString(numLocale)}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowCustomPicker(true);
                    setTimeout(() => customFromInputRef.current?.focus(), 0);
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold transition ${
                    range === "custom" || showCustomPicker
                      ? "border-[#0F2A4A] bg-[#0F2A4A] text-white"
                      : "border-slate-300 bg-white text-[#0F2A4A] hover:bg-slate-50"
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isEn ? "Custom period" : "Période personnalisée"}</span>
                </button>
              </div>
            </div>
          </section>

          {/* 6 KPI Cards */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <Activity className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  <span>{isEn ? "Active now (30m)" : "Actifs (30 min)"}</span>
                </span>
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A]">
                {fp.summary.activeNowVisitors.toLocaleString(numLocale)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {isEn
                  ? "Distinct visitors active in the last 30 minutes"
                  : "Visiteurs distincts sur les 30 dernières minutes"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <Eye className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                  <span>{isEn ? "Page views" : "Pages vues"}</span>
                </span>
                <DeltaBadge value={fp.summary.pageViewsDeltaPct} isEn={isEn} />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A]">
                {fp.summary.pageViews.toLocaleString(numLocale)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {vercelConnected
                  ? `${isEn ? "Vercel edge:" : "Vercel edge :"} ${vercel.summary.pageviews.toLocaleString(numLocale)}`
                  : `${fp.summary.pagesPerSession} ${isEn ? "pages / session" : "pages / session"}`}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <Users className="h-4 w-4 text-[#0F2A4A]" aria-hidden="true" />
                  <span>{isEn ? "Unique visitors" : "Visiteurs uniques"}</span>
                </span>
                <DeltaBadge value={fp.summary.visitorsDeltaPct} isEn={isEn} />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A]">
                {fp.summary.uniqueVisitors.toLocaleString(numLocale)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {fp.summary.sessions.toLocaleString(numLocale)}{" "}
                {isEn ? "sessions" : "sessions"} ·{" "}
                {isEn ? "Bounce:" : "Rebond :"} {fp.summary.bounceRatePct}%
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <MousePointerClick className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                  <span>{isEn ? "User actions" : "Actions utilisateur"}</span>
                </span>
                <DeltaBadge value={fp.summary.actionsDeltaPct} isEn={isEn} />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A]">
                {fp.summary.totalActions.toLocaleString(numLocale)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {isEn
                  ? "Signups, resumes, applications, checkouts, tools"
                  : "Inscriptions, CV, candidatures, achats, outils"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <TrendingUp className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                  <span>{isEn ? "Accounts & usage" : "Comptes & usage"}</span>
                </span>
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-[#0F766E]">
                  {fp.business.verificationRatePct}% {isEn ? "verified" : "vérifiés"}
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A]">
                {fp.business.newUsersCount.toLocaleString(numLocale)}
                <span className="ml-2 text-sm font-semibold text-slate-500">
                  / {fp.business.totalUsersAllTime.toLocaleString(numLocale)} total
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {fp.business.cvProfilesCount} CV (ATS {fp.business.avgAtsScore}%) ·{" "}
                {fp.business.jobApplicationsCount}{" "}
                {isEn ? "apps" : "candidatures"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <CreditCard className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                  <span>{isEn ? "Paid revenue" : "Revenus encaissés"}</span>
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  {fp.business.checkoutConversionPct}% {isEn ? "conv." : "conv."}
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-[#0F766E]">
                {fp.business.revenueXaf.toLocaleString(numLocale)} FCFA
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {fp.business.paidOrdersCount}{" "}
                {isEn ? "paid" : "payée(s)"} ({fp.business.revenueEur.toLocaleString(numLocale)} EUR) ·{" "}
                {fp.business.pendingOrdersCount} {isEn ? "pending" : "en attente"}
              </p>
            </div>
          </section>

          {/* Interactive SVG Time-Series Chart */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#0F2A4A]">
                  {isEn ? "Activity evolution" : "Évolution de l'activité"}
                </h3>
                <p className="text-xs text-slate-600">
                  {hoveredPoint
                    ? `${hoveredPoint.label} : ${hoveredPoint.primary.toLocaleString(numLocale)} (${hoveredPoint.primaryLabel}) · ${hoveredPoint.secondary.toLocaleString(numLocale)} (${hoveredPoint.secondaryLabel})`
                    : isEn
                      ? "Hover or focus a bar to inspect exact period metrics."
                      : "Survolez une barre pour voir le détail exact de la période."}
                </p>
              </div>

              {sourceView !== "vercel" && (
                <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-bold">
                  {(
                    [
                      { id: "traffic", fr: "Visites & Visiteurs", en: "Visits & Visitors" },
                      { id: "actions", fr: "Actions", en: "Actions" },
                      { id: "revenue", fr: "Revenus", en: "Revenue" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setChartMetric(m.id)}
                      className={`rounded-lg px-3 py-1.5 transition ${
                        chartMetric === m.id
                          ? "bg-white text-[#0F2A4A] shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {isEn ? m.en : m.fr}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {chartPoints.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                {isEn ? "No time-series data for this period." : "Aucune donnée temporelle sur cette période."}
              </p>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <svg
                  viewBox="0 0 800 220"
                  className="h-56 w-full min-w-[520px]"
                  role="img"
                  aria-label={isEn ? "Analytics trend chart" : "Graphique d'évolution analytique"}
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = 180 - t * 150;
                    return (
                      <line
                        key={t}
                        x1="36"
                        y1={y}
                        x2="788"
                        y2={y}
                        stroke="#E2E8F0"
                        strokeDasharray={t === 0 ? undefined : "4 4"}
                      />
                    );
                  })}
                  <text x="30" y="34" textAnchor="end" className="fill-slate-400 text-[10px]">
                    {maxPrimary.toLocaleString(numLocale)}
                  </text>
                  <text x="30" y="183" textAnchor="end" className="fill-slate-400 text-[10px]">
                    0
                  </text>

                  {chartPoints.map((pt, idx) => {
                    const chartWidth = 744;
                    const slotWidth = chartWidth / chartPoints.length;
                    const barWidth = Math.max(4, Math.min(28, slotWidth * 0.68));
                    const x = 40 + idx * slotWidth + (slotWidth - barWidth) / 2;
                    const barH = pt.primary > 0 ? Math.max(4, (pt.primary / maxPrimary) * 150) : 0;
                    const y = 180 - barH;
                    const isHovered = hoveredIdx === idx;
                    const fillColor =
                      chartMetric === "revenue" && sourceView !== "vercel"
                        ? "#0F766E"
                        : chartMetric === "actions" && sourceView !== "vercel"
                          ? "#D97706"
                          : "#0D9488";

                    return (
                      <g
                        key={`${pt.label}-${idx}`}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={40 + idx * slotWidth}
                          y={20}
                          width={slotWidth}
                          height={170}
                          fill={isHovered ? "rgba(15, 42, 74, 0.05)" : "transparent"}
                        />
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barH}
                          rx={4}
                          fill={isHovered ? "#0F2A4A" : fillColor}
                        />
                        {(idx % labelStep === 0 || idx === chartPoints.length - 1) && (
                          <text
                            x={x + barWidth / 2}
                            y={199}
                            textAnchor="middle"
                            className="fill-slate-500 text-[10px]"
                          >
                            {pt.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </section>

          {/* Funnel & Commerce Breakdown */}
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
              <h3 className="mb-4 font-display text-lg font-extrabold text-[#0F2A4A]">
                {isEn ? "Conversion funnel" : "Entonnoir de conversion"}
              </h3>
              <div className="space-y-3">
                {fp.business.funnel.map((step, idx) => {
                  const label = FUNNEL_LABELS[step.key]?.[locale] ?? step.key;
                  const colors = [
                    "bg-[#0F2A4A]",
                    "bg-[#1E3A5F]",
                    "bg-[#0D9488]",
                    "bg-[#0F766E]",
                    "bg-[#D97706]",
                    "bg-emerald-600",
                    "bg-emerald-700",
                  ];
                  return (
                    <div key={step.key} className="space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <span className="font-bold text-[#0F2A4A]">
                          {idx + 1}. {label}
                        </span>
                        <span className="text-slate-600">
                          <strong className="text-[#0F2A4A]">
                            {step.count.toLocaleString(numLocale)}
                          </strong>
                          {step.conversionFromPrevPct !== null
                            ? ` · ${step.conversionFromPrevPct}% ${isEn ? "vs prev" : "étape préc."}`
                            : ""}
                          {idx > 0
                            ? ` · ${step.conversionFromStartPct}% ${isEn ? "total" : "global"}`
                            : ""}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${colors[idx % colors.length]}`}
                          style={{
                            width: `${
                              step.count > 0
                                ? Math.max(step.conversionFromStartPct, 4)
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <h3 className="mb-4 font-display text-lg font-extrabold text-[#0F2A4A]">
                {isEn ? "Revenue breakdown" : "Répartition des revenus"}
              </h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[#FAF9F6] p-3">
                    <p className="text-slate-500">{isEn ? "Avg. order" : "Panier moyen"}</p>
                    <p className="mt-1 font-display text-base font-extrabold text-[#0F2A4A]">
                      {fp.business.avgOrderXaf.toLocaleString(numLocale)} FCFA
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FAF9F6] p-3">
                    <p className="text-slate-500">{isEn ? "Failed / Cancel" : "Échouées / Annul."}</p>
                    <p className="mt-1 font-display text-base font-extrabold text-red-700">
                      {fp.business.failedOrdersCount}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold uppercase text-slate-500">
                    {isEn ? "By product" : "Par produit"}
                  </p>
                  {fp.business.revenueByProduct.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isEn ? "No paid orders in this period." : "Aucune commande payée sur cette période."}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {fp.business.revenueByProduct.map((p) => (
                        <ProgressRow
                          key={p.productType}
                          label={getProductLabel(p.productType, locale)}
                          sublabel={`${p.ordersCount}x`}
                          value={`${p.revenueXaf.toLocaleString(numLocale)} F`}
                          pct={p.sharePct}
                          barColor="bg-[#0F766E]"
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold uppercase text-slate-500">
                    {isEn ? "By payment method" : "Par moyen de paiement"}
                  </p>
                  {fp.business.revenueByMethod.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isEn ? "No payments recorded." : "Aucun paiement enregistré."}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {fp.business.revenueByMethod.map((m) => (
                        <ProgressRow
                          key={m.key}
                          label={PAYMENT_METHOD_LABELS[m.key]?.[locale] ?? m.key}
                          value={String(m.count)}
                          pct={m.sharePct}
                          barColor="bg-[#D97706]"
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Top Pages + Route Groups & Locales */}
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-extrabold text-[#0F2A4A]">
                  {showVercelAudience
                    ? isEn
                      ? "Top pages (Vercel Edge)"
                      : "Pages les plus vues (Vercel Edge)"
                    : isEn
                      ? "Most visited pages"
                      : "Pages les plus visitées"}
                </h3>
                <Layers className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </div>

              {showVercelAudience ? (
                vercel.topPages.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {isEn ? "No Vercel page data for this range." : "Aucune page enregistrée sur Vercel."}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {vercel.topPages.map((p) => {
                      const total = vercel.summary.pageviews || 1;
                      return (
                        <ProgressRow
                          key={p.path}
                          label={p.path}
                          sublabel={`${p.visitors} ${isEn ? "vis." : "vis."}`}
                          value={String(p.pageviews)}
                          pct={Math.round((p.pageviews / total) * 1000) / 10}
                        />
                      );
                    })}
                  </div>
                )
              ) : fp.topPages.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {isEn ? "No page views recorded yet." : "Aucune page vue enregistrée sur cette période."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 uppercase text-slate-500">
                      <tr>
                        <th className="py-2 pr-3">{isEn ? "Path" : "Page"}</th>
                        <th className="py-2 pr-3">{isEn ? "Section" : "Section"}</th>
                        <th className="py-2 pr-3">{isEn ? "Views" : "Vues"}</th>
                        <th className="py-2">{isEn ? "Visitors" : "Visiteurs"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {fp.topPages.map((p) => (
                        <tr key={`${p.path}-${p.locale}`}>
                          <td className="max-w-[240px] truncate py-2.5 pr-3 font-semibold text-[#0F2A4A]">
                            {p.path}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              {getRouteGroupLabel(p.routeGroup, locale)} · {p.locale.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 font-bold text-[#0F766E]">
                            {p.views.toLocaleString(numLocale)}{" "}
                            <span className="font-normal text-slate-400">({p.sharePct}%)</span>
                          </td>
                          <td className="py-2.5 text-slate-700">
                            {p.visitors.toLocaleString(numLocale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <h3 className="mb-4 font-display text-lg font-extrabold text-[#0F2A4A]">
                  {isEn ? "Sections & language split" : "Sections & langues FR / EN"}
                </h3>
                {fp.locales.length > 0 && (
                  <div className="mb-4 space-y-2 rounded-2xl bg-[#FAF9F6] p-3">
                    {fp.locales.map((l) => (
                      <ProgressRow
                        key={l.key}
                        label={l.key === "en" ? "English (/en)" : "Français (/)"}
                        value={String(l.count)}
                        pct={l.sharePct}
                        barColor={l.key === "en" ? "bg-[#0F2A4A]" : "bg-[#0D9488]"}
                      />
                    ))}
                  </div>
                )}
                <div className="space-y-2.5">
                  {fp.routeGroups.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isEn ? "No section stats yet." : "Aucune statistique de section."}
                    </p>
                  ) : (
                    fp.routeGroups.map((rg) => (
                      <ProgressRow
                        key={rg.routeGroup}
                        label={getRouteGroupLabel(rg.routeGroup, locale)}
                        sublabel={`${rg.visitors} ${isEn ? "vis." : "vis."}`}
                        value={String(rg.views)}
                        pct={rg.sharePct}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* User Actions Breakdown */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                <h3 className="font-display text-lg font-extrabold text-[#0F2A4A]">
                  {isEn ? "Tracked user actions" : "Actions utilisateur suivies"}
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleCategoryChange(opt.key)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      categoryFilter === opt.key
                        ? "bg-[#0F2A4A] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {isEn ? opt.en : opt.fr}
                  </button>
                ))}
              </div>
            </div>

            {fp.topActions.length === 0 ? (
              <p className="mt-5 text-xs text-slate-500">
                {isEn
                  ? "No tracked actions match this filter yet."
                  : "Aucune action enregistrée pour ce filtre sur la période."}
              </p>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {fp.topActions.map((act) => (
                  <div
                    key={`${act.eventName}-${act.category}`}
                    className="rounded-2xl border border-slate-200 bg-[#FAF9F6] p-3.5"
                  >
                    <ProgressRow
                      label={getActionLabel(act.eventName, locale)}
                      sublabel={`${act.category} · ${act.uniqueVisitors} ${isEn ? "vis." : "vis."}`}
                      value={act.count.toLocaleString(numLocale)}
                      pct={act.sharePct}
                      barColor="bg-[#D97706]"
                    />
                  </div>
                ))}
              </div>
            )}

            {vercelConnected && vercel.customEvents.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="mb-2 text-xs font-bold uppercase text-slate-500">
                  {isEn ? "Vercel custom events" : "Événements personnalisés Vercel"}
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {vercel.customEvents.map((ev) => (
                    <div
                      key={ev.eventName}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs"
                    >
                      <span className="truncate font-semibold text-[#0F2A4A]">{ev.eventName}</span>
                      <span className="font-bold text-[#0F766E]">
                        {ev.count} ({ev.visitors})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Audience Breakdown: Countries, Referrers/UTM, Devices/Browsers/OS */}
          <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {/* Countries */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center gap-2">
                <Globe2 className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                <h3 className="font-display text-base font-extrabold text-[#0F2A4A]">
                  {isEn ? "Visitor countries" : "Pays des visiteurs"}
                </h3>
              </div>
              <div className="space-y-2.5">
                {showVercelAudience ? (
                  vercel.topCountries.length === 0 ? (
                    <p className="text-xs text-slate-500">{isEn ? "No data" : "Aucune donnée"}</p>
                  ) : (
                    vercel.topCountries.map((c) => {
                      const display = getCountryDisplayFromIso(c.country, locale);
                      const total = vercel.summary.pageviews || 1;
                      return (
                        <ProgressRow
                          key={c.country}
                          label={`${display.flag ? `${display.flag} ` : ""}${display.label}`}
                          value={String(c.pageviews)}
                          pct={Math.round((c.pageviews / total) * 1000) / 10}
                        />
                      );
                    })
                  )
                ) : fp.topCountries.length === 0 ? (
                  <p className="text-xs text-slate-500">{isEn ? "No data" : "Aucune donnée"}</p>
                ) : (
                  fp.topCountries.map((c) => {
                    const display = getCountryDisplayFromIso(c.countryCode, locale);
                    return (
                      <ProgressRow
                        key={c.countryCode}
                        label={`${display.flag ? `${display.flag} ` : ""}${display.label}`}
                        sublabel={`${c.visitors} ${isEn ? "vis." : "vis."}`}
                        value={String(c.visits)}
                        pct={c.sharePct}
                      />
                    );
                  })
                )}
              </div>
            </div>

            {/* Referrers & UTM */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <h3 className="mb-4 font-display text-base font-extrabold text-[#0F2A4A]">
                {isEn ? "Acquisition & referrers" : "Sources & référents"}
              </h3>
              <div className="space-y-2.5">
                {showVercelAudience ? (
                  vercel.topReferrers.length === 0 ? (
                    <p className="text-xs text-slate-500">{isEn ? "No data" : "Aucune donnée"}</p>
                  ) : (
                    vercel.topReferrers.map((r) => {
                      const total = vercel.summary.pageviews || 1;
                      return (
                        <ProgressRow
                          key={r.referrer}
                          label={r.referrer}
                          value={String(r.pageviews)}
                          pct={Math.round((r.pageviews / total) * 1000) / 10}
                          barColor="bg-[#0F2A4A]"
                        />
                      );
                    })
                  )
                ) : fp.topReferrers.length === 0 ? (
                  <p className="text-xs text-slate-500">{isEn ? "No data" : "Aucune donnée"}</p>
                ) : (
                  fp.topReferrers.map((r) => (
                    <ProgressRow
                      key={r.key}
                      label={
                        r.key === "direct"
                          ? isEn
                            ? "Direct traffic"
                            : "Accès direct"
                          : r.key === "internal"
                            ? isEn
                              ? "Internal navigation"
                              : "Navigation interne"
                            : r.key
                      }
                      value={String(r.count)}
                      pct={r.sharePct}
                      barColor="bg-[#0F2A4A]"
                    />
                  ))
                )}
              </div>

              {!showVercelAudience && fp.topUtmSources.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="mb-2 text-[11px] font-bold uppercase text-slate-500">
                    {isEn ? "UTM Campaigns" : "Campagnes UTM"}
                  </p>
                  <div className="space-y-2">
                    {fp.topUtmSources.map((u) => (
                      <ProgressRow
                        key={u.key}
                        label={u.key}
                        value={String(u.count)}
                        pct={u.sharePct}
                        barColor="bg-[#D97706]"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Devices, Browsers, OS */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center gap-2">
                <Monitor className="h-4 w-4 text-[#0F2A4A]" aria-hidden="true" />
                <Smartphone className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                <h3 className="font-display text-base font-extrabold text-[#0F2A4A]">
                  {isEn ? "Devices & browsers" : "Appareils & navigateurs"}
                </h3>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase text-slate-500">
                    {isEn ? "Device types" : "Types d'appareils"}
                  </p>
                  {(showVercelAudience ? vercel.devices : fp.devices).length === 0 ? (
                    <p className="text-xs text-slate-500">{isEn ? "No data" : "Aucune donnée"}</p>
                  ) : showVercelAudience ? (
                    vercel.devices.map((d) => {
                      const total = vercel.summary.pageviews || 1;
                      return (
                        <ProgressRow
                          key={d.device}
                          label={d.device}
                          value={String(d.pageviews)}
                          pct={Math.round((d.pageviews / total) * 1000) / 10}
                        />
                      );
                    })
                  ) : (
                    fp.devices.map((d) => (
                      <ProgressRow
                        key={d.key}
                        label={d.key}
                        value={String(d.count)}
                        pct={d.sharePct}
                      />
                    ))
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase text-slate-500">
                    {isEn ? "Browsers" : "Navigateurs"}
                  </p>
                  {(showVercelAudience ? vercel.browsers : fp.browsers)
                    .slice(0, 5)
                    .map((b) =>
                      "browser" in b ? (
                        <ProgressRow
                          key={b.browser}
                          label={b.browser}
                          value={String(b.pageviews)}
                          pct={
                            Math.round(
                              (b.pageviews / (vercel?.summary.pageviews || 1)) * 1000
                            ) / 10
                          }
                          barColor="bg-[#0F2A4A]"
                        />
                      ) : (
                        <ProgressRow
                          key={b.key}
                          label={b.key}
                          value={String(b.count)}
                          pct={b.sharePct}
                          barColor="bg-[#0F2A4A]"
                        />
                      )
                    )}
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase text-slate-500">
                    {isEn ? "Operating systems" : "Systèmes d'exploitation"}
                  </p>
                  {(showVercelAudience ? vercel.operatingSystems : fp.operatingSystems)
                    .slice(0, 5)
                    .map((osItem) =>
                      "os" in osItem ? (
                        <ProgressRow
                          key={osItem.os}
                          label={osItem.os}
                          value={String(osItem.pageviews)}
                          pct={
                            Math.round(
                              (osItem.pageviews / (vercel?.summary.pageviews || 1)) * 1000
                            ) / 10
                          }
                          barColor="bg-[#0F766E]"
                        />
                      ) : (
                        <ProgressRow
                          key={osItem.key}
                          label={osItem.key}
                          value={String(osItem.count)}
                          pct={osItem.sharePct}
                          barColor="bg-[#0F766E]"
                        />
                      )
                    )}
                </div>
              </div>
            </div>
          </section>

          {/* Live Activity Stream */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="font-display text-lg font-extrabold text-[#0F2A4A]">
                {isEn
                  ? `Recent visits & actions (${filteredStream.length})`
                  : `Dernières visites et actions (${filteredStream.length})`}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                  {(
                    [
                      { id: "all", fr: "Tout", en: "All" },
                      { id: "page_view", fr: "Visites", en: "Visits" },
                      { id: "action", fr: "Actions", en: "Actions" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setStreamTypeFilter(t.id)}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        streamTypeFilter === t.id
                          ? "bg-white text-[#0F2A4A] shadow-xs"
                          : "text-slate-600"
                      }`}
                    >
                      {isEn ? t.en : t.fr}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  value={streamQuery}
                  onChange={(e) => setStreamQuery(e.target.value)}
                  placeholder={isEn ? "Filter path, action, ISO..." : "Filtrer page, action, pays..."}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs"
                />
              </div>
            </div>

            {filteredStream.length === 0 ? (
              <p className="mt-5 text-xs text-slate-500">
                {isEn ? "No matching events." : "Aucun événement correspondant."}
              </p>
            ) : (
              <div className="mt-4 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                {filteredStream.map((ev) => {
                  const country = getCountryDisplayFromIso(ev.countryCode, locale);
                  const metaEntries = Object.entries(ev.metadata || {}).slice(0, 4);
                  return (
                    <div
                      key={ev.id}
                      className="flex flex-col gap-1.5 rounded-2xl border border-slate-200 bg-[#FAF9F6] p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              ev.eventType === "action"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-teal-100 text-[#0F766E]"
                            }`}
                          >
                            {getActionLabel(ev.eventName, locale)}
                          </span>
                          <span className="truncate font-semibold text-[#0F2A4A]">{ev.path}</span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {ev.locale.toUpperCase()}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span>
                            {country.flag ? `${country.flag} ` : ""}
                            {country.label}
                          </span>
                          <span>·</span>
                          <span>
                            {ev.deviceType} / {ev.browser} / {ev.os}
                          </span>
                          {metaEntries.map(([k, v]) => (
                            <span
                              key={k}
                              className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600"
                            >
                              {k}={String(v)}
                            </span>
                          ))}
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-slate-500">
                        {new Date(ev.createdAt).toLocaleString(numLocale)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
