import { getPlatformPricingConfig } from "@/db/repository";
import { convertFromEur } from "@/lib/currency";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import {
  PREMIUM_ACTION_META,
  getFreePremiumActions,
  isProductRedundantForFreeActions,
} from "@/lib/premium-actions";
import { DEFAULT_PLATFORM_PRICING } from "@/lib/pricing-defaults";
import type { TariffProductKey } from "@/types/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const [siteUrl, pricing] = await Promise.all([
    resolveRequestSiteUrl(),
    getPlatformPricingConfig().catch(() => DEFAULT_PLATFORM_PRICING),
  ]);

  const rates = pricing.exchangeRates;
  const cvSingle = pricing.products.cv_single;
  const cv = pricing.products.cv_pro;
  const jobSingle = pricing.products.job_apply_single;
  const simSingle = pricing.products.simulator_single;
  const monthly = pricing.products.monthly_pass;
  const horizon = pricing.products.horizon_pass;
  const expert = pricing.products.expert_review;
  const prog = pricing.products.program_pack;
  const opp = pricing.products.opportunity_pack;

  const formatLine = (eur: number, xaf: number) => {
    const usd = convertFromEur(eur, "USD", rates);
    const cad = convertFromEur(eur, "CAD", rates);
    return `€${eur} (${xaf.toLocaleString("en-US")} FCFA | ~$${usd} USD | ~CAD $${cad})`;
  };

  const formatProductLine = (
    key: TariffProductKey,
    eur: number,
    xaf: number,
    suffix = "",
    prefix = ""
  ) => {
    if (isProductRedundantForFreeActions(pricing, key) !== null) {
      return "Currently free (€0 / 0 FCFA - Gratuit actuellement, aucun paiement requis)";
    }
    return `${prefix}${formatLine(eur, xaf)}${suffix}`;
  };

  const freeActions = getFreePremiumActions(pricing);
  const freeActionsSection =
    freeActions.length > 0
      ? `\n## Currently Free Actions (Actions Actuellement Gratuites)\n${freeActions
          .map((key) => {
            const meta = PREMIUM_ACTION_META[key];
            return `- ${meta.labelEn} (${meta.labelFr}): Currently free (€0 / 0 FCFA)`;
          })
          .join("\n")}\n`
      : "";

  const horizonDurationLabel =
    horizon.durationMonths && horizon.durationMonths > 0
      ? `${horizon.durationMonths} months`
      : "multi-program access";

  const markdown = `# Nichot Pricing & Plans (FR / EN)

> Transparent, self-service pricing in EUR and XAF (FCFA) with zero immigration agency retainers. Updated: ${pricing.updatedAt.slice(0, 10)}.

- French Pricing Page: ${siteUrl}/tarifs
- English Pricing Page: ${siteUrl}/en/pricing

## Free Tier (Always €0 / 0 FCFA)
- Price: €0 (0 FCFA)
- Access:
  - Unlimited browsing of local and sponsored international job openings (${siteUrl}/emplois | ${siteUrl}/en/jobs)
  - Full 16 country immigration & salary guides (${siteUrl}/pays | ${siteUrl}/en/countries)
  - 60-second program eligibility checker across 13 official pathways (${siteUrl}/procedures | ${siteUrl}/en/procedures)
  - 2026 Immigration Cost Calculator in EUR / XAF / CAD / USD (${siteUrl}/simulateur | ${siteUrl}/en/cost-calculator)
  - Passport Visa-Free & e-Visa Explorer (${siteUrl}/sans-visa | ${siteUrl}/en/visa-free)
  - Multinational Expansion Hiring Watch (${siteUrl}/implantations | ${siteUrl}/en/multinationals)
  - Initial ATS resume matching & preview across 16 country standards (${siteUrl}/cv-studio | ${siteUrl}/en/cv-studio)
  - All bilingual FR/EN editorial guides (${siteUrl}/blog | ${siteUrl}/en/blog)
${freeActionsSection}
## Pay-Per-Action Single Options (No Subscription Required)
- ${cvSingle.labelEn} (${cvSingle.labelFr}): ${formatProductLine("cv_single", cvSingle.eur, cvSingle.xaf, " one-time")} (${cvSingle.summaryEn})
- ${jobSingle.labelEn} (${jobSingle.labelFr}): ${formatProductLine("job_apply_single", jobSingle.eur, jobSingle.xaf, " one-time")} (${jobSingle.summaryEn})
- ${simSingle.labelEn} (${simSingle.labelFr}): ${formatProductLine("simulator_single", simSingle.eur, simSingle.xaf, " one-time")} (${simSingle.summaryEn})

## ${cv.labelEn} (${cv.labelFr})
- Price: ${formatProductLine("cv_pro", cv.eur, cv.xaf, " one-time")}
- Billing: One-time pack, no recurring subscription
- Included:
  - ${cv.creditsGranted} multi-country ATS resume generations (Canada US-Letter without photo, US, UK, EU Europass, Germany Lebenslauf, France, Australia, UAE, China, Russia, Africa)
  - Real-time ATS keyword gap matching against active job postings
  - Customized cover letters and recruiter outreach messages
  - Clean, watermark-free PDF export

## ${monthly.labelEn} (${monthly.labelFr})
- Price: ${formatLine(monthly.eur, monthly.xaf)} for ${monthly.durationMonths ?? 1} month
- Billing: 1-month all-access subscription option covering resumes, direct job applications, guided visa checklists, and cost simulator breakdowns (${monthly.creditsGranted} resume credits included)

## ${horizon.labelEn} (${horizon.labelFr})
- Price: ${formatLine(horizon.eur, horizon.xaf)} for ${horizonDurationLabel}
- Billing: ${horizonDurationLabel} access pass, no automatic renewal trap
- Included:
  - Unlimited access to all official step-by-step visa checklists (Canada Express Entry, Francophone Mobility, Arrima, Lithuania MIGRIS, France Talent Passport, Germany Chancenkarte, UK Skilled Worker, Australia 482, Portugal Job Seeker, China Z-Visa, Russia HQS, New Zealand AEWV, UAE Green Visa)
  - Interactive progress tracker synced to My Account (${siteUrl}/mon-espace | ${siteUrl}/en/account)
  - Official reference letter & employer compliance templates
  - ${horizon.creditsGranted} Resume Pro credits included

## ${expert.labelEn} (${expert.labelFr})
- Price: ${formatLine(expert.eur, expert.xaf)} one-time
- Billing: One-time human review
- Included:
  - Human review of resume and immigration application consistency within 48 business hours
  - Verification of employment reference letters and NOC / ANZSCO / SOC occupation codes
  - ${expert.creditsGranted} Resume Pro credits included
  - Personalized action plan via WhatsApp / Email

## Individual Pathway & Opportunity Packs
- ${prog.labelEn} (${prog.labelFr}): ${formatProductLine("program_pack", prog.eur, prog.xaf, "", "from ")} (${prog.creditsGranted} resume credits included)
- ${opp.labelEn} (${opp.labelFr}): ${formatProductLine("opportunity_pack", opp.eur, opp.xaf, "", "from ")} (${opp.creditsGranted} resume credits included)

## Accepted Payment Methods
- Mobile Money (CEMAC / WAEMU XAF)
- Debit / Credit Card (EUR / USD / CAD)
`;

  return new Response(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
