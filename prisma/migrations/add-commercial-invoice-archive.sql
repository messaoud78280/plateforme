-- Archivage PDF facture émise — additif, compatible factures existantes.
-- Ne pas appliquer en production sans validation explicite.

CREATE TABLE IF NOT EXISTS "CommercialInvoiceArchive" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "storageKey" TEXT,
    "sha256" TEXT,
    "mimeType" TEXT NOT NULL DEFAULT 'application/pdf',
    "fileSize" INTEGER,
    "archivedAt" TIMESTAMP(3),
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "lastAttemptAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialInvoiceArchive_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CommercialInvoiceArchive_invoiceId_key"
  ON "CommercialInvoiceArchive"("invoiceId");

CREATE INDEX IF NOT EXISTS "CommercialInvoiceArchive_organizationId_status_idx"
  ON "CommercialInvoiceArchive"("organizationId", "status");

CREATE INDEX IF NOT EXISTS "CommercialInvoiceArchive_sha256_idx"
  ON "CommercialInvoiceArchive"("sha256");

DO $$ BEGIN
  ALTER TABLE "CommercialInvoiceArchive"
    ADD CONSTRAINT "CommercialInvoiceArchive_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "CommercialInvoiceArchive"
    ADD CONSTRAINT "CommercialInvoiceArchive_invoiceId_fkey"
    FOREIGN KEY ("invoiceId") REFERENCES "CommercialInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
