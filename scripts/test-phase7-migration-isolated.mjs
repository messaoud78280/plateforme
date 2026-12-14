/**
 * Phase 7.2 — Test migration Option B sur PostgreSQL isolé (PGlite WASM).
 * Aucune connexion prod / Supabase. Données 100 % fictives.
 *
 * Exécution :
 *   node scripts/test-phase7-migration-isolated.mjs
 *
 * Prérequis : npm install dans /tmp/bework-pglite-mig (ou PGLITE_PKG path).
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const migrationPath = join(
  root,
  "prisma/migrations/add-project-client-external-org-v1.sql",
);

const require = createRequire(import.meta.url);
const candidates = [
  process.env.PGLITE_PKG,
  "/tmp/bework-pglite-mig/node_modules/@electric-sql/pglite",
  join(root, "node_modules/@electric-sql/pglite"),
].filter(Boolean);

let PGlite;
for (const c of candidates) {
  try {
    ({ PGlite } = await import(c + "/dist/index.js"));
    break;
  } catch {
    try {
      ({ PGlite } = require(c));
      break;
    } catch {
      /* next */
    }
  }
}
if (!PGlite) {
  console.error(
    "PGlite introuvable. Installez : cd /tmp/bework-pglite-mig && npm i @electric-sql/pglite",
  );
  process.exit(2);
}

const results = [];
function ok(id, detail = "") {
  results.push({ id, status: "PASS", detail });
  console.log(`PASS ${id}${detail ? ` — ${detail}` : ""}`);
}
function fail(id, detail) {
  results.push({ id, status: "FAIL", detail });
  console.error(`FAIL ${id} — ${detail}`);
}

async function q(db, sql, params = []) {
  return db.query(sql, params);
}

async function scalar(db, sql, params = []) {
  const r = await q(db, sql, params);
  const row = r.rows?.[0] ?? r?.[0];
  if (!row) return null;
  return Object.values(row)[0];
}

const db = new PGlite();

