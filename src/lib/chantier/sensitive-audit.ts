/**
 * Phase 9.6 — journal des changements sensibles.
 * Aucun secret. Échec de journalisation non bloquant.
 */
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type SensitiveChangeKind =
  | "CLIENT_CHANGE"
  | "ADDRESS_CHANGE"
  | "NATURE_CHANGE"
  | "DOCUMENT_REBIND"
  | "COMMERCIAL_QUOTE_ID_CHANGE"
  | "ACTIVE_PLAN_CHANGE"
  | "CHATGPT_IMPORT"
  | "INCOHERENCE_CONFIRMATION";

export async function logSensitiveChange(input: {
  kind: SensitiveChangeKind;
  actorUserId: string;
  clientUserId: string;
  projectId: string | null;
  origin: string;
  justification?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}): Promise<void> {
  try {
    await prisma.activity.create({
      data: {
        type: `SENSITIVE_${input.kind}`,
        title: `Changement sensible — ${input.kind}`,
        detail: input.justification?.trim() || input.origin,
        clientId: input.clientUserId,
        projectId: input.projectId,
        metadata: {
          actorUserId: input.actorUserId,
          origin: input.origin,
          justification: input.justification ?? null,
          before: (input.before ?? null) as Prisma.InputJsonValue,
          after: (input.after ?? null) as Prisma.InputJsonValue,
          at: new Date().toISOString(),
        },
      },
    });
  } catch {
    // Journal additif.
  }
}
