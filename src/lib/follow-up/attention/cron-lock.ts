/**
 * Verrou anti-concurrence du scheduler attention.
 * Le pooler transaction (6543) ne conserve pas un verrou de session entre deux requêtes.
 * Ce client dédié reste en mode session (pooler 5432) et garde la même connexion
 * jusqu’à la libération. La déduplication métier reste la protection finale.
 */
import { PrismaClient } from "@prisma/client";

const LOCK_K1 = 872314;
const LOCK_K2 = 2002;

export type AttentionCronLockResult =
  | { acquired: true }
  | { acquired: false; reason: "busy" | "unavailable" };

let lockClient: PrismaClient | null = null;

/** URL de session, sans réécriture vers le pooler transaction. N’écrit jamais l’URL. */
export function sessionLockDatabaseUrl(raw: string): string {
  const url = new URL(raw);
  const host = url.hostname.toLowerCase();
  if (host.includes("pooler.supabase.com")) {
    url.port = "5432";
    url.searchParams.delete("pgbouncer");
  }
  url.searchParams.set("connection_limit", "1");
  url.searchParams.set("pool_timeout", "20");
  return url.toString();
}

function lockDatasourceCandidates(): string[] {
  const urls: string[] = [];
  for (const raw of [process.env.DIRECT_URL, process.env.DATABASE_URL]) {
    const value = (raw || "").trim();
    if (!value.startsWith("postgresql://") && !value.startsWith("postgres://")) continue;
    try {
      const sessionUrl = sessionLockDatabaseUrl(value);
      if (!urls.includes(sessionUrl)) urls.push(sessionUrl);
    } catch {
      /* URL illisible : candidat suivant */
    }
  }
  return urls;
}

async function closeLockClient(): Promise<void> {
  const client = lockClient;
  lockClient = null;
  if (!client) return;
  try {
    await client.$disconnect();
  } catch (error) {
    console.error("[attention-cron-lock] disconnect failed", error);
  }
}

export async function tryAcquireAttentionCronLock(): Promise<AttentionCronLockResult> {
  if (lockClient) {
    return { acquired: false, reason: "busy" };
  }
  const candidates = lockDatasourceCandidates();
  if (candidates.length === 0) {
    console.error("[attention-cron-lock] connexion de session absente — exécution reportée");
    return { acquired: false, reason: "unavailable" };
  }

  let lastError: unknown = null;
  for (const datasourceUrl of candidates) {
    const client = new PrismaClient({ datasourceUrl, log: ["error"] });
    try {
      await client.$connect();
      const rows = await client.$queryRaw<Array<{ locked: boolean }>>`
        SELECT pg_try_advisory_lock(${LOCK_K1}, ${LOCK_K2}) AS locked
      `;
      if (!rows[0]?.locked) {
        await client.$disconnect();
        return { acquired: false, reason: "busy" };
      }
      lockClient = client;
      return { acquired: true };
    } catch (error) {
      lastError = error;
      try {
        await client.$disconnect();
      } catch {
        /* ignore */
      }
    }
  }

  console.error("[attention-cron-lock] acquire failed — exécution reportée", lastError);
  return { acquired: false, reason: "unavailable" };
}

export async function releaseAttentionCronLock(): Promise<void> {
  const client = lockClient;
  if (!client) return;
  try {
    await client.$queryRaw`
      SELECT pg_advisory_unlock(${LOCK_K1}, ${LOCK_K2})
    `;
  } catch (error) {
    console.error("[attention-cron-lock] release failed", error);
  } finally {
    await closeLockClient();
  }
}
