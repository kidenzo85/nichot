import Link from "next/link";
import { Briefcase, Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto my-12 max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[#0F2A4A]">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-display text-2xl font-extrabold text-[#0F2A4A]">
        Nous ne trouvons pas cette page.
      </h1>
      <p className="mt-2 text-base text-slate-600">
        Cette page a peut-être changé de place. Retourne à l&apos;accueil pour retrouver ton
        chemin facilement.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/"
          className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-6 py-3 text-base font-bold text-white hover:bg-[#1E3A5F]"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Retour à l&apos;accueil</span>
        </Link>
        <Link
          href="/emplois"
          className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-bold text-[#0F2A4A] hover:bg-slate-50"
        >
          <Briefcase className="h-4 w-4" aria-hidden="true" />
          <span>Voir les offres d&apos;emploi</span>
        </Link>
      </div>
    </div>
  );
}
