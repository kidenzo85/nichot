import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export function isNeonConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.startsWith("postgres"));
}

export function getNeonDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL manquant pour la connexion Neon PostgreSQL.");
  }
  const sql = neon(url);
  return drizzle(sql, { schema });
}

export async function checkNeonHealth(): Promise<{
  connected: boolean;
  mode: "neon-postgresql" | "local-json-fallback";
  latencyMs: number | null;
  message: string;
}> {
  if (!isNeonConfigured()) {
    return {
      connected: false,
      mode: "local-json-fallback",
      latencyMs: null,
      message:
        "Mode aperçu local actif (.nichot-local-db.json). Ajoutez DATABASE_URL Neon PostgreSQL dans .env ou Vercel pour activer le backend cloud.",
    };
  }

  const startedAt = Date.now();
  try {
    const sql = neon(process.env.DATABASE_URL!.trim());
    await sql`SELECT 1`;
    return {
      connected: true,
      mode: "neon-postgresql",
      latencyMs: Date.now() - startedAt,
      message: "Connexion Neon PostgreSQL active et opérationnelle.",
    };
  } catch (error) {
    return {
      connected: false,
      mode: "neon-postgresql",
      latencyMs: Date.now() - startedAt,
      message:
        error instanceof Error
          ? `Erreur Neon PostgreSQL : ${error.message}`
          : "Impossible de joindre Neon PostgreSQL.",
    };
  }
}
