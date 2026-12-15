import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import {
  getOrSetMemoryCache,
  resetNeonQuotaCircuit,
  tripNeonQuotaCircuit,
} from "./memory-cache";

let cachedUrl: string | null = null;
let cachedSql: NeonQueryFunction<false, false> | null = null;
let cachedDb: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function isNeonConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.startsWith("postgres"));
}

export function getNeonSqlClient(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL manquant pour la connexion Neon PostgreSQL.");
  }
  if (cachedSql && cachedUrl === url) {
    return cachedSql;
  }
  cachedUrl = url;
  cachedSql = neon(url);
  cachedDb = drizzle(cachedSql, { schema });
  return cachedSql;
}

export function getNeonDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL manquant pour la connexion Neon PostgreSQL.");
  }
  if (cachedDb && cachedUrl === url) {
    return cachedDb;
  }
  const sql = getNeonSqlClient();
  cachedDb = drizzle(sql, { schema });
  return cachedDb;
}

export async function checkNeonHealth(
  options: { force?: boolean } = {}
): Promise<{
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

  const probe = async () => {
    const startedAt = Date.now();
    try {
      const sql = getNeonSqlClient();
      await sql`SELECT 1`;
      resetNeonQuotaCircuit();
      return {
        connected: true,
        mode: "neon-postgresql" as const,
        latencyMs: Date.now() - startedAt,
        message: "Connexion Neon PostgreSQL active et opérationnelle.",
      };
    } catch (error) {
      tripNeonQuotaCircuit(error);
      return {
        connected: false,
        mode: "neon-postgresql" as const,
        latencyMs: Date.now() - startedAt,
        message:
          error instanceof Error
            ? `Erreur Neon PostgreSQL : ${error.message}`
            : "Impossible de joindre Neon PostgreSQL.",
      };
    }
  };

  if (options.force) {
    return probe();
  }

  return getOrSetMemoryCache({
    key: "neon-health-check",
    tags: ["neon-health"],
    ttlMs: 60_000,
    fn: probe,
  });
}
