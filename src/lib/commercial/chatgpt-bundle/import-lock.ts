/**
 * Verrou de session PostgreSQL pour sérialiser les imports ChatGPT
 * d’un même fingerprint dans une organisation.
 * Pas de migration : pg_advisory_lock uniquement.
 */
import { prisma } from "@/lib/prisma";

export function chatgptBundleImportLockKey(
  orgId: string,
  fingerprint: string,
): string {
  return `chatgpt-bundle:${orgId}:${fingerprint}`;
}

export async function withChatgptBundleImportLock<T>(
  orgId: string,
  fingerprint: string,
  fn: () => Promise<T>,
): Promise<T> {
  const key = chatgptBundleImportLockKey(orgId, fingerprint);
  await prisma.$queryRaw`SELECT pg_advisory_lock(hashtext(${key}))::text AS locked`;
  try {
    return await fn();
  } finally {
    await prisma.$queryRaw`SELECT pg_advisory_unlock(hashtext(${key}))::text AS unlocked`;
  }
}

export async function findQuoteByChatgptFingerprint(opts: {
  orgId: string;
  fingerprint: string;
}): Promise<{
  id: string;
  number: string;
  projectId: string | null;
} | null> {
  const marker = `chatgptBundleHash:${opts.fingerprint}`;
  return prisma.commercialQuote.findFirst({
    where: {
      organizationId: opts.orgId,
      internalNotes: { contains: marker },
    },
    orderBy: { createdAt: "asc" },
    select: { id: true, number: true, projectId: true },
  });
}
