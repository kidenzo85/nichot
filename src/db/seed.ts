import { ensureNeonBootstrap } from "./neon-bootstrap";
import { isNeonConfigured } from "./index";
import { readLocalSnapshot, writeLocalSnapshot, createInitialSnapshot } from "./local-store";

async function main(): Promise<void> {
  if (isNeonConfigured()) {
    console.log("Initialisation et seed Neon PostgreSQL...");
    await ensureNeonBootstrap();
    console.log("Neon PostgreSQL initialisé avec succès.");
    return;
  }

  console.log("DATABASE_URL absent : génération du fichier local .nichot-local-db.json...");
  const snap = createInitialSnapshot();
  writeLocalSnapshot(snap);
  const check = readLocalSnapshot();
  console.log(
    `Store local prêt : ${check.countries.length} pays, ${check.programs.length} programmes, ${check.jobs.length} offres, ${check.blogPosts.length} articles.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
