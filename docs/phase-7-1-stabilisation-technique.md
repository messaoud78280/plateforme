# BeWork — Phase 7.1 — Stabilisation technique et préparation au déploiement

**Date** : 14 décembre 2026  
**Statut** : contrôles locaux terminés — **NO GO déploiement** sans validation finale + migration staging  
**Interdits respectés** : aucune prod, aucune migration partagée, aucun secret, aucun commit / push / déploiement, aucun rattachement historique.

---

## 1. Diagnostic mémoire

| Mesure | Valeur |
|---|---|
| Mémoire physique Mac | **8 GiB** (`memory_pressure`) |
| Pages libres (instantané) | ≈ **0,1 GiB** — pression élevée, compressor actif |
| Heap Node par défaut | **≈ 2240 Mo** |
| Heap testé Phase 7.1 | **4096 Mo** (`NODE_OPTIONS=--max-old-space-size=4096`) |
| 6144 / 8192 sur ce Mac | **Non recommandés** (dépassent ~½ à la totalité de la RAM utile) |
| Node.js | **v24.12.0** |
| TypeScript | **5.9.3** |
| Prisma | **5.22.0** |
| Disque | 228 GiB volume, **≈ 45 GiB libres** (77 % utilisés) |
| Taille dépôt (workspace) | **≈ 1,1 Go** (`node_modules` 830 Mo, `src` 21 Mo, `prisma` 2,6 Mo, `tmp` 81 Mo) |
| Fichiers TS/TSX (hors node_modules) | **≈ 2586** ; sous `src` ≈ **2257** |
| Client Prisma généré | **≈ 43 Mo** (`node_modules/.prisma`) |
| Artefact `.next` après build | **≈ 1,7 Go** |

### Cause de l’OOM initial `tsc --noEmit`

1. Heap défaut ≈ 2,2 Go insuffisant pour ~3 000 fichiers + types Prisma massifs.  
2. Première tentative a aussi coïncidé avec une pression mémoire machine extrême.  
3. `include: **/*` élargi (corrigé) pouvait tirer des chemins hors application.

Mémoire `tsc` réussie (diagnostics) : **≈ 2 413 Mo** (`Memory used: 2413018K`), durée ≈ **35 s**.

### Environnements

| Environnement | Mémoire | Impact |
|---|---|---|
| **Cursor / agent** | Partage la RAM du Mac 8 Go ; sandboxes + outils concurrent | OOM plus probable si plusieurs jobs lourds |
| **MacBook 8 Go** | Limite réelle locale | Capper heap à **4096 Mo** ; éviter 8192 |
| **Railway** | Script prod `BEWORK_BUILD_HEAP_MB` défaut **8192** (`scripts/build-production.sh`) | Adapté Metal ; **ne pas** calquer ce plafond sur le Mac |

---

## 2. TypeScript rétabli

### Actions

- `NODE_OPTIONS=--max-old-space-size=4096`  
- Scripts npm : `typecheck`, `typecheck:diag`  
- `tsconfig.json` : `include` recentré sur `src/**` + types Next ; exclusion `.tmp` (déjà `tmp` / `scripts` / `prisma`) — **sans** retirer de code applicatif  
- `prisma generate` **avant** `tsc` (sinon types `clientExternalOrg*` absents → faux négatifs)  
- Suppression `tsconfig.tsbuildinfo` stale si besoin  

### Résultat

| Contrôle | Statut |
|---|---|
| `tsc --noEmit` (4096 Mo) | **PASS** (0 erreur) |
| `--extendedDiagnostics` | **PASS** — Files 3018, Check ≈ 25 s, Memory ≈ 2,4 Go |

Aucune désactivation de vérifications, pas de `ignoreBuildErrors`, pas de `any` généralisés.

---

## 3. Prisma

| Contrôle | Statut | Notes |
|---|---|---|
| `prisma validate` | **PASS** | Schéma valide |
| `prisma generate` | **PASS** | Client régénéré avec `Project.clientExternalOrg*` |
| Relations / index Option B | **PASS** (revue schéma) | `onDelete: SetNull` ; index `clientExternalOrgId` + `(organizationId, clientExternalOrgId)` |
| Isolation entreprises | **PASS** (code) | `assertCommercialClientOrg` vérifie `hostOrganizationId` |
| Migration testée sur base isolée | **BLOQUÉ** | Postgres local / Supabase injoignable (`P1001` / DNS) — **pas** de tentative prod |

### Revue migration `prisma/migrations/add-project-client-external-org-v1.sql`

| Critère | Confirmé |
|---|---|
| N’ajoute que colonne nullable | Oui (`ADD COLUMN IF NOT EXISTS`) |
| Ne supprime aucune colonne / donnée | Oui |
| Ne modifie pas `clientId` | Oui |
| Aucun backfill | Oui |
| FK `ON DELETE SET NULL` | Oui — suppression ExternalOrg → FK chantier nullifiée, pas cascade chantier |
| Devis / factures historiques | Intactes (autres tables / snapshots) |
| Compatibilité app précédente | Oui tant que l’ancienne app **ignore** la colonne ; **ordre** : migration DB **avant** (ou avec) code qui **écrit** la FK |

---

## 4. Build Next.js

| Contrôle | Statut |
|---|---|
| `BEWORK_BUILD_HEAP_MB=4096 bash scripts/build-production.sh` | **PASS** (exit 0) |
| Compilation webpack | ✓ Compiled successfully ≈ 2,7 min |
| Génération pages | 395/395 OK |
| Durée totale | **≈ 230 s** (`real`) |
| Dépendance DB au build | Des `prisma:error` pendant SSG (DB injoignable) — **non bloquants** pour la fin du build |
| Publication | **Non** — artefact local `.next` uniquement |

