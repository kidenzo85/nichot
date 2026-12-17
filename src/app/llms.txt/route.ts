import {
  getPlatformPricingConfig,
  getPlatformStats,
  listBlogPostSummaries,
  listCountries,
  listMultinationalAlerts,
  listOpportunities,
  listPrograms,
} from "@/db/repository";
import { DEFAULT_PLATFORM_PRICING, getStartingPriceEur } from "@/lib/pricing-defaults";
import { localizeCountries, localizePrograms } from "@/lib/i18n/data-en";
import { localizeOpportunities } from "@/lib/opportunities-ui";
import { localizedHref } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const siteUrl = await resolveRequestSiteUrl();
  const [countries, programs, opportunities, stats, multinationals, frPosts, enPosts, pricing] =
    await Promise.all([
      listCountries(),
      listPrograms(),
      listOpportunities(),
      getPlatformStats(),
      listMultinationalAlerts(),
      listBlogPostSummaries(false, "fr"),
      listBlogPostSummaries(false, "en"),
      getPlatformPricingConfig().catch(() => DEFAULT_PLATFORM_PRICING),
    ]);
  const startingPrice = getStartingPriceEur(pricing);

  const enCountries = localizeCountries(countries, "en");
  const enPrograms = localizePrograms(programs, "en");
  const enOpportunities = localizeOpportunities(opportunities, "en");

  const lines: string[] = [
    "# Nichot | Bilingual Work Visa, Global Jobs & ATS Resume Platform (FR / EN)",
    "",
    `> Nichot is a bilingual (French \`/\` and English \`/en\`) career and immigration guidance platform featuring verified sponsored and local job openings across ${countries.length} countries, official step-by-step work visa checklists, a real relocation cost calculator (EUR / XAF / CAD / USD), passport visa-free lookups, multinational expansion alerts, and country-compliant ATS resumes.`,
    "",
    `> Full technical & FAQ compendium: [llms-full.txt](${siteUrl}/llms-full.txt)`,
    "",
    "## Platform Overview & Official Hubs",
    `- [Nichot (Français)](${siteUrl}/): Plateforme emploi international avec visa sponsorisé, procédures officielles pas à pas et générateur de CV ATS.`,
    `- [Nichot (English)](${siteUrl}/en): International job offers with visa sponsorship, step-by-step government visa guides, cost calculator, and ATS resume builder.`,
    `- [À propos (FR)](${siteUrl}/a-propos): Équipe de développeurs, consultants immigration et spécialistes RH.`,
    `- [About Nichot (EN)](${siteUrl}/en/about): Engineering collective paired with licensed immigration consultants and global HR experts.`,
    "",
    "## Core Interactive Tools (FR & EN)",
    `- [Simulateur de coûts (FR)](${siteUrl}/simulateur) | [Cost Calculator (EN)](${siteUrl}/en/cost-calculator): Frais gouvernementaux officiels, tests de langue, billet d'avion et preuve de fonds en EUR / FCFA / CAD / USD.`,
    `- [Pays sans visa (FR)](${siteUrl}/sans-visa) | [Visa-Free Destinations (EN)](${siteUrl}/en/visa-free): Destinations accessibles sans visa ou visa à l'arrivée par passeport.`,
    `- [Studio CV ATS (FR)](${siteUrl}/cv-studio) | [Resume Studio (EN)](${siteUrl}/en/cv-studio): Formatage de CV conforme aux standards de ${countries.length} pays (Canada sans photo, Europass Lituanie, UK, Allemagne, France, Espagne, Pays-Bas, Irlande, Suisse, Belgique, Luxembourg, Australie, Dubaï, Chine et Russie).`,
    `- [Offres d'emploi (FR)](${siteUrl}/emplois) | [Job Openings (EN)](${siteUrl}/en/jobs): ${stats.jobsCount}+ offres actives vérifiées avec option parrainage visa et postes locaux.`,
    `- [Multinationales (FR)](${siteUrl}/implantations) | [Multinational Watch (EN)](${siteUrl}/en/multinationals): ${multinationals.length} grands projets industriels, portuaires, cloud et énergie en recrutement actif.`,
    `- [Tarifs & Packs (FR)](${siteUrl}/tarifs) | [Pricing & Packs (EN)](${siteUrl}/en/pricing) | [Machine-Readable Pricing](${siteUrl}/pricing.md): Packs autonomes dès €${startingPrice.eur} (${startingPrice.xaf.toLocaleString("fr-FR")} FCFA) sans frais d'agence.`,
    "",
    "## Key Facts",
    `- Coverage: ${countries.length} countries, ${programs.length} official work-visa checklists, ${countries.length} ATS resume country standards, ${stats.jobsCount}+ verified jobs.`,
    "- Languages: Bilingual French (root `/`) and English (`/en/*`) with full bidirectional hreflang.",
    `- Pricing: Job browsing, country guides, cost calculator, visa-free lookup, and blog guides are 100% free; optional passes start at €${startingPrice.eur}.`,
    "- Official verification policy: Nichot does not sell visas or job contracts; every checklist cites official ministry portals.",
    "",
    `## Countries Covered (${countries.length} Corridors · FR & EN)`,
    ...countries.map((c, idx) => {
      const cEn = enCountries[idx];
      return `- [${c.name} (FR)](${siteUrl}${localizedHref("countryDetail", "fr", { slug: c.slug })}) | [${cEn.name} (EN)](${siteUrl}${localizedHref("countryDetail", "en", { slug: c.slug })}): ${cEn.summary}`;
    }),
    "",
    `## Official Visa Programs (${programs.length} Pathways · FR & EN)`,
    ...programs.map((p, idx) => {
      const pEn = enPrograms[idx];
      return `- [${p.name} (FR)](${siteUrl}${localizedHref("programDetail", "fr", { slug: p.countrySlug, programSlug: p.slug })}) | [${pEn.name} (EN)](${siteUrl}${localizedHref("programDetail", "en", { slug: p.countrySlug, programSlug: p.slug })}): ${pEn.shortSummary} (${pEn.estimatedCostLabel})`;
    }),
    "",
    `## Study, Scholarships, Visitor & Business Opportunities (${opportunities.length} Weekly-Synced Pathways · FR & EN)`,
    `- [Opportunités (FR)](${siteUrl}${localizedHref("opportunities", "fr")}) | [Opportunities (EN)](${siteUrl}${localizedHref("opportunities", "en")}): University study permits, 100% funded scholarships, UAE/Canada/China visitor visas, and China M-Visa / UAE business visas.`,
    ...opportunities.map((o, idx) => {
      const oEn = enOpportunities[idx];
      return `- [${o.title} (FR)](${siteUrl}${localizedHref("opportunityDetail", "fr", { slug: o.slug })}) | [${oEn.title} (EN)](${siteUrl}${localizedHref("opportunityDetail", "en", { slug: o.slug })}): ${oEn.shortSummary} (${oEn.fundingOrBudgetLabel})`;
    }),
    "",
    "## Guides Pratiques Vérifiés (Français /blog/*)",
    ...frPosts.map(
      (post) =>
        `- [${post.title}](${siteUrl}${localizedHref("blogDetail", "fr", { slug: post.slug })}): ${post.excerpt}`
    ),
    "",
    "## Verified Work Visa & Career Guides (English /en/blog/*)",
    ...enPosts.map(
      (post) =>
        `- [${post.title}](${siteUrl}${localizedHref("blogDetail", "en", { slug: post.slug })}): ${post.excerpt}`
    ),
  ];

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
