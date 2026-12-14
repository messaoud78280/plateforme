-- BeWork Phase 7 / Option B — client commercial sur Project
-- PRÉPARÉ POUR REVUE — NE PAS APPLIQUER EN PRODUCTION SANS VALIDATION EXPLICITE.
-- Aucun backfill : les dossiers historiques restent avec clientExternalOrgId NULL.

ALTER TABLE "Project"
  ADD COLUMN IF NOT EXISTS "clientExternalOrgId" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Project_clientExternalOrgId_fkey'
  ) THEN
    ALTER TABLE "Project"
      ADD CONSTRAINT "Project_clientExternalOrgId_fkey"
      FOREIGN KEY ("clientExternalOrgId")
      REFERENCES "ExternalOrganization"("id")
      ON DELETE SET NULL
      ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "Project_clientExternalOrgId_idx"
  ON "Project"("clientExternalOrgId");

CREATE INDEX IF NOT EXISTS "Project_organizationId_clientExternalOrgId_idx"
  ON "Project"("organizationId", "clientExternalOrgId");

-- Contrôle métier attendu côté application (pas de trigger) :
-- ExternalOrganization.hostOrganizationId = Project.organizationId
-- ExternalOrganization.type IN ('CLIENT_EXT', 'CLIENT')
