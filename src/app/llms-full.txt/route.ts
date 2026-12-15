import {
  listBlogPostSummaries,
  listCountries,
  listJobs,
  listMultinationalAlerts,
  listOpportunities,
  listPrograms,
} from "@/db/repository";
import { getAboutContent } from "@/lib/about-content";
import {
  localizeCountries,
  localizeJobs,
  localizeMultinationals,
  localizePrograms,
} from "@/lib/i18n/data-en";
import { localizeOpportunities } from "@/lib/opportunities-ui";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const siteUrl = await resolveRequestSiteUrl();
  const [countriesFr, programsFr, opportunitiesFr, jobsFr, multinationalsFr, frPosts, enPosts] =
    await Promise.all([
      listCountries(),
      listPrograms(),
      listOpportunities(),
      listJobs(),
      listMultinationalAlerts(),
      listBlogPostSummaries(false, "fr"),
      listBlogPostSummaries(false, "en"),
    ]);

  const countriesEn = localizeCountries(countriesFr, "en");
  const programsEn = localizePrograms(programsFr, "en");
  const opportunitiesEn = localizeOpportunities(opportunitiesFr, "en");
  const jobsEn = localizeJobs(jobsFr, "en");
  const multinationalsEn = localizeMultinationals(multinationalsFr, "en");

  const aboutFr = getAboutContent("fr");
  const aboutEn = getAboutContent("en");

  const allDates = [...frPosts, ...enPosts]
    .map((p) => new Date(p.updatedAt).getTime())
    .filter((t) => !Number.isNaN(t));
  const latestIsoDate =
    allDates.length > 0
      ? new Date(Math.max(...allDates)).toISOString().slice(0, 10)
      : "2026-12-14";

  const lines: string[] = [
    "# Nichot Full Bilingual Knowledge Compendium (FR / EN)",
    "",
    `Canonical domain: ${siteUrl}`,
    `Languages: French (${siteUrl}/) and English (${siteUrl}/en)`,
    `Machine-readable pricing: ${siteUrl}/pricing.md`,
    `Last updated: ${latestIsoDate}`,
    `Scope: International skilled employment, verified official immigration procedures, upfront settlement cost simulation, passport visa-free intelligence, multinational recruitment expansion alerts, and ${countriesFr.length}-country standard ATS resumes.`,
    "",
    "==================================================================",
    `SECTION 1: COUNTRIES (${countriesFr.length} CORRIDORS IN FRENCH & ENGLISH)`,
    "==================================================================",
    ...countriesFr.flatMap((cFr, i) => {
      const cEn = countriesEn[i];
      return [
        `### ${cFr.name} / ${cEn.name} (${cFr.countryCode})`,
        `- FR URL: ${siteUrl}${localizedHref("countryDetail", "fr", { slug: cFr.slug })}`,
        `- EN URL: ${siteUrl}${localizedHref("countryDetail", "en", { slug: cFr.slug })}`,
        `- Official Portal: ${cFr.officialPortalUrl}`,
        `- Pay Benchmark FR: ${cFr.averageSalaryMonthly} | EN: ${cEn.averageSalaryMonthly}`,
        `- Timeline FR: ${cFr.processingSpeedLabel} | EN: ${cEn.processingSpeedLabel}`,
        `- CV Standard (${cFr.cvStandardCode}): FR=${cFr.cvStandardNotes} | EN=${cEn.cvStandardNotes}`,
        `- Summary FR: ${cFr.summary}`,
        `- Summary EN: ${cEn.summary}`,
        "",
      ];
    }),
    "==================================================================",
    `SECTION 2: OFFICIAL IMMIGRATION PROGRAMS (${programsFr.length} PATHWAYS)`,
    "==================================================================",
    ...programsFr.flatMap((pFr, i) => {
      const pEn = programsEn[i];
      return [
        `### ${pFr.name} / ${pEn.name}`,
        `- FR URL: ${siteUrl}${localizedHref("programDetail", "fr", { slug: pFr.countrySlug, programSlug: pFr.slug })}`,
        `- EN URL: ${siteUrl}${localizedHref("programDetail", "en", { slug: pFr.countrySlug, programSlug: pFr.slug })}`,
        `- Official Source: ${pFr.officialUrl}`,
        `- Official Fees: FR=${pFr.estimatedCostLabel} | EN=${pEn.estimatedCostLabel}`,
        `- Processing Time: FR=${pFr.processingTimeLabel} | EN=${pEn.processingTimeLabel}`,
        `- Eligibility EN: ${pEn.eligibilityCriteria.join("; ")}`,
        `- Required Documents EN: ${pEn.requiredDocuments.join("; ")}`,
        ...pEn.faq.map((f) => `  Q: ${f.question} -> A: ${f.answer}`),
        "",
      ];
    }),
    "==================================================================",
    "SECTION 3: MULTINATIONAL EXPANSIONS & FEATURED JOBS",
    "==================================================================",
    ...multinationalsEn.map(
      (m) =>
        `- ${m.companyName} (${m.city}, ${m.targetCountrySlug}): ~${m.estimatedJobsCount} planned hires (${m.sector}). Timeline: ${m.hiringTimeline}. Roles: ${m.targetProfiles.join(", ")}.`
    ),
    "",
    "Top Featured Job Openings (FR / EN URLs):",
    ...jobsFr.slice(0, 18).map((jFr, idx) => {
      const jEn = jobsEn[idx];
      return `- [${jEn.title} at ${jEn.company}, ${jEn.city}] (${jEn.salaryLabel}, Visa sponsorship: ${jEn.visaSponsorship ? "Yes" : "Local"}) -> FR: ${siteUrl}${localizedHref("jobDetail", "fr", { slug: jFr.slug })} | EN: ${siteUrl}${localizedHref("jobDetail", "en", { slug: jFr.slug })}`;
    }),
    "",
    "==================================================================",
    "SECTION 4: FRENCH EDITORIAL GUIDES & FAQS (/blog/*)",
    "==================================================================",
    ...frPosts.flatMap((post) => [
      `### [FR] ${post.title}`,
      `- URL: ${siteUrl}${localizedHref("blogDetail", "fr", { slug: post.slug })}`,
      `- Translation Group: ${post.translationGroup}`,
      `- Primary Keyword: ${post.primaryKeyword}`,
      `- Secondary Keywords: ${post.secondaryKeywords.join(", ")}`,
      `- Verified Key Points: ${post.aioSummary.join(" | ")}`,
      ...post.faq.map((f) => `  Q: ${f.question} -> A: ${f.answer}`),
      "",
    ]),
    "==================================================================",
    "SECTION 5: ENGLISH EDITORIAL GUIDES & FAQS (/en/blog/*)",
    "==================================================================",
    ...enPosts.flatMap((post) => [
      `### [EN] ${post.title}`,
      `- URL: ${siteUrl}${localizedHref("blogDetail", "en", { slug: post.slug })}`,
      `- Translation Group: ${post.translationGroup}`,
      `- Primary Keyword: ${post.primaryKeyword}`,
      `- Secondary Keywords: ${post.secondaryKeywords.join(", ")}`,
      `- Verified Key Points: ${post.aioSummary.join(" | ")}`,
      ...post.faq.map((f) => `  Q: ${f.question} -> A: ${f.answer}`),
      "",
    ]),
    "==================================================================",
    "SECTION 6: PLATFORM FAQ (FR & EN)",
    "==================================================================",
    ...aboutFr.faq.map((f) => `- [FR] ${f.question} -> ${f.answer}`),
    ...aboutEn.faq.map((f) => `- [EN] ${f.question} -> ${f.answer}`),
    "",
    "==================================================================",
    `SECTION 7: STUDY, SCHOLARSHIPS, VISITOR & BUSINESS OPPORTUNITIES (${opportunitiesFr.length} WEEKLY-SYNCED PATHWAYS)`,
    "==================================================================",
    ...opportunitiesFr.flatMap((oFr, i) => {
      const oEn = opportunitiesEn[i];
      return [
        `### ${oFr.title} / ${oEn.title}`,
        `- Category: ${oFr.category} | Country: ${oFr.countrySlug} | Status: ${oFr.status}`,
        `- FR URL: ${siteUrl}${localizedHref("opportunityDetail", "fr", { slug: oFr.slug })}`,
        `- EN URL: ${siteUrl}${localizedHref("opportunityDetail", "en", { slug: oFr.slug })}`,
        `- Official Portal: ${oFr.officialUrl}`,
        `- Funding / Cost: FR=${oFr.fundingOrBudgetLabel} | EN=${oEn.fundingOrBudgetLabel}`,
        `- Intake Window: FR=${oFr.intakeWindowLabel} | EN=${oEn.intakeWindowLabel}`,
        "",
      ];
    }),
  ];

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
