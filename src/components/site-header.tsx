"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Calculator, Compass, FileText, Globe2, GraduationCap, Home, MapPin, Newspaper, Plane, Route, User } from "lucide-react";
import { useCurrency } from "./currency-provider";
import { useVisitorCountry } from "./visitor-country-provider";
import { useLocale } from "./locale-provider";
import { VISITOR_COUNTRY_OPTIONS } from "@/lib/geo-shared";
import { localizedHref, switchLocalePathname } from "@/lib/i18n/routes";
import { getLocalizedCountryLabel } from "@/lib/i18n/data-en";
import type { CurrencyCode } from "@/types/domain";
import type { UserRole } from "@/lib/roles";

interface SiteHeaderProps {
  syncIntervalMinutes: number;
  lastSyncLabel: string;
  userRole?: UserRole | null;
  userName: string | null;
}

export function SiteHeader({
  syncIntervalMinutes,
  lastSyncLabel,
  userRole: _userRole,
  userName,
}: SiteHeaderProps) {
  void _userRole;
  const pathname = usePathname() || "/";
  const { locale, alternatePath } = useLocale();
  const isEn = locale === "en";
  const { currency, setCurrency } = useCurrency();
  const { visitorCountry, visitorOption, isAutoDetected, setVisitorCountry } =
    useVisitorCountry();
  const [pendingNav, setPendingNav] = useState<{
    href: string;
    fromPathname: string;
  } | null>(null);
  const pendingHref =
    pendingNav && pendingNav.fromPathname === pathname ? pendingNav.href : null;

  const homeHref = localizedHref("home", locale);
  const frSwitchHref = switchLocalePathname(pathname, "fr", alternatePath);
  const enSwitchHref = switchLocalePathname(pathname, "en", alternatePath);

  const navItems = [
    { href: localizedHref("home", locale), label: isEn ? "Home" : "Accueil", icon: Home },
    { href: localizedHref("countries", locale), label: isEn ? "Countries" : "Pays", icon: Globe2 },
    { href: localizedHref("jobs", locale), label: isEn ? "Jobs" : "Emplois", icon: Briefcase },
    {
      href: localizedHref("procedures", locale),
      label: isEn ? "Work Visas" : "Procédures",
      icon: Route,
    },
    {
      href: localizedHref("opportunities", locale),
      label: isEn ? "Study & Visit" : "Opportunités",
      icon: GraduationCap,
    },
    {
      href: localizedHref("cvStudio", locale),
      label: isEn ? "Resume" : "Mon CV",
      icon: FileText,
    },
    { href: localizedHref("blog", locale), label: isEn ? "Guides" : "Guides", icon: Newspaper },
  ];

  const mobileQuickLinks = [
    {
      href: localizedHref("procedures", locale),
      label: isEn ? "Work Visas" : "Procédures",
      icon: Route,
    },
    {
      href: localizedHref("opportunities", locale),
      label: isEn ? "Study, Grants & Visit" : "Études, Bourses & Visite",
      icon: GraduationCap,
    },
    {
      href: localizedHref("simulator", locale),
      label: isEn ? "Cost Calculator" : "Simulateur",
      icon: Calculator,
    },
    {
      href: localizedHref("visaFree", locale),
      label: isEn ? "Visa-Free" : "Sans visa",
      icon: Plane,
    },
  ];

  return (
    <>
      {/* Bandeau de confiance, géolocalisation visiteur, devise & sélecteur FR/EN (non-sticky sur mobile pour préserver la hauteur d'écran) */}
      <div className="no-print bg-[#0F2A4A] px-3 py-1.5 text-xs text-slate-100 sm:px-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 font-medium">
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
            <span className="sm:hidden">
              {isEn
                ? `Updated ${lastSyncLabel} · ${syncIntervalMinutes}m`
                : `À jour ${lastSyncLabel} · ${syncIntervalMinutes}m`}
            </span>
            <span className="hidden sm:inline">
              {isEn
                ? `Verified data · Updated ${lastSyncLabel} (auto sync every ${syncIntervalMinutes} min)`
                : `Données vérifiées · Mis à jour ${lastSyncLabel} (cycle auto toutes les ${syncIntervalMinutes} min)`}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <label
              htmlFor="visitor-country-select"
              className="inline-flex items-center gap-1 text-slate-200"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
              <span className="md:hidden">{isEn ? "From:" : "Départ :"}</span>
              <span className="hidden md:inline">{isEn ? "Your country:" : "Votre pays :"}</span>
            </label>
            <select
              id="visitor-country-select"
              aria-label={isEn ? "Visitor country" : "Pays du visiteur"}
              title={
                isAutoDetected
                  ? isEn
                    ? "Automatically detected country (you can change it anytime)"
                    : "Pays détecté automatiquement (modifiable à tout moment)"
                  : isEn
                    ? "Your selected country (you can change it anytime)"
                    : "Votre pays sélectionné (modifiable à tout moment)"
              }
              value={visitorCountry}
              onChange={(e) => setVisitorCountry(e.target.value)}
              className="min-h-[36px] max-w-[138px] rounded-lg border border-slate-600 bg-[#1E3A5F] px-2 py-1 text-xs font-semibold text-white sm:min-h-[32px] sm:max-w-[190px]"
            >
              <optgroup
                label={
                  isAutoDetected
                    ? isEn
                      ? "Detected country"
                      : "Pays détecté"
                    : isEn
                      ? "Your country"
                      : "Votre pays"
                }
              >
                <option value={visitorOption.slug}>
                  {visitorOption.flagEmoji} {getLocalizedCountryLabel(visitorOption, locale)}
                </option>
              </optgroup>
              <optgroup label={isEn ? "Change country" : "Tous les pays"}>
                {VISITOR_COUNTRY_OPTIONS.filter((opt) => opt.slug !== visitorOption.slug).map(
                  (opt) => (
                    <option key={opt.slug} value={opt.slug}>
                      {opt.flagEmoji} {getLocalizedCountryLabel(opt, locale)}
                    </option>
                  )
                )}
              </optgroup>
            </select>

            <label htmlFor="currency-select" className="hidden text-slate-300 lg:inline">
              {isEn ? "Currency:" : "Devise :"}
            </label>
            <select
              id="currency-select"
              aria-label={isEn ? "Display currency" : "Devise d'affichage"}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="min-h-[36px] rounded-lg border border-slate-600 bg-[#1E3A5F] px-2 py-1 text-xs font-semibold text-white sm:min-h-[32px]"
            >
              <option value="XAF">{isEn ? "XAF (FCFA)" : "FCFA"}</option>
              <option value="EUR">Euro (€)</option>
              <option value="CAD">{isEn ? "CAD ($)" : "Dollar CA ($)"}</option>
              <option value="USD">{isEn ? "USD ($)" : "Dollar US ($)"}</option>
            </select>

            <div
              role="group"
              aria-label={isEn ? "Switch language" : "Choisir la langue"}
              className="inline-flex items-center overflow-hidden rounded-lg border border-slate-500 bg-[#1E3A5F] text-[11px] font-bold"
            >
              <Link
                href={frSwitchHref}
                hrefLang="fr"
                className={`inline-flex min-h-[36px] min-w-[34px] items-center justify-center px-2.5 py-1 transition sm:min-h-[30px] sm:px-2 ${
                  locale === "fr"
                    ? "bg-white text-[#0F2A4A]"
                    : "text-slate-200 hover:bg-slate-700"
                }`}
              >
                FR
              </Link>
              <Link
                href={enSwitchHref}
                hrefLang="en"
                className={`inline-flex min-h-[36px] min-w-[34px] items-center justify-center px-2.5 py-1 transition sm:min-h-[30px] sm:px-2 ${
                  locale === "en"
                    ? "bg-white text-[#0F2A4A]"
                    : "text-slate-200 hover:bg-slate-700"
                }`}
              >
                EN
              </Link>
            </div>
          </div>
        </div>
      </div>

      <header className="no-print sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        {/* Navigation principale */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 sm:py-2.5">
          <Link
            href={homeHref}
            prefetch={true}
            onClick={() => {
              if (pathname !== homeHref) {
                setPendingNav({ href: homeHref, fromPathname: pathname });
              }
            }}
            className="flex min-w-0 shrink items-center gap-2 rounded-xl px-1 py-0.5 text-left transition active:scale-[0.98] hover:opacity-90 sm:shrink-0 sm:gap-2.5"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F2A4A] to-[#0D9488] text-white shadow-sm sm:h-11 sm:w-11">
              <Compass className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="block font-display text-lg font-extrabold leading-tight tracking-tight text-[#0F2A4A] sm:text-xl">
                Nichot
              </span>
              <span className="block truncate whitespace-nowrap text-[11px] font-medium text-slate-600 sm:hidden">
                {isEn ? "Jobs · Visas · Resumes" : "Emploi · Procédures · CV"}
              </span>
              <span className="hidden whitespace-nowrap text-[11px] font-medium text-slate-600 sm:block">
                {isEn
                  ? "Jobs, Official Visas & ATS Resumes"
                  : "Travail, Procédures & CV sur-mesure"}
              </span>
            </div>
          </Link>

          {/* Liens Desktop */}
          <nav
            aria-label={isEn ? "Main navigation" : "Navigation principale"}
            className="hidden items-center gap-0.5 lg:flex xl:gap-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pendingHref
                ? pendingHref === item.href
                : item.href === homeHref
                  ? pathname === homeHref
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    if (pathname !== item.href) {
                      setPendingNav({ href: item.href, fromPathname: pathname });
                    }
                  }}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-[13px] font-semibold transition active:scale-[0.97] xl:px-3 xl:text-sm ${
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
              href={localizedHref("pricing", locale)}
              prefetch={true}
              className="hidden whitespace-nowrap rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 transition active:scale-[0.97] hover:bg-amber-100 sm:inline-flex xl:text-sm"
            >
              {isEn ? "Packs & Pricing" : "Packs & Tarifs"}
            </Link>

            <Link
              href={localizedHref("account", locale)}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0D9488] px-3 py-2 text-xs font-bold text-white shadow-sm transition active:scale-[0.97] hover:bg-[#0F766E] sm:min-h-[44px] sm:px-4 sm:text-sm"
            >
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{userName ? userName.split(" ")[0] : isEn ? "My Account" : "Mon espace"}</span>
            </Link>
          </div>
        </div>

        {/* Accès rapide mobile aux procédures, opportunités, simulateur et sans-visa */}
        <nav
          aria-label={isEn ? "Quick pathways menu" : "Accès rapide parcours"}
          className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-slate-100 bg-slate-50/80 px-3 py-1.5 lg:hidden"
        >
          {mobileQuickLinks.map((item) => {
            const Icon = item.icon;
            const active = pendingHref
              ? pendingHref === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  if (pathname !== item.href) {
                    setPendingNav({ href: item.href, fromPathname: pathname });
                  }
                }}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-bold transition active:scale-[0.97] ${
                  active
                    ? "border-[#0F2A4A] bg-[#0F2A4A] text-white"
                    : "border-slate-200 bg-white text-[#0F2A4A] hover:bg-slate-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}
