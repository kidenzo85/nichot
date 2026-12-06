import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { listCountries, listPrograms } from "@/db/repository";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CountryStatusBadge } from "@/components/country-status-badge";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Toutes les Procédures de Voyage et d'Immigration 2026",
  description:
    "Comparez les programmes et démarches officielles (Canada Entrée Express, Lituanie MIGRIS, France Passeport Talent, Allemagne Chancenkarte, Chine Visa Z, Russie HQS).",
};

export default async function ProceduresPage() {
  const [countries, programs] = await Promise.all([listCountries(), listPrograms()]);
  const countryBySlug = new Map(countries.map((c) => [c.slug, c]));

  return (
    <div className="space-y-8">
      <PageBreadcrumb
        backHref="/"
        backLabel="← Retour à l'accueil"
        items={[{ label: "Accueil", href: "/" }, { label: "Procédures" }]}
      />

      <header>
        <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          Toutes les procédures de voyage et d&apos;immigration
        </h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600">
          Choisis un programme pour tester ton éligibilité en 60 secondes, voir les frais
          officiels et suivre les étapes pas à pas sans intermédiaire.
        </p>
      </header>

      <div className="grid gap-5 md:grid-cols-2">
        {programs.map((program) => {
          const country = countryBySlug.get(program.countrySlug);
          return (
            <article
              key={program.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#0F2A4A]">
                    <span>{country?.flagEmoji || "🌍"}</span>
                    <span>{country?.name || program.countrySlug}</span>
                  </span>
                  <CountryStatusBadge status={program.status} />
                </div>

                <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
                  {program.name}
                </h2>
                <p className="mt-2 text-sm text-slate-600">{program.shortSummary}</p>

                <div className="mt-4 space-y-1 text-xs text-slate-700">
                  <p>
                    <strong>Frais officiels :</strong> {program.estimatedCostLabel}
                  </p>
                  <p>
                    <strong>Délai moyen :</strong> {program.processingTimeLabel}
                  </p>
                </div>
              </div>

              <Link
                href={`/pays/${program.countrySlug}/${program.slug}`}
                className="mt-5 flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-bold text-white hover:bg-[#1E3A5F]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Ouvrir la procédure guidée →</span>
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