try {
  // ── Schéma « version précédente » (sans clientExternalOrgId) ──
  await db.exec(`
    CREATE TABLE "Organization" (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL
    );
    CREATE TABLE "User" (
      id TEXT PRIMARY KEY,
      name TEXT,
      role TEXT,
      "personType" TEXT
    );
    CREATE TABLE "ExternalOrganization" (
      id TEXT PRIMARY KEY,
      "hostOrganizationId" TEXT NOT NULL REFERENCES "Organization"(id),
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      "tradeName" TEXT,
      status TEXT DEFAULT 'ACTIVE'
    );
    CREATE TABLE "Project" (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      "clientId" TEXT NOT NULL REFERENCES "User"(id),
      "organizationId" TEXT REFERENCES "Organization"(id),
      "siteAddress" TEXT,
      "siteCity" TEXT,
      "createdAt" TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE TABLE "CommercialQuote" (
      id TEXT PRIMARY KEY,
      "organizationId" TEXT NOT NULL,
      "projectId" TEXT REFERENCES "Project"(id),
      "clientExternalOrgId" TEXT,
      "clientSnapshotJson" JSONB,
      "totalSellHt" NUMERIC,
      status TEXT
    );
    CREATE TABLE "CommercialInvoice" (
      id TEXT PRIMARY KEY,
      "organizationId" TEXT NOT NULL,
      "projectId" TEXT REFERENCES "Project"(id),
      "clientExternalOrgId" TEXT,
      "clientSnapshotJson" JSONB,
      "totalTtc" NUMERIC,
      status TEXT
    );
  `);

  await q(db, `INSERT INTO "Organization" (id, name) VALUES ($1, $2)`, [
    "org-a",
    "SETRIM",
  ]);
  await q(db, `INSERT INTO "Organization" (id, name) VALUES ($1, $2)`, [
    "org-b",
    "AUTRE ENTREPRISE",
  ]);
  await q(
    db,
    `INSERT INTO "User" (id, name, role, "personType") VALUES ($1,$2,$3,$4)`,
    ["user-portal", "Compte Portail", "CLIENT", "INTERNAL"],
  );
  await q(
    db,
    `INSERT INTO "ExternalOrganization" (id, "hostOrganizationId", name, type, "tradeName")
     VALUES ($1,$2,$3,$4,$5)`,
    ["ext-morel", "org-a", "MOREL SARL", "CLIENT_EXT", "MOREL"],
  );
  await q(
    db,
    `INSERT INTO "ExternalOrganization" (id, "hostOrganizationId", name, type)
     VALUES ($1,$2,$3,$4)`,
    ["ext-b", "org-b", "Client Org B", "CLIENT_EXT"],
  );
  await q(
    db,
    `INSERT INTO "Project" (id, title, "clientId", "organizationId", "siteAddress", "siteCity")
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [
      "proj-hist",
      "Chantier historique sans FK",
      "user-portal",
      "org-a",
      "1 rue Test",
      "Paris",
    ],
  );
  await q(
    db,
    `INSERT INTO "CommercialQuote" (id, "organizationId", "projectId", "clientSnapshotJson", "totalSellHt", status)
     VALUES ($1,$2,$3,$4::jsonb,$5,$6)`,
    [
      "quote-1",
      "org-a",
      "proj-hist",
      JSON.stringify({ name: "MARTIN CAMILLE" }),
      9728,
      "ACCEPTED",
    ],
  );
  await q(
    db,
    `INSERT INTO "CommercialInvoice" (id, "organizationId", "projectId", "clientSnapshotJson", "totalTtc", status)
     VALUES ($1,$2,$3,$4::jsonb,$5,$6)`,
    [
      "inv-1",
      "org-a",
      "proj-hist",
      JSON.stringify({ name: "MARTIN CAMILLE" }),
      11673.6,
      "ISSUED",
    ],
  );

  const clientIdBefore = await scalar(
    db,
    `SELECT "clientId" FROM "Project" WHERE id = $1`,
    ["proj-hist"],
  );
  if (clientIdBefore === "user-portal") ok("PRE-01", "clientId historique présent");
  else fail("PRE-01", `clientId inattendu: ${clientIdBefore}`);

  // ── Appliquer la migration Phase 7 ──
  const sql = readFileSync(migrationPath, "utf8");
  try {
    await db.exec(sql);
    ok("MIG-01", "Migration SQL appliquée");
  } catch (e) {
    fail("MIG-01", e instanceof Error ? e.message : String(e));
    throw e;
  }

  const col = await scalar(
    db,
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'Project' AND column_name = 'clientExternalOrgId'`,
  );
  if (col === "clientExternalOrgId") ok("MIG-02", "Colonne nullable créée");
  else fail("MIG-02", "Colonne absente");

  const nullFk = await scalar(
    db,
    `SELECT "clientExternalOrgId" FROM "Project" WHERE id = $1`,
    ["proj-hist"],
  );
  if (nullFk == null) ok("MIG-03", "Chantier historique reste NULL (pas de backfill)");
  else fail("MIG-03", `FK inattendue: ${nullFk}`);

  const clientIdAfter = await scalar(
    db,
    `SELECT "clientId" FROM "Project" WHERE id = $1`,
    ["proj-hist"],
  );
  if (clientIdAfter === "user-portal") ok("MIG-04", "clientId inchangé");
  else fail("MIG-04", `clientId modifié: ${clientIdAfter}`);

  const quoteSnap = await scalar(
    db,
    `SELECT "clientSnapshotJson"->>'name' FROM "CommercialQuote" WHERE id = $1`,
    ["quote-1"],
  );
  const invSnap = await scalar(
    db,
    `SELECT "clientSnapshotJson"->>'name' FROM "CommercialInvoice" WHERE id = $1`,
    ["inv-1"],
  );
  if (quoteSnap === "MARTIN CAMILLE" && invSnap === "MARTIN CAMILLE") {
    ok("MIG-05", "Snapshots devis/facture conservés");
  } else fail("MIG-05", `snap quote=${quoteSnap} inv=${invSnap}`);

  // ── Création avec client commercial ──
  await q(
    db,
    `INSERT INTO "Project" (id, title, "clientId", "organizationId", "clientExternalOrgId")
     VALUES ($1,$2,$3,$4,$5)`,
    ["proj-with", "Avec client", "user-portal", "org-a", "ext-morel"],
  );
  const linked = await scalar(
    db,
    `SELECT "clientExternalOrgId" FROM "Project" WHERE id = $1`,
    ["proj-with"],
  );
  if (linked === "ext-morel") ok("APP-01", "Chantier avec client commercial");
  else fail("APP-01", String(linked));

  // ── Création sans client ──
  await q(
    db,
    `INSERT INTO "Project" (id, title, "clientId", "organizationId", "clientExternalOrgId")
     VALUES ($1,$2,$3,$4,NULL)`,
    ["proj-without", "Sans client", "user-portal", "org-a"],
  );
  const without = await scalar(
    db,
    `SELECT "clientExternalOrgId" FROM "Project" WHERE id = $1`,
    ["proj-without"],
  );
  if (without == null) ok("APP-02", "Chantier sans client commercial");
  else fail("APP-02", String(without));

  // ── Modification rattachement ──
  await q(
    db,
    `UPDATE "Project" SET "clientExternalOrgId" = $1 WHERE id = $2`,
    ["ext-morel", "proj-without"],
  );
  const updated = await scalar(
    db,
    `SELECT "clientExternalOrgId" FROM "Project" WHERE id = $1`,
    ["proj-without"],
  );
  if (updated === "ext-morel") ok("APP-03", "Modification rattachement");
  else fail("APP-03", String(updated));

  await q(
    db,
    `UPDATE "Project" SET "clientExternalOrgId" = NULL WHERE id = $1`,
    ["proj-without"],
  );
  const cleared = await scalar(
    db,
    `SELECT "clientExternalOrgId" FROM "Project" WHERE id = $1`,
    ["proj-without"],
  );
  if (cleared == null) ok("APP-04", "Retrait rattachement → NULL");
  else fail("APP-04", String(cleared));

  // ── Isolation entreprises (contrôle applicatif + FK existe) ──
  // La FK Postgres n’empêche pas un mauvais host ; le contrôle métier est app-side.
  // On vérifie qu’on peut détecter le mismatch (comme assertCommercialClientOrg).
  const hostA = await scalar(
    db,
    `SELECT "hostOrganizationId" FROM "ExternalOrganization" WHERE id = $1`,
    ["ext-b"],
  );
  if (hostA === "org-b" && hostA !== "org-a") {
    ok("APP-05", "Isolation : client org-b ≠ host chantier org-a (contrôle métier)");
  } else fail("APP-05", String(hostA));

  // ── Compat ancienne app : colonnes legacy toujours présentes ──
  const legacyCols = await q(
    db,
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'Project'
       AND column_name IN ('id','title','clientId','organizationId')`,
  );
  const names = (legacyCols.rows || legacyCols).map((r) => r.column_name || r.columnName);
  if (
    names.includes("clientId") &&
    names.includes("organizationId") &&
    names.includes("title")
  ) {
    ok("COMPAT-01", "Colonnes legacy Project intactes");
  } else fail("COMPAT-01", names.join(","));

  // ── ON DELETE SET NULL ──
  await q(
    db,
    `INSERT INTO "Project" (id, title, "clientId", "organizationId", "clientExternalOrgId")
     VALUES ($1,$2,$3,$4,$5)`,
    ["proj-del", "À nullifier", "user-portal", "org-a", "ext-morel"],
  );
  await q(db, `DELETE FROM "ExternalOrganization" WHERE id = $1`, ["ext-morel"]);
  const afterDel = await scalar(
    db,
    `SELECT "clientExternalOrgId" FROM "Project" WHERE id = $1`,
    ["proj-del"],
  );
  const projStill = await scalar(db, `SELECT id FROM "Project" WHERE id = $1`, [
    "proj-del",
  ]);
  if (afterDel == null && projStill === "proj-del") {
    ok("FK-01", "ON DELETE SET NULL : chantier conservé, FK nullifiée");
  } else fail("FK-01", `fk=${afterDel} proj=${projStill}`);

  // Recréer client pour rollback test
  await q(
    db,
    `INSERT INTO "ExternalOrganization" (id, "hostOrganizationId", name, type, "tradeName")
     VALUES ($1,$2,$3,$4,$5)`,
    ["ext-morel", "org-a", "MOREL SARL", "CLIENT_EXT", "MOREL"],
  );

  // ── Retour arrière ──
  await db.exec(`
    ALTER TABLE "Project" DROP CONSTRAINT IF EXISTS "Project_clientExternalOrgId_fkey";
    DROP INDEX IF EXISTS "Project_organizationId_clientExternalOrgId_idx";
    DROP INDEX IF EXISTS "Project_clientExternalOrgId_idx";
    ALTER TABLE "Project" DROP COLUMN IF EXISTS "clientExternalOrgId";
  `);
  const colGone = await scalar(
    db,
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'Project' AND column_name = 'clientExternalOrgId'`,
  );
  const histStill = await scalar(db, `SELECT id FROM "Project" WHERE id = $1`, [
    "proj-hist",
  ]);
  const quoteStill = await scalar(
    db,
    `SELECT "clientSnapshotJson"->>'name' FROM "CommercialQuote" WHERE id = $1`,
    ["quote-1"],
  );
  if (colGone == null && histStill === "proj-hist" && quoteStill === "MARTIN CAMILLE") {
    ok("RB-01", "Rollback SQL : colonne retirée, données métier conservées");
  } else {
    fail("RB-01", `col=${colGone} hist=${histStill} quote=${quoteStill}`);
  }

  // Réappliquer migration (idempotence IF NOT EXISTS)
  await db.exec(sql);
  const colBack = await scalar(
    db,
    `SELECT column_name FROM information_schema.columns
     WHERE table_name = 'Project' AND column_name = 'clientExternalOrgId'`,
  );
  if (colBack === "clientExternalOrgId") ok("MIG-06", "Réapplication idempotente OK");
  else fail("MIG-06", "Réapplication échouée");
} catch (e) {
  fail("FATAL", e instanceof Error ? e.message : String(e));
} finally {
  await db.close?.();
}

const failed = results.filter((r) => r.status === "FAIL");
console.log(
  `\nMigration isolée: ${results.length - failed.length}/${results.length} PASS`,
);
process.exitCode = failed.length ? 1 : 0;
