"use client";

import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useLocale } from "./locale-provider";

export interface BreadcrumbSegment {
  label: string;
  href?: string;
}

interface PageBreadcrumbProps {
  backHref: string;
  backLabel?: string;
  items: BreadcrumbSegment[];
}

export function PageBreadcrumb({
  backHref,
  backLabel,
  items,
}: PageBreadcrumbProps) {
  const { locale } = useLocale();
  const resolvedBackLabel = backLabel ?? (locale === "en" ? "Back" : "Retour");
  const cleanBackLabel = resolvedBackLabel.replace(/^(?:←|<-)\s*/, "");

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-6 sm:gap-3">
      <Link
        href={backHref}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#0F2A4A] shadow-xs transition hover:border-[#0F2A4A] hover:bg-slate-50 sm:min-h-[48px] sm:px-4 sm:text-sm"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{cleanBackLabel}</span>
      </Link>

      <nav
        aria-label={locale === "en" ? "Breadcrumb" : "Fil d'Ariane"}
        className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-slate-600 sm:text-sm"
      >
        {items.map((item, idx) => (
          <span key={item.label} className="inline-flex min-w-0 items-center gap-1.5">
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />}
            {item.href ? (
              <Link
                href={item.href}
                className="inline-flex min-h-[36px] items-center font-medium hover:text-[#0F2A4A] hover:underline sm:min-h-0"
              >
                {item.label}
              </Link>
            ) : (
              <span className="truncate font-semibold text-[#0F2A4A]">{item.label}</span>
            )}
          </span>
        ))}
      </nav>
    </div>
  );
}
