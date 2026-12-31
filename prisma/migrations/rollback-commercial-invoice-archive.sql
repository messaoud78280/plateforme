-- Retour arrière local de l’archivage PDF facture.
-- Ne supprime aucune facture. Ne pas exécuter en production sans validation.

ALTER TABLE IF EXISTS "CommercialInvoiceArchive"
  DROP CONSTRAINT IF EXISTS "CommercialInvoiceArchive_invoiceId_fkey";

ALTER TABLE IF EXISTS "CommercialInvoiceArchive"
  DROP CONSTRAINT IF EXISTS "CommercialInvoiceArchive_organizationId_fkey";

DROP TABLE IF EXISTS "CommercialInvoiceArchive";