Railway : le même script avec heap **8192** reste la cible prod ; le Mac 8 Go valide avec **4096**.

---

## 5. Tests

| Suite | Résultat |
|---|---|
| Phase 4 | **15/15 PASS** |
| Phase 5 | **19/19 PASS** |
| Phase 7 (+ 7.1) | **21/21 PASS** |
| `party-labels.test.ts` | OK |

**Total Phase 4+5+7 : 55/55** (base historique 49 + 6 scénarios 7.1 ajoutés : création avec/sans client, modification, snapshot après changement, org non-client, conservation lecture).

---

## 6. Protocole de mise en production (à exécuter **après** validation)

### 6.1 État Git (instantané Phase 7.1)

- Branche : `main` (alignée `origin/main` au départ des travaux)  
- HEAD connu : `b2180493` (Phase 5)  
- Nombreuses modifications **non commitées** (Phase 7 + 7.1 + docs + `tmp/`)  

### 6.2 Inventaire à commiter (cible) — **ne pas exécuter**

**Inclure**  
- `prisma/schema.prisma`  
- `prisma/migrations/add-project-client-external-org-v1.sql`  
- `src/lib/chantier/**` (identité, scoring, tests)  
- `src/components/chantier/**` (UI client)  
- `src/app/api/projets/**`, `src/app/api/commercial/clients/route.ts`  
- `src/lib/site-visits/create-project-from-visit.ts`  
- `tsconfig.json`, `package.json`  
- Docs `docs/phase-7*.md`, journal, plan  

**Exclure**  
- `.env*`, secrets, `.env.railway`  
- `tmp/`, `.tmp/`, logs build/tsc  
- Audits racine `BEWORK_*.md` non demandés  
- Assets marketing non liés si hors scope  

### 6.3 Sauvegarde base

1. Snapshot / backup Supabase (point-in-time ou dump) **avant** migration.  
2. Noter l’heure UTC et l’environnement.

### 6.4 Ordre migration / déploiement

1. Appliquer SQL Phase 7 sur **staging** (revue humaine).  
2. Déployer le code Phase 7 sur staging.  
3. Recette fonctionnelle (cf. Phase 7 §10).  
4. Backup prod.  
5. Migration SQL **prod** (ADD COLUMN nullable — courte).  
6. Déploiement code prod (push → Railway).  
7. Smoke tests.  

**Ne jamais** déployer le code qui **écrit** `clientExternalOrgId` **avant** la colonne en base.

### 6.5 Ce que Railway fait déjà au push

D’après `package.json` / scripts :

1. Build Nixpacks (`nixpacks.toml` : paquets LibreOffice)  
2. `npm run build` → `scripts/build-production.sh` → `prisma generate` + `next build` (heap 8192)  
3. `postbuild` : ping IndexNow (best-effort)  
4. Start : `scripts/start-production.sh` → `next start`  

**Aucune migration Prisma automatique** n’est déclenchée par ce script de build — la SQL Phase 7 reste **manuelle**.

### 6.6 Retour arrière

| Situation | Action |
|---|---|
| Code déployé, colonne présente, bug UI | Rollback déploiement Railway vers commit précédent (colonne nullable reste inoffensive) |
| Migration appliquée, besoin d’enlever la FK | `DROP CONSTRAINT` + `DROP INDEX` + `DROP COLUMN` (opération distincte, **jamais** improvisée en urgence sans backup) |
| Échec build Railway | Pas de cutover ; corriger localement |

### 6.7 Recette post-déploiement (smoke)

1. Liste chantiers : « Client à renseigner » si pas de FK.  
2. Lien client commercial manuel.  
3. Suggestions orphelines sans croisement T3/maison.  
4. Devis accepté : snapshot destinataire intact.  
5. Création chantier avec et sans client commercial.

---

## 7. Tableau final

| Contrôle | Résultat |
|---|---|
| TypeScript | **PASS** |
| Prisma validate | **PASS** |
| Prisma generate | **PASS** |
| Build Next.js | **PASS** (local, heap 4096) |
| Tests Phase 4 | **15/15 PASS** |
| Tests Phase 5 | **19/19 PASS** |
| Tests Phase 7 | **21/21 PASS** |
| Migration testée | **NON** (DB isolée indisponible) |
| Mémoire max `tsc` | **≈ 2,4 Go** |
| Mémoire heap build local | **4096 Mo** alloués ; build ≈ 230 s |
| Blocages restants | Migration non testée live ; DB locale injoignable ; commit non fait ; validation humaine |
| **Aptitude au déploiement** | **NO GO** |

### Lecture GO / NO GO

- **GO technique conditionnel** : compilation + generate + tests OK.  
- **NO GO déploiement** tant que : backup + migration staging validée + commit ciblé (sans secrets/`tmp`) + validation finale du client.

---

## 8. Fichiers touchés Phase 7.1

- `tsconfig.json` — include/exclude  
- `package.json` — `typecheck` / `typecheck:diag`  
- `src/lib/chantier/phase7-commercial-client-p0.test.ts` — scénarios 7.1  
- `docs/phase-7-1-stabilisation-technique.md` — ce rapport  
- Artefacts locaux non versionnés : `tmp/tsc-phase71*.log`, `tmp/build-phase71.log`, `.next/`

---

**Attendre validation finale avant commit, push, migration partagée ou production.**
