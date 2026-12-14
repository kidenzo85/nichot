import Link from "next/link";
import { notFound } from "next/navigation";
import { Calculator, ExternalLink, FileText } from "lucide-react";
import {
  getCountryBySlug,
  getProcedureProgress,
  getProgramBySlug,
  getUserById,
} from "@/db/repository";
import { getCurrentSession, isAdminRole } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import { localizeCountry, localizeProgram } from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { ProgramCopilotClient } from "@/components/program-copilot-client";
import { JsonLd } from "@/components/json-ld";

export async function ProgramDetailView({
  locale,
  slug,
  programSlug,
}: {
  locale: Locale;
  slug: string;
  programSlug: string;
}) {
  const isEn = locale === "en";
  const [rawCountry, rawProgram, session] = await Promise.all([
    getCountryBySlug(slug),
    getProgramBySlug(programSlug),
    getCurrentSession().catch(() => null),
  ]);

  if (!rawCountry || !rawProgram) {
    notFound();
  }

  const country = localizeCountry(rawCountry, locale);
  const program = localizeProgram(rawProgram, locale);

  let initialUnlocked = !program.isPaidGuide;
  let initialCompletedSteps: number[] = [];

  if (session) {
    const user = await getUserById(session.userId);
    if (
      user &&
      (isAdminRole(user.role) ||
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

  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("programDetail", locale, {
    slug: country.slug,
    programSlug: program.slug,
  })}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        name: program.name,
        description: program.shortSummary,
        inLanguage: locale,
        step: program.steps.map((s) => ({
          "@type": "HowToStep",
          position: s.stepNumber,
          name: s.title,
          text: s.description,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: isEn ? "Home" : "Accueil",
            item: isEn ? `${siteUrl}/en` : siteUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: isEn ? "Countries" : "Pays",
            item: `${siteUrl}${localizedHref("countries", locale)}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: country.name,
            item: `${siteUrl}${localizedHref("countryDetail", locale, {
              slug: country.slug,
            })}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: program.name,
            item: pageUrl,
          },
        ],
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
        backHref={localizedHref("countryDetail", locale, { slug: country.slug })}
        backLabel={
          isEn ? `<- Back to ${country.name}` : `<- Retour vers ${country.name}`
        }
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "Countries" : "Pays", href: localizedHref("countries", locale) },
          {
            label: country.name,
            href: localizedHref("countryDetail", locale, { slug: country.slug }),
          },
          { label: program.name },
        ]}
      />

      {/* Program Header */}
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
              href={`${localizedHref("simulator", locale)}?program=${encodeURIComponent(
                program.slug
              )}`}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2 text-sm font-bold text-white hover:bg-[#0F766E]"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? "Estimate my budget" : "Simuler mon budget"}</span>
            </Link>
            <Link
              href={`${localizedHref("cvStudio", locale)}?standard=${
                country.cvStandardCode
              }&program=${encodeURIComponent(program.slug)}`}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-bold text-white"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>
                {isEn ? `${country.name} Resume` : `CV format ${country.name}`}
              </span>
            </Link>
            <a
              href={program.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-bold text-[#0F2A4A]"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? "Official source" : "Source officielle"}</span>
            </a>
          </div>
        </div>

        <p className="mt-4 max-w-4xl text-base leading-relaxed text-slate-700">
          {program.shortSummary}
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-[#FAF9F6] p-5">
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              {isEn ? "Key eligibility rules" : "Conditions d'accès principales"}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {program.eligibilityCriteria.map((item) => (
                <li key={item}>✓ {item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-[#FAF9F6] p-5">
            <h2 className="font-display text-lg font-bold text-[#0F2A4A]">
              {isEn
                ? "Required documents & official fees"
                : "Documents à préparer & Frais officiels"}
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
              {program.requiredDocuments.map((doc) => (
                <li key={doc}>• {doc}</li>
              ))}
            </ul>
            <p className="mt-4 rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-[#0F766E]">
              {isEn ? "Official fee:" : "Coût officiel :"} {program.estimatedCostLabel} ·{" "}
              {isEn ? "Timeline:" : "Délai :"} {program.processingTimeLabel}
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Copilot */}
      <ProgramCopilotClient
        program={program}
        initialUnlocked={initialUnlocked}
        initialCompletedSteps={initialCompletedSteps}
        isLoggedIn={Boolean(session)}
      />

      {/* Structured FAQ */}
      {program.faq.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="mb-5 font-display text-2xl font-extrabold text-[#0F2A4A]">
            {isEn
              ? `Frequently asked questions about ${program.name}`
              : `Questions fréquentes sur ${program.name}`}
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
