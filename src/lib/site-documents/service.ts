import { mergePpsps, mergeSiteReport } from "@/lib/site-documents/parse";
import {
  emptyPpspsPayload,
  emptySiteReportPayload,
  type PpspsPayload,
  type SiteReportPayload,
} from "@/lib/site-documents/types";
import { nextSiteDocumentNumber } from "@/lib/site-documents/access";
import { computeSiteDocumentContentVersionFromRow } from "@/lib/site-documents/document-content-version";
import {
  DOCUMENT_IMPORT_STALE_CODE,
  DOCUMENT_IMPORT_STALE_MESSAGE,
  DOCUMENT_UNDO_STALE_CODE,
  DOCUMENT_UNDO_STALE_MESSAGE,
  buildImportSnapshotBefore,
  buildImportSummaryJson,
  buildUndoDataFromSnapshot,
  readImportSummaryMeta,
} from "@/lib/site-documents/chatgpt-import-snapshot";
import { prisma } from "@/lib/prisma";
import type { Prisma, SiteDocumentKind } from "@prisma/client";

export const SITE_DOCUMENT_STATUSES = [
  "DRAFT",
  "FINALIZED",
  "ARCHIVED",
] as const;
export type SiteDocumentStatus = (typeof SITE_DOCUMENT_STATUSES)[number];

export class SiteDocumentLifecycleError extends Error {
  public readonly code = "DOCUMENT_LOCKED";

  constructor(
    message: string,
    public readonly statusCode: 400 | 409 = 409,
  ) {
    super(message);
    this.name = "SiteDocumentLifecycleError";
  }
}

function normalizeSiteDocumentStatus(value: string): SiteDocumentStatus | null {
  const normalized = value.trim().toUpperCase();
  return SITE_DOCUMENT_STATUSES.includes(normalized as SiteDocumentStatus)
    ? (normalized as SiteDocumentStatus)
    : null;
}

export function assertSiteDocumentMutationAllowed(input: {
  currentStatus: string;
  nextStatus?: string;
  contentMutation: boolean;
}): SiteDocumentStatus {
  const current = normalizeSiteDocumentStatus(input.currentStatus);
  if (!current) {
    throw new SiteDocumentLifecycleError(
      "Statut documentaire historique inconnu — archivez ou dupliquez le document avant modification.",
    );
  }
  const next =
    input.nextStatus == null
      ? current
      : normalizeSiteDocumentStatus(input.nextStatus);
  if (!next) {
    throw new SiteDocumentLifecycleError("Statut documentaire invalide.", 400);
  }
  if (current === "ARCHIVED" && next !== "ARCHIVED") {
    throw new SiteDocumentLifecycleError(
      "Un document archivé ne peut pas être réactivé — dupliquez-le pour créer une révision.",
    );
  }
  if (current === "FINALIZED" && next === "DRAFT") {
    throw new SiteDocumentLifecycleError(
      "Un document finalisé ne peut pas revenir en brouillon — dupliquez-le pour créer une révision.",
    );
  }
  if (current !== "DRAFT" && input.contentMutation) {
    throw new SiteDocumentLifecycleError(
      "Le contenu d’un document finalisé ou archivé est figé — dupliquez-le pour créer une révision.",
    );
  }
  return next;
}

const DOC_VERSION_SELECT = {
  id: true,
  kind: true,
  title: true,
  status: true,
  quickNotes: true,
  payloadJson: true,
  visitDate: true,
  visitTime: true,
  weather: true,
  authorName: true,
  sourceFormat: true,
  updatedAt: true,
} as const;

export function getDocumentContentVersion(doc: {
  id: string;
  kind: string;
  title: string;
  status: string;
  quickNotes: string | null;
  payloadJson: unknown;
}): number {
  return computeSiteDocumentContentVersionFromRow(doc);
}

