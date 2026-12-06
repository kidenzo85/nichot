import {
  listBlogPosts,
  listCountries,
  listJobs,
  listMultinationalAlerts,
  listPrograms,
} from "@/db/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nichot.vercel.app";
  const [countries, programs, jobs, multinationals, posts] = await Promise.all([
    listCountries(),
    listPrograms(),
    listJobs(),
    listMultinationalAlerts(),
    listBlogPosts(),
  ]);

  const lines: string[] = [
    "# Nichot — Plateforme Travail International, Immigration & CV ATS",
    "",
    "> Nichot centralise les offres d'emploi locales et internationales avec parrainage visa, les programmes officiels d'immigration par pays (Occident, Océanie, Golfe, Asie, Russie, Afrique), un simulateur de coûts complet, la liste des pays sans visa par passeport, une veille sur les multinationales qui s'installent et un studio CV multi-standards.",
    "",
    "## À propos",
    `- [À propos de Nichot](${siteUrl}/a-propos): Groupe de développeurs entouré de consultants en immigration et RH pour réussir vos démarches seul sans payer d'agence coûteuse.`,
    "",
    "## Pays et Programmes d'Immigration",
    ...countries.map(
      (c) =>
        `- [${c.name} (${c.openStatus})](${siteUrl}/pays/${c.slug}): ${c.summary} Salaire moyen : ${c.averageSalaryMonthly}.`
    ),
    "",
    "## Procédures Officielles Détaillées (Je suis ma procédure)",
    ...programs.map(
      (p) =>
        `- [${p.name} (${p.countrySlug})](${siteUrl}/pays/${p.countrySlug}/${p.slug}): ${p.shortSummary} Coût estimé : ${p.estimatedCostLabel}.`
    ),
    "",
    "## Multinationales qui s'installent & Grands Recrutements",
    ...multinationals.map(
      (m) =>
        `- [${m.companyName} — ${m.city} (${m.targetCountrySlug})](${siteUrl}/implantations): ~${m.estimatedJobsCount} postes prévus. Profils : ${m.targetProfiles.join(", ")}.`
    ),
    "",
    "## Offres d'Emploi Actives (Extrait)",
    ...jobs.slice(0, 12).map(
      (j) =>
        `- [${j.title} — ${j.company} (${j.city})](${siteUrl}/emplois/${j.slug}): ${j.jobScope === "international" ? "Recrutement international" : "Emploi local"} · ${j.salaryLabel}.`
    ),
    "",
    "## Guides & Articles de Référence (SEO / AIO / GEO)",
    ...posts.map(
      (post) =>
        `- [${post.title}](${siteUrl}/blog/${post.slug}): ${post.excerpt}`
    ),
    "",
    "## Outils Interactifs",
    `- [Simulateur de coûts d'immigration](${siteUrl}/simulateur): Calcul du budget réel en FCFA, EUR, CAD, USD (frais officiels, tests, billet d'avion, preuve de fonds).`,
    `- [Pays sans visa & visa à l'arrivée](${siteUrl}/sans-visa): Destinations accessibles par passeport (Cameroun, Gabon, Côte d'Ivoire, Sénégal, RD Congo, Bénin, France).`,
    `- [Studio CV Multi-Pays & Ciblé Offre](${siteUrl}/cv-studio): Génération de CV aux formats Canada, Australie, Royaume-Uni, Portugal, Dubaï, Lituanie, France, Allemagne, Chine, Russie, États-Unis et Cameroun.`,
    `- [Tarifs & Packs Procédures](${siteUrl}/tarifs): Déblocage des checklists de procédures et crédits CV ATS.`,
  ];

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
