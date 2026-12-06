import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, FileText, Globe2, ShieldCheck } from "lucide-react";
import {
  getCountryBySlug,
  listBlogPosts,
  listJobs,
  listPrograms,
} from "@/db/repository";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { JobCard } from "@/components/job-card";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const country = await getCountryBySlug(slug);
  if (!country) return { title: "Pays introuvable" };
  return {
    title: country.seoTitle,
    description: country.seoDescription,
  };
}

export default async function CountryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const country = await getCountryBySlug(slug);
  if (!country) {
    notFound();
  }

  const [programs, jobs, posts] = await Promise.all([
    listPrograms(country.slug),
    listJobs({ countrySlug: country.slug }),
    listBlogPosts(),
  ]);

  const relatedPosts = posts.filter((p) => p.countrySlug === country.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: country.seoTitle,
    description: country.seoDescription,
    about: {
      "@type": "Country",
      name: country.name,
    },
  };

  return (
    <div className="space-y-10">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref="/pays"
        backLabel="← Retour aux pays"
        items={[
          { label: "Accueil", href: "/" },
          { label: "Pays", href: "/pays" },
          { label: country.name },
        ]}
      />

      {/* En-tête Pays */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="text-5xl" aria-hidden="true">
              {country.flagEmoji}
            </span>
            <div>
              <CountryStatusBadge status={country.openStatus} />
              <h1 className="mt-2 font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
                Travailler et immigrer : {country.name}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/cv-studio?standard=${country.cvStandardCode}`}
              className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-[#0D9488] px-5 py-3 text-sm font-bold text-white hover:bg-[#0F766E]"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Créer un CV format {country.name}</span>
            </Link>
            <a
              href={country.officialPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-bold text-[#0F2A4A] hover:bg-slate-100"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Portail officiel gouvernemental</span>
            </a>
          </div>
        </div>

        <p className="mt-5 max-w-4xl text-base leading-relaxed text-slate-700">
          {country.summary}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">Salaires constatés</p>
            <p className="mt-1 text-sm font-extrabold text-[#0F2A4A]">
              {country.averageSalaryMonthly}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">Délai moyen</p>
            <p className="mt-1 text-sm font-extrabold text-[#0F766E]">
              {country.processingSpeedLabel}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">Langues demandées</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {country.languageRequirements}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF9F6] p-4">
            <p className="text-xs font-bold uppercase text-slate-500">Format de CV exigé</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {country.cvStandardNotes}
            </p>
          </div>
        </div>
      </section>

      {/* Programmes d'immigration */}
      <section>
        <h2 className="mb-4 font-display text-2xl font-extrabold text-[#0F2A4A]">
          Programmes d&apos;immigration et visas de travail ({programs.length})
        </h2>

        {programs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700">
            <p>
              Ce pays est principalement axé sur le recrutement local ou les passerelles de
              mobilité. Consultez les offres d&apos;emploi ci-dessous et créez votre CV adapté.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {programs.map((program) => (
              <article
                key={program.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                      {program.category}
                    </span>
                    <CountryStatusBadge status={program.status} />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0F2A4A]">
                    {program.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-700">{program.shortSummary}</p>
                  <div className="mt-4 space-y-1 text-xs text-slate-600">
                    <p>
                      <strong>Frais officiels estimés :</strong> {program.estimatedCostLabel}
                    </p>
                    <p>
                      <strong>Délai moyen :</strong> {program.processingTimeLabel}
                    </p>
                    <p>
                      <strong>Étapes guidées :</strong> {program.steps.length} étapes avec modèles
                      de lettres
                    </p>
                  </div>
                </div>

                <Link
                  href={`/pays/${country.slug}/${program.slug}`}
                  className="mt-5 flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-bold text-white hover:bg-[#1E3A5F]"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Tester mon éligibilité &amp; suivre la procédure →</span>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Offres d'emploi dans ce pays */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-extrabold text-[#0F2A4A]">
            Offres d&apos;emploi en {country.name} ({jobs.length})
          </h2>
          <Link
            href={`/emplois?country=${country.slug}`}
            className="text-sm font-bold text-[#1D4ED8] hover:underline"
          >
            Filtrer toutes les offres →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      </section>

      {/* Guides du blog liés au pays */}
      {relatedPosts.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-2xl font-extrabold text-[#0F2A4A]">
            Guides détaillés sur {country.name}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {relatedPosts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#0F2A4A]"
              >
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E]">
                  <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {post.category}
                </span>
                <h3 className="mt-1 font-display text-lg font-bold text-[#0F2A4A]">
                  {post.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">{post.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
