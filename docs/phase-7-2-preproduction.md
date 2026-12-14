# BeWork — Phase 7.2 — Sécurisation du code et validation de la migration

**Date** : 14 décembre 2026  
**Statut** : commit local réalisé — **NO GO production** (attente validation + backup vérifié + push)  
**Interdits respectés** : aucun push, aucune migration prod, aucune modification Supabase prod, aucun déploiement Railway.

---

## 1. Commit local

| Élément | Valeur |
|---|---|
| Branche | `main` |
| SHA fonctionnel | `b043b9b3a661c88b8500ddb58e727dac7e79d154` |
| SHA HEAD (docs SHA) | `bf10d65b` (message docs Phase 7.2) |
| Message principal | Phase 6–7.2 : identité client Option B, migration isolée, stabilisation TS |

### Inclus

- Code applicatif identité / suggestions / UI client commercial  
- `prisma/schema.prisma` + `prisma/migrations/add-project-client-external-org-v1.sql`  
- Tests Phase 7 + script migration isolée PGlite  
- Docs Phases 5-recette, 6, 7, 7.1, 7.2, audit global, journal, plan  
- `tsconfig.json`, scripts npm Mac 8 Go (`typecheck`, `typecheck:mac`, `build:mac`)

### Exclus volontairement

- `docs/DEPLOI-RAILWAY.md` (suppression locale hors scope — **non commitée**)  
- `.env*`, secrets, `.env.railway`  
- `tmp/`, `.tmp/`, logs, `.next/`  
- Audits racine `BEWORK_*.md`, assets marketing, scripts Railway hors phase  

Les autres modifications non liées restent dans le working tree.

---

## 2. Configuration mémoire pérenne (Mac 8 Go)

| Script | Heap | Usage |
|---|---|---|
| `npm run typecheck` / `typecheck:mac` | **4096 Mo** | Contrôle TS local |
| `npm run typecheck:diag` | **4096 Mo** | Diagnostics étendus |
| `npm run build:mac` | **4096 Mo** | Build Next local |
| `npm run build` (Railway) | **8192 Mo** (`BEWORK_BUILD_HEAP_MB`) | **Inchangé** — Metal |

---

## 3. Test de migration isolée

| Contexte | Détail |
|---|---|
| Moteur | **PGlite** (PostgreSQL WASM) dans `/tmp/bework-pglite-mig` — gratuit, hors cloud |
| Docker / Homebrew Postgres | **Absents** sur la machine |
| Données | 100 % fictives |
| Script | `scripts/test-phase7-migration-isolated.mjs` |
| Commande | `npm run test:phase7-migration-isolated` |
| Résultat | **15/15 PASS** |

Couverture : application migration · pas de backfill · `clientId` intact · snapshots devis/facture · CRUD rattachement · isolation org (contrôle métier) · `ON DELETE SET NULL` · rollback SQL · réapplication idempotente.

### Historique migrations

- Dépôt local : ~123 scripts SQL custom sous `prisma/migrations/` + nouveau `add-project-client-external-org-v1.sql` (**pas** encore dans l’historique Supabase).  
- Supabase MCP `list_migrations` : dernière connue `add_catalog_materiaux_v1` (20261009…) — **pas** de migration `clientExternalOrg` Project → **non appliquée en prod**.

---

## 4. Sauvegardes Supabase

| Contrôle | Résultat |
|---|---|
| Projet | `plateforme` (`jaxgjtryrnlyelniisrf`) — `ACTIVE_HEALTHY`, eu-west-1, Postgres 17 |
| Liste des backups / date PITR via MCP | **Non disponible** — aucun outil MCP « list backups » exposé |
| Affirmation « une sauvegarde existe » | **Non** — non vérifiable avec les outils actuels |
| Procédure avant prod | Créer / vérifier un backup manuel ou PITR dans le **dashboard Supabase** (Database → Backups) **avant** migration |

`restore_project` MCP = restauration projet **pausé**, pas un point-in-time backup SQL.

---

## 5. Protocole de déploiement (commandes — **ne pas exécuter** sans validation)

```bash
# A. Prérequis
# - Backup Supabase vérifié dans le dashboard (date notée)
# - Staging ou fenêtre de maintenance définie

# B. Migration staging / prod (après backup) — SQL manuel
# psql "$DATABASE_URL_STAGING" -v ON_ERROR_STOP=1 \
#   -f prisma/migrations/add-project-client-external-org-v1.sql

# C. Contrôle schéma
# SELECT column_name, is_nullable FROM information_schema.columns
#   WHERE table_name='Project' AND column_name='clientExternalOrgId';
# -- attendu : clientExternalOrgId | YES

# D. Push GitHub (après validation humaine)
# git push -u origin HEAD

# E. Railway : build auto (prisma generate + next build heap 8192)
# Vérifier commit déployé :
# npx --yes @railway/cli deployments --service plateforme
# # ou logs : npm run deploy:logs

# F. Recette smoke (prod)
# 1. Chantier sans FK → « Client à renseigner »
# 2. Lien client commercial manuel
# 3. Suggestions orphelines sans croisement T3/maison
# 4. Snapshot devis accepté intact
# 5. Création avec / sans client commercial

# G. Retour arrière
# - Rollback déploiement Railway vers SHA précédent (colonne nullable inoffensive)
# - Rollback SQL (si nécessaire, après backup) :
#   ALTER TABLE "Project" DROP CONSTRAINT IF EXISTS "Project_clientExternalOrgId_fkey";
#   DROP INDEX IF EXISTS "Project_organizationId_clientExternalOrgId_idx";
#   DROP INDEX IF EXISTS "Project_clientExternalOrgId_idx";
#   ALTER TABLE "Project" DROP COLUMN IF EXISTS "clientExternalOrgId";
```

**Ordre critique** : backup vérifié → migration SQL → déploiement code qui écrit la FK.

---

## 6. Tableau GO / NO GO

| Critère | Statut |
|---|---|
| Commit local Phases 6–7.2 | **FAIT** (SHA ci-dessous / après commit) |
| Tests migration isolée | **15/15 PASS** |
| Sauvegarde Supabase vérifiée | **NON VÉRIFIÉE** (outil manquant) |
| Push | Non effectué |
| Migration prod | Non effectuée |
| Déploiement Railway | Non effectué |
| **Aptitude production** | **NO GO** |

### Blocages restants

1. Validation humaine du commit + autorisation de push.  
2. Preuve de sauvegarde Supabase (dashboard).  
3. Exécution migration sur staging puis prod.  
4. Recette post-déploiement.

---

## 7. SHA du commit

À renseigner immédiatement après le commit :

```
COMMIT_SHA=b043b9b3a661c88b8500ddb58e727dac7e79d154
```
