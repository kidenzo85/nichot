"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Compass, FileText, Globe2, Home, Newspaper, Route, ShieldCheck, User } from "lucide-react";
import { useCurrency } from "./currency-provider";
import { useVisitorCountry } from "./visitor-country-provider";
import { VISITOR_COUNTRY_OPTIONS } from "@/lib/geo-shared";
import type { CurrencyCode } from "@/types/domain";

interface SiteHeaderProps {
  syncIntervalMinutes: number;
  lastSyncLabel: string;
  userRole: "user" | "admin" | null;
  userName: string | null;
}

const NAV_ITEMS = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/pays", label: "Pays", icon: Globe2 },
  { href: "/emplois", label: "Emplois", icon: Briefcase },
  { href: "/procedures", label: "Je suis ma procédure", icon: Route },
  { href: "/cv-studio", label: "Faire mon CV", icon: FileText },
  { href: "/blog", label: "Guides", icon: Newspaper },
];

export function SiteHeader({
  syncIntervalMinutes,
  lastSyncLabel,
  userRole,
  userName,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const { currency, setCurrency } = useCurrency();
  const { visitorCountry, setVisitorCountry } = useVisitorCountry();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      {/* Bandeau de confiance, géolocalisation visiteur & devise */}
      <div className="bg-[#0F2A4A] px-3 py-1.5 text-xs text-slate-100 sm:px-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 font-medium">
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="sm:hidden">
              À jour {lastSyncLabel} · {syncIntervalMinutes}m
            </span>
            <span className="hidden sm:inline">
              Données vérifiées · Mis à jour {lastSyncLabel} (cycle auto toutes les{" "}
              {syncIntervalMinutes} min)
            </span>
          </p>
          <div className="flex items-center gap-2">
            <label htmlFor="visitor-country-select" className="hidden text-slate-300 md:inline">
              Votre pays :
            </label>
            <select
              id="visitor-country-select"
              aria-label="Pays du visiteur"
              value={visitorCountry}
              onChange={(e) => setVisitorCountry(e.target.value)}
              className="min-h-[30px] max-w-[155px] rounded-md border border-slate-600 bg-[#1E3A5F] px-2 py-0.5 text-xs font-semibold text-white sm:max-w-[200px]"
            >
              {VISITOR_COUNTRY_OPTIONS.map((opt) => (
                <option key={opt.slug} value={opt.slug}>
                  {opt.flagEmoji} {opt.name}
                </option>
              ))}
            </select>

            <label htmlFor="currency-select" className="hidden text-slate-300 lg:inline">
              Devise :
            </label>
            <select
              id="currency-select"
              aria-label="Devise d'affichage"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="min-h-[30px] rounded-md border border-slate-600 bg-[#1E3A5F] px-2 py-0.5 text-xs font-semibold text-white"
            >
              <option value="XAF">FCFA</option>
              <option value="EUR">Euro (€)</option>
              <option value="CAD">Dollar CA ($)</option>
              <option value="USD">Dollar US ($)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Navigation principale */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 sm:py-2.5">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-xl px-1 py-0.5 text-left transition hover:opacity-90 sm:gap-2.5"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F2A4A] to-[#0D9488] text-white shadow-sm sm:h-11 sm:w-11">
            <Compass className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
          </span>
          <div>
            <span className="block font-display text-lg font-extrabold leading-tight tracking-tight text-[#0F2A4A] sm:text-xl">
              Nichot
            </span>
            <span className="block whitespace-nowrap text-[11px] font-medium text-slate-600 sm:hidden">
              Emploi · Procédures · CV
            </span>
            <span className="hidden whitespace-nowrap text-[11px] font-medium text-slate-600 sm:block">
              Travail, Procédures &amp; CV sur-mesure
            </span>
          </div>
        </Link>

        {/* Liens Desktop */}
        <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-[#0F2A4A] text-white shadow-sm"
                    : "text-slate-700 hover:bg-slate-100 hover:text-[#0F2A4A]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Actions droite */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/tarifs"
            className="hidden whitespace-nowrap rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900 transition hover:bg-amber-100 sm:inline-flex"
          >
            Packs &amp; Tarifs
          </Link>

          {userRole === "admin" && (
            <Link
              href="/admin"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-900 transition hover:bg-emerald-100 md:inline-flex"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Admin</span>
            </Link>
          )}

          <Link
            href="/mon-espace"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0D9488] px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0F766E] sm:px-4"
          >
            <User className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{userName ? userName.split(" ")[0] : "Mon espace"}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
