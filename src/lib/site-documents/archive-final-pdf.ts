/**
 * Archive le PDF d’un document chantier au moment de la finalisation.
 * Une consultation ultérieure ne régénère pas un autre fichier si l’archive existe.
 */
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { createServiceRoleClient } from "@/lib/supabase";
import { DOCUMENTS_BUCKET, downloadStorageObject } from "@/lib/storage/supabase-object";
import { generatePpspsPdf, generateSiteReportPdf } from "@/lib/site-documents/pdf";
import type { PpspsPayload, SiteReportPayload } from "@/lib/site-documents/types";
import { buildProjectPromptSeed, getSiteDocument } from "@/lib/site-documents/service";

export function siteDocumentPdfStoragePath(input: {
  organizationId: string;
  projectId: string;
  docId: string;
  versionNumber: number;
  sha256: string;
}): string {
  return `orgs/${input.organizationId}/site-documents/${input.projectId}/${input.docId}/v${input.versionNumber}-${input.sha256}.pdf`;
}

export async function archiveFinalizedSiteDocumentPdf(input: {
  orgId: string;
  projectId: string;
  docId: string;
}): Promise<{ storagePath: string; sha256: string } | { error: string }> {
  const document = await getSiteDocument(input.orgId, input.projectId, input.docId);
  if (!document) return { error: "Document introuvable" };

  const seed = await buildProjectPromptSeed(input.projectId, input.orgId);
  const meta = {
    projectTitle: seed?.projectTitle ?? "Chantier",
    siteAddress: [seed?.siteAddress, seed?.siteCity].filter(Boolean).join(", ") || null,
    clientLabel: seed?.clientLabel ?? null,
    companyLabel: seed?.companyLabel ?? null,
    number: document.number,
    status: "FINALIZED",
  };

  const bytes =
    document.kind === "COMPTE_RENDU" || document.kind === "NOTICE"
      ? generateSiteReportPdf({
          meta,
          payload: document.payloadJson as unknown as SiteReportPayload,
        })
      : generatePpspsPdf({
          meta,
          payload: document.payloadJson as unknown as PpspsPayload,
        });

  const buffer = Buffer.from(bytes);
  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const storagePath = siteDocumentPdfStoragePath({
    organizationId: input.orgId,
    projectId: input.projectId,
    docId: input.docId,
    versionNumber: document.versionNumber,
    sha256,
  });

  const supabase = createServiceRoleClient();
  if (!supabase) return { error: "Stockage indisponible — finalisation refusée sans archive PDF" };

  const { error } = await supabase.storage.from(DOCUMENTS_BUCKET).upload(storagePath, buffer, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (error && !/already exists|Duplicate/i.test(error.message)) {
    return { error: "Archive PDF impossible — finalisation refusée" };
  }

  await prisma.siteDocument.updateMany({
    where: {
      id: input.docId,
      organizationId: input.orgId,
      projectId: input.projectId,
    },
    data: { pdfStoragePath: storagePath },
  });

  return { storagePath, sha256 };
}

export async function readArchivedSiteDocumentPdf(
  storagePath: string,
): Promise<Buffer | null> {
  const supabase = createServiceRoleClient();
  if (!supabase) return null;
  const downloaded = await downloadStorageObject(supabase, DOCUMENTS_BUCKET, storagePath);
  if (!downloaded) return null;
  return Buffer.from(await downloaded.blob.arrayBuffer());
}
