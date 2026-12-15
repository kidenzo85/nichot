type CacheEntry<T> = {
  value: T;
  expiresAt: number;
  tags: string[];
};

const MAX_CACHE_ENTRIES = 600;
const QUOTA_CIRCUIT_COOLDOWN_MS = 5 * 60_000;

const cacheStore = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();
let quotaCircuitOpenUntil = 0;

function isTestRuntime(): boolean {
  return Boolean(process.env.VITEST);
}

function evictExpiredAndOverflow(): void {
  const now = Date.now();
  for (const [key, entry] of cacheStore.entries()) {
    if (entry.expiresAt <= now) {
      cacheStore.delete(key);
    }
  }
  while (cacheStore.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cacheStore.keys().next().value;
    if (!oldestKey) break;
    cacheStore.delete(oldestKey);
  }
}

/**
 * Détecte les erreurs liées au dépassement de quota ou de bande passante Neon
 * afin d'activer rapidement le fallback local et éviter les tempêtes de requêtes.
 */
export function isNeonQuotaError(error: unknown): boolean {
  const message =
    error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    message.includes("network transfer") ||
    message.includes("data transfer") ||
    message.includes("quota") ||
    message.includes("allowance") ||
    message.includes("payment required") ||
    message.includes("exceeded") ||
    message.includes("402")
  );
}

export function isNeonQuotaCircuitOpen(): boolean {
  if (isTestRuntime()) return false;
  return Date.now() < quotaCircuitOpenUntil;
}

export function tripNeonQuotaCircuit(error: unknown): void {
  if (isTestRuntime()) return;
  if (isNeonQuotaError(error)) {
    quotaCircuitOpenUntil = Date.now() + QUOTA_CIRCUIT_COOLDOWN_MS;
  }
}

export function resetNeonQuotaCircuit(): void {
  quotaCircuitOpenUntil = 0;
}

export function invalidateMemoryTag(tag: string): void {
  for (const [key, entry] of cacheStore.entries()) {
    if (entry.tags.includes(tag)) {
      cacheStore.delete(key);
    }
  }
}

export function invalidateMemoryKey(key: string): void {
  cacheStore.delete(key);
}

export function clearMemoryCache(): void {
  cacheStore.clear();
  inFlightRequests.clear();
}

export function getMemoryCacheSize(): number {
  return cacheStore.size;
}

/**
 * Cache mémoire L1 avec déduplication des requêtes concurrentes (singleflight).
 * Réduit drastiquement la bande passante Neon entre appels parallèles et sur
 * les instances serverless chaudes.
 */
export async function getOrSetMemoryCache<T>(options: {
  key: string;
  tags: string[];
  ttlMs: number;
  fn: () => Promise<T>;
  bypassInTests?: boolean;
}): Promise<T> {
  const { key, tags, ttlMs, fn, bypassInTests = true } = options;

  if ((bypassInTests && isTestRuntime()) || ttlMs <= 0) {
    return fn();
  }

  const now = Date.now();
  const hit = cacheStore.get(key) as CacheEntry<T> | undefined;
  if (hit && hit.expiresAt > now) {
    return hit.value;
  }
  if (hit) {
    cacheStore.delete(key);
  }

  const existingFlight = inFlightRequests.get(key) as Promise<T> | undefined;
  if (existingFlight) {
    return existingFlight;
  }

  const flight = (async () => {
    try {
      const value = await fn();
      cacheStore.set(key, {
        value,
        expiresAt: Date.now() + ttlMs,
        tags,
      });
      evictExpiredAndOverflow();
      return value;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, flight);
  return flight;
}

/**
 * Estime la taille JSON d'une valeur pour rester sous la limite stricte de 2 Mo
 * imposée par Next.js `unstable_cache` (Vercel Data Cache).
 */
export function isWithinDataCacheSizeLimit(value: unknown, maxBytes = 1_800_000): boolean {
  try {
    const serialized = JSON.stringify(value);
    return Buffer.byteLength(serialized, "utf8") <= maxBytes;
  } catch {
    return false;
  }
}
