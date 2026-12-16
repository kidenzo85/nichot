"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, FileText, Globe2, Home, Newspaper } from "lucide-react";
import { useLocale } from "./locale-provider";
import { localizedHref } from "@/lib/i18n/routes";

export function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const { locale } = useLocale();
  const isEn = locale === "en";
  const homeHref = localizedHref("home", locale);
  const [pendingNav, setPendingNav] = useState<{
    href: string;
    fromPathname: string;
  } | null>(null);
  const pendingHref =
    pendingNav && pendingNav.fromPathname === pathname ? pendingNav.href : null;

  const mobileTabs = [
    { href: homeHref, label: isEn ? "Home" : "Accueil", icon: Home },
    { href: localizedHref("countries", locale), label: isEn ? "Countries" : "Pays", icon: Globe2 },
    { href: localizedHref("jobs", locale), label: isEn ? "Jobs" : "Emplois", icon: Briefcase },
    { href: localizedHref("cvStudio", locale), label: isEn ? "Resume" : "Mon CV", icon: FileText },
    { href: localizedHref("blog", locale), label: "Guides", icon: Newspaper },
  ];

  return (
    <nav
      aria-label={isEn ? "Quick mobile menu" : "Menu rapide mobile"}
      className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/98 px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(15,42,74,0.08)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active = pendingHref
            ? pendingHref === tab.href
            : tab.href === homeHref
              ? pathname === homeHref
              : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={true}
              onClick={() => {
                if (pathname !== tab.href) {
                  setPendingNav({ href: tab.href, fromPathname: pathname });
                }
              }}
              className={`flex min-h-[60px] touch-manipulation flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-center transition active:scale-95 ${
                active
                  ? "bg-[#0F2A4A] text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-bold leading-tight">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
