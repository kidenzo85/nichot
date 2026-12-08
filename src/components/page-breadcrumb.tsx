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

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <Link
        href={backHref}
        className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#0F2A4A] shadow-xs transition hover:border-[#0F2A4A] hover:bg-slate-50"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{resolvedBackLabel.replace(/^←\s*/, "")}</span>
      </Link>

      <nav
        aria-label={locale === "en" ? "Breadcrumb" : "Fil d'Ariane"}
        className="flex flex-wrap items-center gap-1.5 text-sm text-slate-600"
      >
        {items.map((item, idx) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />}
            {item.href ? (
              <Link href={item.href} className="font-medium hover:text-[#0F2A4A] hover:underline">
                {item.label}
              </Link>
            ) : (
              <span className="font-semibold text-[#0F2A4A]">{item.label}</span>
            )}
          </span>
        ))}
      </nav>
    </div>
  );
}
