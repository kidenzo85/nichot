"use client";

import type { Locale } from "@/lib/i18n/config";
import type { OpenStatus } from "@/types/domain";
import { useLocale } from "./locale-provider";

export function CountryStatusBadge({
  status,
  locale: localeProp,
}: {
  status: OpenStatus;
  locale?: Locale;
}) {
  const { locale: ctxLocale } = useLocale();
  const isEn = (localeProp ?? ctxLocale) === "en";

  if (status === "ouvert") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
        {isEn ? "Actively open" : "Ouvert activement"}
      </span>
    );
  }
  if (status === "selectif") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
        <span className="h-2 w-2 shrink-0 rounded-full bg-amber-600" aria-hidden="true" />
        {isEn ? "Selective review" : "Sélectif sur dossier"}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-900">
      <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" aria-hidden="true" />
      {isEn ? "Quota / HQS" : "Sur quota / HQS"}
    </span>
  );
}
