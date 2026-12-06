import { listBlogPosts, listCountries, listJobs, listPrograms } from "@/db/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nichot.vercel.app";
  const [countries, programs, jobs, posts] = await Promise.all([
    listCountries(),
    listPrograms(),
    listJobs(),
    listBlogPosts(),
  ]);

  const lines: string[] = [
    "# Nichot — Plateforme Travail International, Immigration & CV ATS",
    "",
    "> Nichot centralise les offres d'emploi locales et internationales avec parrainage visa, les programmes officiels d'immigration par pays (Occident, Chine, Russie, Afrique), les checklists de procédure guidées pas à pas et un studio de création de CV multi-standards.",
    "",
    "## Pays et Programmes d'Immigration",
    ...countries.map(
      (c) =>
        `- [${c.name} (${c.openStatus})](${siteUrl}/pays/${c.slug}): ${c.summary} Salaire moyen : ${c.averageSalaryMonthly}.`
    ),
    "",
    "## Procédures Officielles Détaillées",
    ...programs.map(
      (p) =>
        `- [${p.name} (${p.countrySlug})](${siteUrl}/pays/${p.countrySlug}/${p.slug}): ${p.shortSummary} Coût estimé : ${p.estimatedCostLabel}.`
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
    `- [Studio CV Multi-Pays & Ciblé Offre](${siteUrl}/cv-studio): Génération de CV aux formats Canada, Lituanie (Europass), France, Allemagne, Chine, Russie, États-Unis et Cameroun.`,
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
