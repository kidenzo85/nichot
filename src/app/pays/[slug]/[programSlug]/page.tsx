import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calculator, ExternalLink, FileText } from "lucide-react";
import {
  getCountryBySlug,
  getProcedureProgress,
  getProgramBySlug,
  getUserById,
} from "@/db/repository";
import { getCurrentSession } from "@/lib/auth";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { ProgramCopilotClient } from "@/components/program-copilot-client";
import { JsonLd } from "@/components/json-ld";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; programSlug: string }>;
}): Promise<Metadata> {
  const { programSlug } = await params;
  const program = await getProgramBySlug(programSlug);
  if (!program) return { title: "Programme introuvable" };
  return {
    title: program.seoTitle,
    description: program.seoDescription,
  };
}

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string; programSlug: string }>;
}) {
  const { slug, programSlug } = await params;
  const [country, program, session] = await Promise.all([
    getCountryBySlug(slug),
    getProgramBySlug(programSlug),
    getCurrentSession().catch(() => null),
  ]);

  if (!country || !program) {
    notFound();
  }

  let initialUnlocked = !program.isPaidGuide;
  let initialCompletedSteps: number[] = [];

  if (session) {
    const user = await getUserById(session.userId);
    if (
      user &&
      (user.role === "admin" ||
        user.hasAllAccessPass ||
        user.unlockedProgramSlugs.includes(program.slug))
    ) {
      initialUnlocked = true;
    }
    const progress = await getProcedureProgress(session.userId, program.slug);
    if (progress) {
      initialCompletedSteps = progress.completedSteps;
    }
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        name: program.name,
        description: program.shortSummary,
        step: program.steps.map((s) => ({
          "@type": "HowToStep",
          position: s.stepNumber,
          name: s.title,
          text: s.description,
        })),
      },
      ...(program.faq.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: program.faq.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: f.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="space-y-10">
      <JsonLd data={jsonLd} />

      <PageBreadcrumb
        backHref={`/pays/${country.slug}`}
        backLabel={`← Retour vers ${country.name}`}
        items={[
          { label: "Accueil", href: "/" },
          { label: "Pays", href: "/pays" },
          { label: country.name, href: `/pays/${country.slug}` },
          { label: program.name },
        ]}
      />

      {/* En-tête Programme */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-2xl" aria-hidden="true">
                {country.flagEmoji}
              </span>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                {program.category}
              </span>
              <CountryStatusBadge status={program.status} />
            </div>
            <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
              {program.name}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/simulateur?program=${encodeURIComponent(program.slug)}`}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2 text-sm font-bold text-white hover:bg-[#0F766E]"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              <span>Simuler mon budget</span>
            </Link>
            <Link
              href={`/cv-studio?standard=${country.cvStandardCode}&program=${encodeURIComponent(
                program.slug
              )}`}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-bold text-white"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>CV format {country.name}</span>
            </Link>
            <a
              href={program.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-bold text-[#0F2A4A]"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Source officielle</span>
            </a>
          </div>
        </div>

        <p className="mt-4 max-w-4xl text-base leading-relaxed text-slate-700">
          {program.shortSummary}
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-[#FAF9F6] p-5">
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              Conditions d&apos;accès principales
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {program.eligibilityCriteria.map((item) => (
                <li key={item}>✓ {item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-[#FAF9F6] p-5">
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              Documents à préparer &amp; Frais officiels
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {program.requiredDocuments.map((doc) => (
                <li key={doc}>• {doc}</li>
              ))}
            </ul>
            <p className="mt-4 rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-[#0F766E]">
              Coût officiel : {program.estimatedCostLabel} · Délai : {program.processingTimeLabel}
            </p>
          </div>
        </div>
      </section>

      {/* Copilote Interactif */}
      <ProgramCopilotClient
        program={program}
        initialUnlocked={initialUnlocked}
        initialCompletedSteps={initialCompletedSteps}
        isLoggedIn={Boolean(session)}
      />

      {/* FAQ SEO / AIO */}
      {program.faq.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="mb-5 font-display text-2xl font-extrabold text-[#0F2A4A]">
            Questions fréquentes sur {program.name}
          </h2>
          <div className="space-y-4">
            {program.faq.map((item) => (
              <div key={item.question} className="rounded-2xl bg-[#FAF9F6] p-5">
                <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                  {item.question}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
