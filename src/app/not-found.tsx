import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto my-12 max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <p className="text-4xl" aria-hidden="true">
        🧭
      </p>
      <h1 className="mt-3 font-display text-2xl font-extrabold text-[#0F2A4A]">
        Nous ne trouvons pas cette page.
      </h1>
      <p className="mt-2 text-base text-slate-600">
        Cette page a peut-être changé de place. Retourne à l&apos;accueil pour retrouver ton
        chemin facilement.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/"
          className="inline-flex min-h-[56px] items-center justify-center rounded-xl bg-[#0F2A4A] px-6 py-3 text-base font-bold text-white hover:bg-[#1E3A5F]"
        >
          🏠 Retour à l&apos;accueil
        </Link>
        <Link
          href="/emplois"
          className="inline-flex min-h-[56px] items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-bold text-[#0F2A4A] hover:bg-slate-50"
        >
          💼 Voir les offres d&apos;emploi
        </Link>
      </div>
    </div>
  );
}