export async function listSiteDocuments(orgId: string, projectId: string, kind?: SiteDocumentKind) {
  return prisma.siteDocument.findMany({
    where: {
      organizationId: orgId,
      projectId,
      ...(kind ? { kind } : {}),
    },
    orderBy: [{ kind: "asc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      kind: true,
      number: true,
      versionNumber: true,
      status: true,
      title: true,
      visitDate: true,
      updatedAt: true,
      createdAt: true,
    },
  });
}

export async function getSiteDocument(orgId: string, projectId: string, docId: string) {
  return prisma.siteDocument.findFirst({
    where: { id: docId, organizationId: orgId, projectId },
    include: {
      media: { orderBy: { sortOrder: "asc" } },
      chatgptImports: {
        where: { status: "APPLIED" },
        orderBy: { appliedAt: "desc" },
        take: 1,
      },
    },
  });
}

export async function createSiteDocument(input: {
  orgId: string;
  projectId: string;
  kind: SiteDocumentKind;
  userId: string;
  title?: string;
  seed?: {
    clientLabel?: string | null;
    companyLabel?: string | null;
    siteAddress?: string | null;
    siteCity?: string | null;
    description?: string | null;
    manager?: string | null;
  };
}) {
  const number = await nextSiteDocumentNumber(input.projectId, input.kind);
  const address = [input.seed?.siteAddress, input.seed?.siteCity].filter(Boolean).join(", ");

  let payload: SiteReportPayload | PpspsPayload;
  let title: string;

  if (input.kind === "COMPTE_RENDU" || input.kind === "NOTICE") {
    const defaultTitle =
      input.kind === "NOTICE"
        ? `Notice explicative — ${number}`
        : `Compte rendu — ${number}`;
    payload = emptySiteReportPayload({
      reportNumber: number,
      title: input.title ?? defaultTitle,
      author: input.seed?.manager ?? null,
    });
    title = payload.title;
  } else {
    payload = emptyPpspsPayload({
      title: input.title ?? `PPSPS — ${number}`,
      versionLabel: "Version 1",
      project: {
        name: undefined,
        address: address || null,
        contact: input.seed?.clientLabel ?? null,
      },
      company: {
        name: input.seed?.companyLabel ?? null,
        responsible: input.seed?.manager ?? null,
      },
    });
    if (input.seed?.description) {
      payload.workDescription = [input.seed.description];
    }
    title = payload.title;
  }

  return prisma.siteDocument.create({
    data: {
      organizationId: input.orgId,
      projectId: input.projectId,
      kind: input.kind,
      number,
      versionNumber: 1,
      status: "DRAFT",
      title,
      authorName: input.seed?.manager ?? null,
      payloadJson: payload as unknown as Prisma.InputJsonValue,
      createdById: input.userId,
      updatedById: input.userId,
    },
  });
}

export async function updateSiteDocument(input: {
  orgId: string;
  projectId: string;
  docId: string;
  userId: string;
  title?: string;
  status?: string;
  visitDate?: string | null;
  visitTime?: string | null;
  weather?: string | null;
  authorName?: string | null;
  quickNotes?: string | null;
  payload?: SiteReportPayload | PpspsPayload;
}) {
  const existing = await getSiteDocument(input.orgId, input.projectId, input.docId);
  if (!existing) return null;

  const contentMutation =
    input.title !== undefined ||
    input.visitDate !== undefined ||
    input.visitTime !== undefined ||
    input.weather !== undefined ||
    input.authorName !== undefined ||
    input.quickNotes !== undefined ||
    input.payload !== undefined;
  const nextStatus = assertSiteDocumentMutationAllowed({
    currentStatus: existing.status,
    nextStatus: input.status,
    contentMutation,
  });

  const write = await prisma.siteDocument.updateMany({
    where: {
      id: existing.id,
      organizationId: input.orgId,
      projectId: input.projectId,
      status: existing.status,
      updatedAt: existing.updatedAt,
    },
    data: {
      ...(input.title != null ? { title: input.title } : {}),
      status: nextStatus,
      ...(input.visitDate !== undefined
        ? { visitDate: input.visitDate ? new Date(input.visitDate) : null }
        : {}),
      ...(input.visitTime !== undefined ? { visitTime: input.visitTime } : {}),
      ...(input.weather !== undefined ? { weather: input.weather } : {}),
      ...(input.authorName !== undefined ? { authorName: input.authorName } : {}),
      ...(input.quickNotes !== undefined ? { quickNotes: input.quickNotes } : {}),
      ...(input.payload
        ? { payloadJson: input.payload as unknown as Prisma.InputJsonValue }
        : {}),
      updatedById: input.userId,
    },
  });
  if (write.count !== 1) {
    throw new SiteDocumentLifecycleError(
      "Le document a changé pendant la modification — rechargez avant de réessayer.",
    );
  }

  if (existing.status === "DRAFT" && nextStatus === "FINALIZED") {
    const { archiveFinalizedSiteDocumentPdf } = await import(
      "@/lib/site-documents/archive-final-pdf"
    );
    const archived = await archiveFinalizedSiteDocumentPdf({
      orgId: input.orgId,
      projectId: input.projectId,
      docId: input.docId,
    });
    if ("error" in archived) {
      await prisma.siteDocument.updateMany({
        where: {
          id: input.docId,
          organizationId: input.orgId,
          projectId: input.projectId,
          status: "FINALIZED",
        },
        data: { status: "DRAFT", pdfStoragePath: null },
      });
      throw new SiteDocumentLifecycleError(archived.error, 400);
    }
  }

  return getSiteDocument(input.orgId, input.projectId, input.docId);
}

export async function duplicateSiteDocument(input: {
  orgId: string;
  projectId: string;
  docId: string;
  userId: string;
}) {
  const src = await getSiteDocument(input.orgId, input.projectId, input.docId);
  if (!src) return null;
  const number = await nextSiteDocumentNumber(input.projectId, src.kind);
  const versionNumber =
    src.kind === "PPSPS"
      ? (await prisma.siteDocument.count({
          where: { projectId: input.projectId, kind: "PPSPS" },
        })) + 1
      : 1;

  let payload = src.payloadJson as unknown as SiteReportPayload | PpspsPayload;
  if (src.kind === "COMPTE_RENDU" || src.kind === "NOTICE") {
    payload = {
      ...(payload as SiteReportPayload),
      reportNumber: number,
      title: `${(payload as SiteReportPayload).title || src.title} (copie)`,
    };
  } else {
    payload = {
      ...(payload as PpspsPayload),
      versionLabel: `Version ${versionNumber}`,
      title: `${(payload as PpspsPayload).title || src.title} (copie)`,
    };
  }

  return prisma.siteDocument.create({
    data: {
      organizationId: input.orgId,
      projectId: input.projectId,
      kind: src.kind,
      number,
      versionNumber,
      status: "DRAFT",
      title: typeof payload === "object" && "title" in payload ? String(payload.title) : src.title,
      visitDate: src.visitDate,
      visitTime: src.visitTime,
      weather: src.weather,
      authorName: src.authorName,
      quickNotes: src.quickNotes,
      payloadJson: payload as unknown as Prisma.InputJsonValue,
      createdById: input.userId,
      updatedById: input.userId,
    },
  });
}

export async function deleteSiteDocument(orgId: string, projectId: string, docId: string) {
  const existing = await getSiteDocument(orgId, projectId, docId);
  if (!existing) return false;
  if (normalizeSiteDocumentStatus(existing.status) !== "DRAFT") {
    throw new SiteDocumentLifecycleError(
      "Seul un brouillon peut être supprimé. Archivez le document finalisé pour préserver l’historique.",
    );
  }
  const deleted = await prisma.siteDocument.deleteMany({
    where: {
      id: existing.id,
      organizationId: orgId,
      projectId,
      status: "DRAFT",
      updatedAt: existing.updatedAt,
    },
  });
  if (deleted.count !== 1) {
    throw new SiteDocumentLifecycleError(
      "Le statut du document a changé — rechargez avant de réessayer.",
    );
  }
  return true;
}

export async function applyChatgptImport(input: {
  orgId: string;
  projectId: string;
  docId: string;
  userId: string;
  importId: string;
  format: string;
  incoming: SiteReportPayload | PpspsPayload;
  /** Empreinte capturée au preview — obligatoire pour commit. */
  documentBaseVersion: number;
  replaceAll?: boolean;
}) {
  if (
    typeof input.documentBaseVersion !== "number" ||
    !Number.isFinite(input.documentBaseVersion)
  ) {
    return {
      ok: false as const,
      error: "Version de document manquante — analysez de nouveau avant d’importer.",
      code: "DOCUMENT_BASE_VERSION_REQUIRED" as const,
      writePerformed: false as const,
    };
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.siteDocument.findFirst({
        where: {
          id: input.docId,
          organizationId: input.orgId,
          projectId: input.projectId,
        },
        select: DOC_VERSION_SELECT,
      });
      if (!existing) {
        throw Object.assign(new Error("Document introuvable"), {
          code: "NOT_FOUND",
        });
      }
      assertSiteDocumentMutationAllowed({
        currentStatus: existing.status,
        contentMutation: true,
      });

      const currentVersion = computeSiteDocumentContentVersionFromRow(existing);
      if (currentVersion !== input.documentBaseVersion) {
        throw Object.assign(new Error(DOCUMENT_IMPORT_STALE_MESSAGE), {
          code: DOCUMENT_IMPORT_STALE_CODE,
        });
      }

      const already = await tx.siteDocumentChatgptImport.findUnique({
        where: {
          siteDocumentId_importId: {
            siteDocumentId: existing.id,
            importId: input.importId,
          },
        },
      });
      if (already?.status === "APPLIED") {
        throw Object.assign(
          new Error("Cette réponse ChatGPT a déjà été importée."),
          { code: "IMPORT_ALREADY_APPLIED" },
        );
      }

      const isReportKind =
        existing.kind === "COMPTE_RENDU" || existing.kind === "NOTICE";
      const beforePayload = existing.payloadJson;
      let merged: SiteReportPayload | PpspsPayload;
      if (isReportKind) {
        const cur = beforePayload as unknown as SiteReportPayload;
        const inc = input.incoming as SiteReportPayload;
        merged = input.replaceAll
          ? { ...emptySiteReportPayload(), ...inc }
          : mergeSiteReport(cur, inc);
      } else {
        const cur = beforePayload as unknown as PpspsPayload;
        const inc = input.incoming as PpspsPayload;
        merged = input.replaceAll
          ? { ...emptyPpspsPayload(), ...inc }
          : mergePpsps(cur, inc);
      }

      const snapshotBefore = buildImportSnapshotBefore(existing);
      const nextTitle =
        "title" in merged && merged.title
          ? String(merged.title)
          : existing.title;
      const nextVisitDate =
        isReportKind && (merged as SiteReportPayload).date
          ? new Date((merged as SiteReportPayload).date)
          : existing.visitDate;
      const nextVisitTime = isReportKind
        ? ((merged as SiteReportPayload).time ?? existing.visitTime)
        : existing.visitTime;
      const nextWeather = isReportKind
        ? ((merged as SiteReportPayload).weather ?? existing.weather)
        : existing.weather;
      const nextAuthor = isReportKind
        ? ((merged as SiteReportPayload).author ?? existing.authorName)
        : existing.authorName;

      const write = await tx.siteDocument.updateMany({
        where: {
          id: existing.id,
          organizationId: input.orgId,
          projectId: input.projectId,
          status: existing.status,
          updatedAt: existing.updatedAt,
        },
        data: {
          payloadJson: merged as unknown as Prisma.InputJsonValue,
          sourceFormat: input.format,
          title: nextTitle,
          visitDate: nextVisitDate,
          visitTime: nextVisitTime,
          weather: nextWeather,
          authorName: nextAuthor,
          updatedById: input.userId,
        },
      });
      if (write.count !== 1) {
        throw new SiteDocumentLifecycleError(
          "Le document a changé pendant l’import — vérifiez de nouveau le contenu avant de l’appliquer.",
        );
      }
      const doc = await tx.siteDocument.findFirst({
        where: {
          id: existing.id,
          organizationId: input.orgId,
          projectId: input.projectId,
          status: existing.status,
        },
        select: DOC_VERSION_SELECT,
      });
      if (!doc) {
        throw new SiteDocumentLifecycleError(
          "Le document a changé pendant l’import — vérifiez de nouveau le contenu avant de l’appliquer.",
        );
      }

      const versionAfter = computeSiteDocumentContentVersionFromRow(doc);

      await tx.siteDocumentChatgptImport.create({
        data: {
          organizationId: input.orgId,
          siteDocumentId: existing.id,
          importId: input.importId,
          format: input.format,
          status: "APPLIED",
          summaryJson: buildImportSummaryJson({
            kind: existing.kind,
            format: input.format,
            documentBaseVersion: input.documentBaseVersion,
            versionAfter,
          }),
          snapshotBeforeJson: snapshotBefore as unknown as Prisma.InputJsonValue,
          appliedById: input.userId,
        },
      });

      return { document: doc, versionAfter, documentBaseVersion: input.documentBaseVersion };
    });

    return {
      ok: true as const,
      document: updated.document,
      documentBaseVersion: updated.documentBaseVersion,
      versionAfter: updated.versionAfter,
      writePerformed: true as const,
    };
  } catch (e) {
    const code =
      e && typeof e === "object" && "code" in e
        ? String((e as { code: unknown }).code)
        : null;
    const message = e instanceof Error ? e.message : "Import impossible";
    if (code === DOCUMENT_IMPORT_STALE_CODE) {
      return {
        ok: false as const,
        error: DOCUMENT_IMPORT_STALE_MESSAGE,
        code: DOCUMENT_IMPORT_STALE_CODE,
        writePerformed: false as const,
      };
    }
    if (code === "IMPORT_ALREADY_APPLIED") {
      return {
        ok: false as const,
        error: message,
        code: "IMPORT_ALREADY_APPLIED" as const,
        writePerformed: false as const,
      };
    }
    if (code === "NOT_FOUND") {
      return {
        ok: false as const,
        error: "Document introuvable",
        writePerformed: false as const,
      };
    }
    if (e instanceof SiteDocumentLifecycleError) {
      return {
        ok: false as const,
        error: e.message,
        code: e.code,
        writePerformed: false as const,
      };
    }
    throw e;
  }
}

