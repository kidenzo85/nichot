import Link from "next/link";
import { Briefcase, Compass, Home } from "lucide-react";
import { localizedHref } from "@/lib/i18n/routes";
import { getRequestLocale } from "@/lib/i18n/server";

export default async function NotFound() {
  const locale = await getRequestLocale();
  const isEn = locale === "en";

  return (
    <div className="mx-auto my-12 max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[#0F2A4A]">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-display text-2xl font-extrabold text-[#0F2A4A]">
        {isEn ? "We could not find this page." : "Nous ne trouvons pas cette page."}
      </h1>
      <p className="mt-2 text-base text-slate-600">
        {isEn
          ? "This page may have moved. Head back to the home page to get right back on track."
          : "Cette page a peut-être changé de place. Retourne à l'accueil pour retrouver ton chemin facilement."}
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href={localizedHref("home", locale)}
          className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-6 py-3 text-base font-bold text-white hover:bg-[#1E3A5F]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>{isEn ? "Back to home" : "Retour à l'accueil"}</span>
        </Link>
        <Link
          href={localizedHref("jobs", locale)}
          className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-bold text-[#0F2A4A] hover:bg-slate-50"
        >
          <Briefcase className="h-4 w-4" aria-hidden="true" />
          <span>{isEn ? "Browse job offers" : "Voir les offres d'emploi"}</span>
        </Link>
      </div>
    </div>
  );
}
