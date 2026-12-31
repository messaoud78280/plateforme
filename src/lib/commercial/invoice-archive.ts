/**
 * Archive le PDF original d’une facture émise.
 * Un fichier déjà archivé n’est jamais régénéré ni écrasé.
 */
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { createServiceRoleClient } from "@/lib/supabase";
import { DOCUMENTS_BUCKET, downloadStorageObject } from "@/lib/storage/supabase-object";
import { generateInvoicePdfPreview } from "@/lib/commercial/invoices";

export const ISSUED_INVOICE_STATUSES = [
  "ISSUED",
  "PARTIALLY_PAID",
  "PAID",
  "OVERDUE",
  "CANCELLED",
] as const;

export type InvoiceArchiveStatus = "PENDING" | "ARCHIVED" | "FAILED";

export function sha256Hex(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function issuedInvoicePdfStoragePath(input: {
  organizationId: string;
  invoiceId: string;
  sha256: string;
}): string {
  return `commercial/${input.organizationId}/invoices/${input.invoiceId}/issued-${input.sha256}.pdf`;
}

export function invoiceNeedsOriginalPdf(status: string): boolean {
  return (ISSUED_INVOICE_STATUSES as readonly string[]).includes(status);
}

function isAlreadyExistsError(message: string): boolean {
  const m = message.toLowerCase();
  return m.includes("already exists") || m.includes("duplicate") || m.includes("resource already");
}

async function uploadWriteOnce(path: string, bytes: Buffer): Promise<void> {
  const supabase = createServiceRoleClient();
  if (!supabase) {
    throw new Error("Storage privé indisponible — archivage PDF facture impossible");
  }
  const { error } = await supabase.storage.from(DOCUMENTS_BUCKET).upload(path, bytes, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (error && !isAlreadyExistsError(error.message)) {
    throw new Error(`Archivage PDF facture échoué : ${error.message}`);
  }
}

export async function readArchivedInvoicePdf(
  orgId: string,
  invoiceId: string,
): Promise<{ buffer: Buffer; filename: string; sha256: string } | null> {
  const archive = await prisma.commercialInvoiceArchive.findFirst({
    where: { organizationId: orgId, invoiceId, status: "ARCHIVED" },
  });
  if (!archive?.storageKey || !archive.sha256) return null;

  const supabase = createServiceRoleClient();
  if (!supabase) throw new Error("Storage privé indisponible");
  const downloaded = await downloadStorageObject(supabase, DOCUMENTS_BUCKET, archive.storageKey);
  if (!downloaded) throw new Error("PDF facture archivé introuvable");
  const buffer = Buffer.from(await downloaded.blob.arrayBuffer());
  const actual = sha256Hex(buffer);
  if (actual !== archive.sha256) {
    throw new Error("Empreinte du PDF archivé divergente — fichier non servi");
  }
  const invoice = await prisma.commercialInvoice.findFirst({
    where: { id: invoiceId, organizationId: orgId },
    select: { number: true },
  });
  const safe = (invoice?.number ?? invoiceId).replace(/[^\w.-]+/g, "_");
  return { buffer, filename: `facture-${safe}.pdf`, sha256: archive.sha256 };
}

export async function archiveIssuedInvoicePdf(input: {
  orgId: string;
  invoiceId: string;
}): Promise<
  | { ok: true; created: boolean; sha256: string; storageKey: string }
  | { ok: false; error: string }
> {
  const invoice = await prisma.commercialInvoice.findFirst({
    where: { id: input.invoiceId, organizationId: input.orgId },
    select: { id: true, status: true, number: true },
  });
  if (!invoice) return { ok: false, error: "Facture introuvable" };
  if (!invoiceNeedsOriginalPdf(invoice.status)) {
    return { ok: false, error: "Facture non émise — archivage PDF refusé" };
  }

  const existing = await prisma.commercialInvoiceArchive.findUnique({
    where: { invoiceId: invoice.id },
  });
  if (existing?.status === "ARCHIVED" && existing.storageKey && existing.sha256) {
    return {
      ok: true,
      created: false,
      sha256: existing.sha256,
      storageKey: existing.storageKey,
    };
  }

  const attemptAt = new Date();
  await prisma.commercialInvoiceArchive.upsert({
    where: { invoiceId: invoice.id },
    create: {
      organizationId: input.orgId,
      invoiceId: invoice.id,
      status: "PENDING",
      attemptCount: 1,
      lastAttemptAt: attemptAt,
    },
    update: {
      status: existing?.status === "ARCHIVED" ? "ARCHIVED" : "PENDING",
      attemptCount: { increment: 1 },
      lastAttemptAt: attemptAt,
      lastError: null,
    },
  });

  try {
    const preview = await generateInvoicePdfPreview(input.orgId, invoice.id);
    if (!preview) throw new Error("Génération PDF facture impossible");
    const sha256 = sha256Hex(preview.buffer);
    const storageKey = issuedInvoicePdfStoragePath({
      organizationId: input.orgId,
      invoiceId: invoice.id,
      sha256,
    });
    await uploadWriteOnce(storageKey, preview.buffer);

    const archivedAt = new Date();
    await prisma.commercialInvoiceArchive.update({
      where: { invoiceId: invoice.id },
      data: {
        status: "ARCHIVED",
        storageKey,
        sha256,
        mimeType: "application/pdf",
        fileSize: preview.buffer.length,
        archivedAt,
        lastError: null,
      },
    });
    return { ok: true, created: true, sha256, storageKey };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Archivage PDF facture échoué";
    await prisma.commercialInvoiceArchive.update({
      where: { invoiceId: invoice.id },
      data: {
        status: "FAILED",
        lastError: message.slice(0, 500),
      },
    });
    return { ok: false, error: message };
  }
}
