/**
 * Historique lecture seule — sources persistantes existantes uniquement.
 * Pas d’invention : patches universels, imports métré, transferts devis ChatGPT, plannings V2.
 */
import { prisma } from "@/lib/prisma";

export type ChatgptHubHistoryItem = {
  id: string;
  date: string;
  userId: string | null;
  missionLabel: string;
  documentLabel: string;
  result: string;
  appliedSummary: string;
  href: string | null;
  patchId: string;
  originSection: string;
  source:
    | "universal_patch"
    | "prep_import"
    | "quote_transfer"
    | "schedule_plan";
};

const SECTION_LABEL: Record<string, string> = {
  TAKEOFF: "Métré",
  QUOTE: "Devis",
  PLANNING: "Planning",
  VISIT: "Visite",
  SUPPLY: "Approvisionnement",
  FOLLOW_UP: "Suivi",
  REPORT: "Compte rendu",
  NOTICE: "Notice",
};

function summaryFromJson(json: unknown, fallback: string): string {
  if (!json || typeof json !== "object" || Array.isArray(json)) return fallback;
  const d = json as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof d.added === "number") parts.push(`+${d.added}`);
  if (typeof d.modified === "number") parts.push(`~${d.modified}`);
  if (typeof d.deleted === "number") parts.push(`−${d.deleted}`);
  if (typeof d.lineCount === "number") parts.push(`${d.lineCount} lignes`);
  if (typeof d.lines === "number") parts.push(`${d.lines} lignes`);
  if (typeof d.taskCount === "number") parts.push(`${d.taskCount} tâches`);
  if (parts.length) return parts.join(" · ");
  if (typeof d.label === "string" && d.label.trim()) return d.label.trim();
  return fallback;
}

export async function loadChatgptHubHistory(
  projectId: string,
  orgId: string,
  limit = 40,
): Promise<ChatgptHubHistoryItem[]> {
  const take = Math.min(Math.max(limit, 1), 100);

  const [patches, imports, transfers, plans] = await Promise.all([
    prisma.beworkUniversalPatch.findMany({
      where: { projectId, organizationId: orgId },
      orderBy: { appliedAt: "desc" },
      take,
      select: {
        id: true,
        patchId: true,
        originSection: true,
        changeIntent: true,
        status: true,
        studyId: true,
        quoteId: true,
        planId: true,
        actorUserId: true,
        appliedAt: true,
        directChangesJson: true,
      },
    }),
    prisma.prepImport.findMany({
      where: { projectId, organizationId: orgId },
      orderBy: { appliedAt: "desc" },
      take,
      select: {
        id: true,
        studyId: true,
        fingerprint: true,
        kind: true,
        status: true,
        summaryJson: true,
        appliedById: true,
        appliedAt: true,
      },
    }),
    prisma.prepQuoteTransfer.findMany({
      where: {
        organizationId: orgId,
        study: { projectId },
        idempotencyKey: { startsWith: "chatgpt-quote-create:" },
      },
      orderBy: { createdAt: "desc" },
      take,
      select: {
        id: true,
        studyId: true,
        quoteId: true,
        idempotencyKey: true,
        summaryJson: true,
        createdById: true,
        createdAt: true,
      },
    }),
    prisma.prepSchedulePlan.findMany({
      where: {
        projectId,
        organizationId: orgId,
        OR: [
          { idempotencyKey: { startsWith: "schedule-v2:" } },
          { idempotencyKey: { startsWith: "chatgpt-schedule:" } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take,
      select: {
        id: true,
        title: true,
        status: true,
        revisionNumber: true,
        idempotencyKey: true,
        summaryJson: true,
        createdById: true,
        createdAt: true,
      },
    }),
  ]);

  const items: ChatgptHubHistoryItem[] = [];

  for (const row of patches) {
    const sectionLabel = SECTION_LABEL[row.originSection] ?? row.originSection;
    let href: string | null = null;
    if (row.quoteId) {
      href = `/dashboard/devis-facturation/devis/${row.quoteId}`;
    } else if (row.studyId) {
      href = `/dashboard/projets/${projectId}/preparation/${row.studyId}`;
    } else if (row.planId) {
      href = `/dashboard/projets/${projectId}/suivi-planning`;
    }
    items.push({
      id: `patch:${row.id}`,
      date: row.appliedAt.toISOString(),
      userId: row.actorUserId,
      missionLabel: `Modifier — ${sectionLabel}`,
      documentLabel: sectionLabel,
      result: row.status === "APPLIED" ? "Appliqué" : row.status,
      appliedSummary: summaryFromJson(
        row.directChangesJson,
        row.changeIntent || "Modifications appliquées",
      ),
      href,
      patchId: row.patchId,
      originSection: row.originSection,
      source: "universal_patch",
    });
  }

  for (const row of imports) {
    items.push({
      id: `import:${row.id}`,
      date: row.appliedAt.toISOString(),
      userId: row.appliedById,
      missionLabel:
        row.kind === "REPLACE"
          ? "Remplacer le métré"
          : "Créer un métré depuis une visite",
      documentLabel: "Métré",
      result:
        row.status === "APPLIED"
          ? "Appliqué"
          : row.status === "UNDONE"
            ? "Annulé"
            : row.status,
      appliedSummary: summaryFromJson(row.summaryJson, `Import ${row.kind}`),
      href: `/dashboard/projets/${projectId}/preparation/${row.studyId}`,
      patchId: row.fingerprint,
      originSection: "TAKEOFF",
      source: "prep_import",
    });
  }

  for (const row of transfers) {
    items.push({
      id: `quote:${row.id}`,
      date: row.createdAt.toISOString(),
      userId: row.createdById,
      missionLabel: "Créer un devis depuis un métré",
      documentLabel: "Devis",
      result: "Brouillon créé",
      appliedSummary: summaryFromJson(
        row.summaryJson,
        "Devis créé depuis le métré",
      ),
      href: `/dashboard/devis-facturation/devis/${row.quoteId}`,
      patchId: row.idempotencyKey,
      originSection: "QUOTE",
      source: "quote_transfer",
    });
  }

  for (const row of plans) {
    items.push({
      id: `plan:${row.id}`,
      date: row.createdAt.toISOString(),
      userId: row.createdById,
      missionLabel: "Générer un planning prévisionnel",
      documentLabel: "Planning",
      result: row.status,
      appliedSummary: summaryFromJson(
        row.summaryJson,
        `${row.title} · rév. ${row.revisionNumber}`,
      ),
      href: `/dashboard/projets/${projectId}/suivi-planning`,
      patchId: row.idempotencyKey,
      originSection: "PLANNING",
      source: "schedule_plan",
    });
  }

  items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return items.slice(0, take);
}
