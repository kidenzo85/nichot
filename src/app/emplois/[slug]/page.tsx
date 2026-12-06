import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Briefcase, ExternalLink, FileText, Globe2, MapPin, ShieldCheck } from "lucide-react";
import { getCountryBySlug, getJobBySlugOrId } from "@/db/repository";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJobBySlugOrId(slug);
  if (!job) return { title: "Offre introuvable" };
  return {
    title: `${job.title} — ${job.company} (${job.city})`,
    description: job.description,
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const job = await getJobBySlugOrId(slug);
  if (!job) {
    notFound();
  }

  const country = await getCountryBySlug(job.countrySlug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    datePosted: job.publishedAt,
    employmentType: job.contractType,
    hiringOrganization: {
      "@type": "Organization",
      name: job.company,
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: job.city,
        addressCountry: country?.countryCode || "FR",
      },
    },
  };

  return (
    <div className="space-y-8">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref="/emplois"
        backLabel="← Retour aux offres"
        items={[
          { label: "Accueil", href: "/" },
          { label: "Offres d'emploi", href: "/emplois" },
          { label: job.title },
        ]}
      />

      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="flex flex-wrap items-center gap-2">
          {country && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
              <span>{country.flagEmoji}</span>
              <span>{country.name}</span>
            </span>
          )}
          {job.visaSponsorship ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Parrainage visa disponible
            </span>
          ) : (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-900">
              Poste local
            </span>
          )}
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900">
            {job.sector}
          </span>
        </div>

        <h1 className="mt-4 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          {job.title}
        </h1>

        <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Briefcase className="h-4 w-4 text-slate-400" aria-hidden="true" />
            {job.company}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
            {job.city}
          </span>
          <span className="text-[#0F766E]">💰 {job.salaryLabel}</span>
          <span>📄 {job.contractType}</span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            href={`/cv-studio?jobId=${encodeURIComponent(job.id)}&standard=${encodeURIComponent(
              job.countrySlug
            )}`}
            className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-6 py-3 text-base font-extrabold text-white shadow-sm hover:bg-[#0F766E]"
          >
            <FileText className="h-5 w-5" aria-hidden="true" />
            <span>Fabriquer mon CV ciblé pour cette offre</span>
          </Link>

          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-bold text-[#0F2A4A] hover:bg-slate-50"
          >
            <ExternalLink className="h-5 w-5" aria-hidden="true" />
            <span>Postuler sur le portail source</span>
          </a>
        </div>

        <div className="mt-8 grid gap-8 border-t border-slate-100 pt-8 md:grid-cols-3">
          <div className="space-y-4 md:col-span-2">
            <h2 className="font-display text-xl font-bold text-[#0F2A4A]">
              Description du poste
            </h2>
            <p className="text-base leading-relaxed text-slate-700">{job.description}</p>

            <h2 className="pt-2 font-display text-xl font-bold text-[#0F2A4A]">
              Profil et prérequis recherchés
            </h2>
            <ul className="space-y-2 text-sm text-slate-700">
              {job.requirements.map((req) => (
                <li key={req}>✓ {req}</li>
              ))}
            </ul>
          </div>

          <aside className="space-y-5 rounded-2xl bg-[#FAF9F6] p-5">
            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500">
                Mots-clés ATS détectés
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#0F2A4A] shadow-2xs"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase text-slate-500">Langues</h3>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {job.languages.join(" · ")}
              </p>
            </div>

            {country && (
              <div className="border-t border-slate-200 pt-4">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Procédure associée
                </p>
                <Link
                  href={`/pays/${country.slug}`}
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8] hover:underline"
                >
                  <Globe2 className="h-4 w-4" aria-hidden="true" />
                  <span>Voir les visas et démarches pour {country.name} →</span>
                </Link>
              </div>
            )}
          </aside>
        </div>
      </article>
    </div>
  );
}
