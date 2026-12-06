"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, FileText, Globe2, Home, Newspaper } from "lucide-react";

const MOBILE_TABS = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/pays", label: "Pays", icon: Globe2 },
  { href: "/emplois", label: "Emplois", icon: Briefcase },
  { href: "/cv-studio", label: "Mon CV", icon: FileText },
  { href: "/blog", label: "Guides", icon: Newspaper },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Menu rapide mobile"
      className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/98 px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(15,42,74,0.08)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex min-h-[60px] touch-manipulation flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-center transition ${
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
