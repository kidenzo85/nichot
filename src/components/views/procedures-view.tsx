import Link from "next/link";
import { ArrowRight, GraduationCap, ShieldCheck } from "lucide-react";
import { listCountries, listOpportunities, listPrograms } from "@/db/repository";
import type { Locale } from "@/lib/i18n/config";
import { localizeCountries, localizePrograms } from "@/lib/i18n/data-en";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { PageBreadcrumb } from "@/components/page-breadcrumb";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { JsonLd } from "@/components/json-ld";

export async function ProceduresView({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const [rawCountries, rawPrograms, rawOpportunities] = await Promise.all([
    listCountries(),
    listPrograms(),
    listOpportunities(),
  ]);

  const countries = localizeCountries(rawCountries, locale);
  const programs = localizePrograms(rawPrograms, locale);
  const countryBySlug = new Map(countries.map((c) => [c.slug, c]));

  const siteUrl = await resolveRequestSiteUrl();
  const pageUrl = `${siteUrl}${localizedHref("procedures", locale)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: isEn
          ? "Official Work Visa Checklists & Procedures"
          : "Procédures Officielles Visa & Immigration",
        url: pageUrl,
        inLanguage: locale,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: programs.map((p, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: p.name,
            url: `${siteUrl}${localizedHref("programDetail", locale, {
              slug: p.countrySlug,
              programSlug: p.slug,
            })}`,
          })),
        },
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
            name: isEn ? "Work Visas" : "Procédures",
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="space-y-8">
      <JsonLd data={jsonLd} />
      <PageBreadcrumb
        backHref={localizedHref("home", locale)}
        backLabel={isEn ? "<- Back to home" : "<- Retour à l'accueil"}
        items={[
          { label: isEn ? "Home" : "Accueil", href: localizedHref("home", locale) },
          { label: isEn ? "Work Visas" : "Procédures" },
        ]}
      />

      <header>
        <h1 className="font-display text-3xl font-extrabold text-[#0F2A4A] sm:text-4xl">
          {isEn
            ? "All official travel & work-visa procedures"
            : "Toutes les procédures de voyage et d'immigration"}
        </h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600">
          {isEn
            ? "Pick a government pathway to check your eligibility in 60 seconds, inspect official fees, and follow every step without middlemen."
            : "Choisis un programme pour tester ton éligibilité en 60 secondes, voir les frais officiels et suivre les étapes pas à pas sans intermédiaire."}
        </p>
      </header>

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-teal-200 bg-teal-50/70 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0D9488] text-white">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-base font-extrabold text-[#0F2A4A]">
              {isEn
                ? `Looking for Study Permits, Scholarships, Visitor or Business Visas? (${rawOpportunities.length} pathways)`
                : `Tu cherches Études, Bourses, Visa Visiteur ou Visa d'Affaires ? (${rawOpportunities.length} parcours)`}
            </p>
            <p className="text-sm text-slate-700">
              {isEn
                ? "Includes Dubai 60-day Visitor Visa, China M Business Visa, CSC & Eiffel Scholarships, and Canada/France/Germany study tracks, updated weekly."
                : "Retrouve le Visa Visiteur Dubaï, le Visa d'Affaires Chine, les bourses CSC/Eiffel/DAAD et les études au Canada, France ou Allemagne, mis à jour chaque semaine."}
            </p>
          </div>
        </div>
        <Link
          href={localizedHref("opportunities", locale)}
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1E3A5F]"
        >
          <span>
            {isEn ? "Explore all opportunities" : "Voir ces opportunités"}
          </span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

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
                    <strong>
                      {isEn ? "Official fees:" : "Frais officiels :"}
                    </strong>{" "}
                    {program.estimatedCostLabel}
                  </p>
                  <p>
                    <strong>
                      {isEn ? "Average timeline:" : "Délai moyen :"}
                    </strong>{" "}
                    {program.processingTimeLabel}
                  </p>
                </div>
              </div>

              <Link
                href={localizedHref("programDetail", locale, {
                  slug: program.countrySlug,
                  programSlug: program.slug,
                })}
                className="mt-5 flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-bold text-white hover:bg-[#1E3A5F]"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isEn ? "Follow Official Steps ->" : "Je suis ma procédure ->"}
                </span>
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
