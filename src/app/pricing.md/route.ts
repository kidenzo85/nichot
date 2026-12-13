import { resolveRequestSiteUrl } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const siteUrl = await resolveRequestSiteUrl();

  const markdown = `# Nichot Pricing & Plans (FR / EN)

> Transparent, self-service pricing in EUR and XAF (FCFA) with zero immigration agency retainers. Updated: 2026-12-13.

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

## Resume Pro Pass (Pass CV Pro)
- Price: €8 one-time (~5,200 FCFA | ~$9 USD | ~CAD $12)
- Billing: One-time pack, no recurring subscription
- Included:
  - 10 multi-country ATS resume generations (Canada US-Letter without photo, US, UK, EU Europass, Germany Lebenslauf, France, Australia, UAE, China, Russia, Africa)
  - Real-time ATS keyword gap matching against active job postings
  - Customized cover letters and recruiter outreach messages
  - Clean, watermark-free PDF export

## Horizon All-Access Pass (Pass Horizon Tout-Accès)
- Price: €39 for 3 months (~25,600 FCFA | ~$43 USD | ~CAD $58)
- Billing: 3-month access pass, no automatic renewal trap
- Included:
  - Unlimited access to all 13 official step-by-step visa checklists (Canada Express Entry, Francophone Mobility, Arrima, Lithuania MIGRIS, France Talent Passport, Germany Chancenkarte, UK Skilled Worker, Australia 482, Portugal Job Seeker, China Z-Visa, Russia HQS, New Zealand AEWV, UAE Green Visa)
  - Interactive progress tracker synced to My Account (${siteUrl}/mon-espace | ${siteUrl}/en/account)
  - Official reference letter & employer compliance templates
  - 20 Resume Pro credits included

## Advisor Express File Review (Vérification Express Conseiller)
- Price: €79 one-time (~51,800 FCFA | ~$86 USD | ~CAD $117)
- Billing: One-time human review
- Included:
  - Human review of resume and immigration application consistency within 48 business hours
  - Verification of employment reference letters and NOC / ANZSCO / SOC occupation codes
  - 5 Resume Pro credits included
  - Personalized action plan via WhatsApp / Email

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
