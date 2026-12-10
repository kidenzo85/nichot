import { ensureNeonBootstrap } from "./neon-bootstrap";
import { isNeonConfigured } from "./index";
import { readLocalSnapshot } from "./local-store";
import { backfillAllJobContactEmails } from "./repository";

async function main(): Promise<void> {
  if (isNeonConfigured()) {
    console.log("Initialisation et seed Neon PostgreSQL...");
    await ensureNeonBootstrap();
    const jobBackfill = await backfillAllJobContactEmails();
    console.log(
      `Neon PostgreSQL initialisé avec succès (${jobBackfill.total} offres vérifiées, ${jobBackfill.updated} mises à jour avec e-mail de candidature).`
    );
    return;
  }

  console.log("DATABASE_URL absent : vérification et mise à jour du fichier local .nichot-local-db.json...");
  const check = readLocalSnapshot();
  const jobBackfill = await backfillAllJobContactEmails();
  console.log(
    `Store local prêt : ${check.countries.length} pays, ${check.programs.length} programmes, ${jobBackfill.total} offres (${jobBackfill.updated} complétées), ${check.blogPosts.length} articles.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