export async function undoLastChatgptImport(input: {
  orgId: string;
  projectId: string;
  docId: string;
}) {
  const existing = await getSiteDocument(input.orgId, input.projectId, input.docId);
  if (!existing) {
    return {
      ok: false as const,
      error: "Document introuvable",
      writePerformed: false as const,
    };
  }

  const last = existing.chatgptImports[0];
  if (!last) {
    return {
      ok: false as const,
      error: "Aucun import ChatGPT à annuler.",
      writePerformed: false as const,
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const live = await tx.siteDocument.findFirst({
        where: {
          id: existing.id,
          organizationId: input.orgId,
          projectId: input.projectId,
        },
        select: DOC_VERSION_SELECT,
      });
      if (!live) {
        throw Object.assign(new Error("Document introuvable"), {
          code: "NOT_FOUND",
        });
      }
      assertSiteDocumentMutationAllowed({
        currentStatus: live.status,
        contentMutation: true,
      });

      const importRow = await tx.siteDocumentChatgptImport.findFirst({
        where: {
          id: last.id,
          siteDocumentId: existing.id,
          status: "APPLIED",
        },
      });
      if (!importRow) {
        throw Object.assign(new Error("Aucun import ChatGPT à annuler."), {
          code: "NO_IMPORT",
        });
      }

      const { versionAfter } = readImportSummaryMeta(importRow.summaryJson);
      if (versionAfter != null) {
        const currentVersion = computeSiteDocumentContentVersionFromRow(live);
        if (currentVersion !== versionAfter) {
          throw Object.assign(new Error(DOCUMENT_UNDO_STALE_MESSAGE), {
            code: DOCUMENT_UNDO_STALE_CODE,
          });
        }
      }

      const undoData = buildUndoDataFromSnapshot(importRow.snapshotBeforeJson);
      const restored = await tx.siteDocument.updateMany({
        where: {
          id: existing.id,
          organizationId: input.orgId,
          projectId: input.projectId,
          status: live.status,
          updatedAt: live.updatedAt,
        },
        data: undoData,
      });
      if (restored.count !== 1) {
        throw new SiteDocumentLifecycleError(
          "Le document a changé pendant l’annulation — rechargez avant de réessayer.",
        );
      }
      await tx.siteDocumentChatgptImport.update({
        where: { id: importRow.id },
        data: { status: "UNDONE", undoneAt: new Date() },
      });
    });

    return { ok: true as const, writePerformed: true as const };
  } catch (e) {
    const code =
      e && typeof e === "object" && "code" in e
        ? String((e as { code: unknown }).code)
        : null;
    if (code === DOCUMENT_UNDO_STALE_CODE) {
      return {
        ok: false as const,
        error: DOCUMENT_UNDO_STALE_MESSAGE,
        code: DOCUMENT_UNDO_STALE_CODE,
        writePerformed: false as const,
      };
    }
    if (code === "NO_IMPORT" || code === "NOT_FOUND") {
      return {
        ok: false as const,
        error: e instanceof Error ? e.message : "Annulation impossible",
        writePerformed: false as const,
      };
    }
    if (e instanceof SiteDocumentLifecycleError) {
      return {
        ok: false as const,
        error: e.message,
        code: e.code,
        writePerformed: false as const,
      };
    }
    throw e;
  }
}

export async function buildProjectPromptSeed(projectId: string, orgId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, organizationId: orgId },
    include: {
      client: { select: { name: true, company: true } },
      organization: { select: { name: true } },
      commercialQuotes: {
        where: { status: { in: ["ACCEPTED", "SENT", "DRAFT"] } },
        select: { number: true, status: true },
        orderBy: { updatedAt: "desc" },
        take: 8,
      },
    },
  });
  if (!project) return null;

  const clientLabel: string | null =
    project.client.company || project.client.name || null;

  return {
    projectTitle: project.title,
    projectId: project.id,
    siteAddress: project.siteAddress,
    siteCity: project.siteCity,
    clientLabel,
    companyLabel: project.organization?.name ?? null,
    description: project.description,
    quoteNumbers: project.commercialQuotes.map((q) => q.number),
    manager: project.internalManager,
  };
}
