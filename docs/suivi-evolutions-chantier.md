# BeWork | Suivi des évolutions du parcours chantier

Journal durable de la mission « continuité chantier » (visite → clôture).  
À mettre à jour après chaque phase validée. Source métier : `docs/parcours-chantier.md`. Règle permanente : `.cursor/rules/bework-chantier.mdc`.

**Hors versionnement Git** : rapports nominatifs de démo (`AUDIT-MOREL.md`, CSV nominatif, dossier temporaire `Kit-BeWork` hors dépôt).

---

## Cadre de mission (rappel)

Objectif : faire de BeWork une plateforme de conduite de travaux pour tous corps d’état, avec traçabilité, réutilisation intelligente des données et isolation stricte entre chantiers.

**Autorisé Phase 4** : code local strictement P0.1 + P0.4, tests, documentation.  
**Interdit sans validation explicite** : schéma Prisma, migrations, écriture production, MOREL, P0.2, redesign, déploiement Railway, push Git.

---

## Phases de la mission

| Phase | Contenu | Statut | Notes |
|------|---------|--------|-------|
| **1** | Installation mémoire permanente (règle + référentiel + ce journal) | **Validée** | 13 déc. 2026 |
| **2** | Audit technique architecture + docs (architecture / audit / plan) | **Validée** | 13 déc. 2026 |
| **3** | Cartographie 31 étapes + inventaire + identité + propagation | **Validée** | 13 déc. 2026 — SQL live reporté |
| **4** | Corrections code P0.1 + P0.4 (intégrité IDs / patches) | **Validée** (sous réserve contrôles) | `docs/phase-4-integrite-chantier.md` |
| **5** | Identité chantier P0.2 + finalisation P0 + diag PG | **Livrée sur `main` (`b2180493`) — recette UI à faire** | `docs/phase-5-identite-chantier.md` · protocole `docs/phase-5-recette-fonctionnelle.md` |
| **6** | Inventaire SQL P0.3 (MCP readonly) | **Inventaire livré — pas de mutation** | `docs/phase-6-inventaire-integrite-p0-3.md` + plan rattachement + architecture identité |
| **7** | Identité client Option B + suggestions orphelines | **Livrée locale — à valider avant prod** | `docs/phase-7-identite-client-option-b.md` · migration SQL **non appliquée** |
| **7.1** | Stabilisation TS / Prisma / build + protocole déploiement | **Contrôles locaux OK — NO GO deploy** | `docs/phase-7-1-stabilisation-technique.md` |
| **7.2** | Commit local + migration isolée PGlite + pré-prod | **Commit local — NO GO prod** | `docs/phase-7-2-preproduction.md` · migration isolée 15/15 |
| **7.3** | Mise en production | **INTERROMPU — NO GO** | `docs/phase-7-3-mise-en-production.md` · backup non prouvable |
| **8+** | Vagues P1–P4 | Bloqué | Après déblocage 7.3 (backup + migration + push) |
| **9** | Intégrité métier transversale | **Livrée locale — pas de prod** | `docs/phase-9-integrite-metier-transversale.md` · règle `bework-evolution-continue.mdc` |
| **9.1** | Consolidation, recette isolée et sécurisation | **Candidate locale — pas de prod** | Recette navigateur isolée · APPLY réparation isolée · TypeScript et build locaux |

---

## Décisions enregistrées

| Date | Décision |
|------|----------|
| 2026-12-13 | Coexistence des règles `bework-conducteur-travaux.mdc` (terrain/litiges) et `bework-chantier.mdc` (continuité parcours) — les deux en `alwaysApply: true`. |
| 2026-12-13 | Pas d’`AGENTS.md` dans le dépôt : aucune création pour l’instant. |
| 2026-12-13 | Données nominatives de démo et kit temporaire non versionnés dans le dépôt. |
| 2026-12-13 | Travail séquentiel par phases ; pas d’agents parallèles pour cette mission. |
| 2026-12-13 | Phase 1 validée par le client. |
| 2026-12-13 | Phase 2 : documentation seule ; aucun code / Prisma / data / deploy / push. |
| 2026-12-13 | Base Postgres injoignable durant Phase 2 (timeout pooler) — inventaire SQL MOREL reporté. |
| 2026-12-13 | Phase 2 validée par le client. |
| 2026-12-13 | Phase 3 : auth pooler invalide — inventaire SQL non exécuté ; pas de contournement sécurité. |
| 2026-12-14 | Audit global après Phase 5 validé par le client comme base de reprise ; plan P0→P4 conservé. |
| 2026-12-14 | Vague 0 + Phase 6 P0.3 : inventaire SQL via Supabase MCP (Prisma local toujours AUTH_FAILED) ; aucun write/migration/deploy/commit. |
| 2026-12-14 | Phase 5 **non** déclarée validée fonctionnellement — protocole de recette publié, exécution UI à charge client. |
| 2026-12-14 | Phase 7 Option B retenue : `Project.clientExternalOrgId` ; code + tests locaux ; migration préparée non appliquée ; aucun write prod. |
| 2026-12-14 | Phase 7.1 : tsc PASS (heap 4096), prisma validate/generate PASS, next build PASS local, tests 55/55 ; migration live BLOQUÉE ; **NO GO** deploy. |
| 2026-12-14 | Phase 7.2 : commit local `b043b9b3` ; migration isolée PGlite 15/15 ; backup Supabase **non vérifié** via MCP ; **aucun** push / deploy / migration prod. |
| 2026-12-14 | Phase 7.3 **stoppée** : sauvegarde exploitable non confirmable (plan free, pas d’API backup MCP) ; migration/push/Railway **non** exécutés. |

---

## Journal

### 2026-12-13 — Phase 1

- Kit lu : `DEMARRER.md`, `AUDIT-MOREL.md`, `.cursor/rules/bework-chantier.mdc`, `docs/parcours-chantier.md`, `Controle-32-postes.csv`.
- Tentative précédente interrompue (appels parallèles / MCP / shell abortés) : **aucun** fichier mémoire n’avait été créé.
- Installé : `.cursor/rules/bework-chantier.mdc`, `docs/parcours-chantier.md`, `docs/suivi-evolutions-chantier.md`.
- Aucune modification code / données / migration / déploiement.
- **Validée** par le client.

### 2026-12-13 — Phase 2

- Relu : `bework-chantier.mdc`, `bework-conducteur-travaux.mdc`, `parcours-chantier.md`, ce journal, `AUDIT-MOREL.md`.
- Analysé : schéma Prisma (Project, SiteVisit, Prep*, CommercialQuote*, Supply, FollowUp, Budget, Pilotage…), pipeline `bework-patch`, résolution visite (`preparation-inputs.ts`), readiness planning, supply summary.
- Créé :
  - `docs/architecture-metier-chantier.md`
  - `docs/audit-technique-parcours-chantier.md`
  - `docs/plan-correction-parcours-chantier.md`
- Limite : pas de SQL live MOREL (DB timeout) ; s’appuie sur audit UI + snapshot local 32 postes.

**Validée** par le client.

### 2026-12-13 — Phase 3

- Créé :
  - `docs/matrice-metier-31-etapes.md`
  - `docs/matrice-propagation-modifications.md`
  - `docs/diagnostic-identite-chantier.md`
  - `docs/inventaire-donnees-chantier.md` (anonymisé)
- Mis à jour : `docs/plan-correction-parcours-chantier.md`, ce journal.
- Inventaire SQL live : **échoué** (credentials pooler invalides).
- Aucune modification code / schéma / data / deploy / push.

**Validée** par le client (sous réserve vérifications SQL ultérieures).

### 2026-12-13 — Phase 4 (P0.1 + P0.4)

- Code : `resolveProjectVisit` ID-only ; `suggestOrphanVisitsForProject` ; gardes `project-binding` ; durcissement `validate-context` / `commit-universal` / `analyze`.
- Tests : `phase4-integrity-p0.test.ts` — **15/15 PASS** (données fictives).
- Doc : `docs/phase-4-integrite-chantier.md` + maj plan / architecture / journal.
- Aucune écriture prod, pas de Prisma, pas de push / deploy.
- **Validée** par le client (sous réserve contrôles complémentaires / avant prod).

### 2026-12-13 — Phase 5

- Finalisation `allowedTargetIds` (analyze + commit), garde `commercialQuoteId`.
- Diagnostic Postgres : **AUTH_FAILED** (pooler) — P0.3 non exécuté ; procédure manuelle documentée sans secrets.
- Carte d’identité + cohérence + panneau UI + rattachement orphelines confirmé.
- Garde identité ChatGPT dans les contextes.
- Tests : phase4 15/15 + phase5 19/19 PASS.
- Doc : `docs/phase-5-identite-chantier.md`.
- Aucune écriture prod, pas de Prisma/migration, pas de push/deploy.

**En attente de validation fonctionnelle client** (recette UI) — code déjà sur `origin/main`.

### 2026-12-14 — Audit global + Vague 0 + Phase 6 (P0.3)

- Relu / validé côté client : `docs/audit-global-bework-apres-phase-5.md`.
- Vague 0 : diagnostic Postgres (conflit `.env` / `.env.local` sur `DATABASE_URL` ; AUTH_FAILED persistant) ; déploiement Git = `b2180493` ; Railway **non observable**.
- Phase 6 P0.3 via MCP : inventaire relations + orphelins 8 visites / 7 devis ; plan de rattachement classes A–E ; architecture identité client (INTERNAL systémique).
- Créé :
  - `docs/phase-6-inventaire-integrite-p0-3.md`
  - `docs/phase-6-plan-rattachement-historique.md`
  - `docs/phase-6-architecture-identite-client.md`
  - `docs/phase-5-recette-fonctionnelle.md`
- **Aucune** écriture prod, migration, rattachement auto, rotation secrets, deploy, commit, push, ni modif applicative.
- Phase 5 : **toujours non validée fonctionnellement** tant que la recette UI n’est pas exécutée.

### 2026-12-14 — Phase 7 (Option B identité client)

- Diagnostic anomalies MOREL (identité URBAN vs alerte manquante, suggestions croisées, fiche suivi mal intitulée sur bon `projectId`).
- Schéma + migration SQL préparés (`clientExternalOrgId`) — **non appliqués**.
- Source commune `resolveCommercialClient` ; scoring orphelins renforcé ; UI liaison client ; tests 15 + non-régression 34.
- Doc : `docs/phase-7-identite-client-option-b.md`.
- **Aucune** écriture prod, backfill, commit, push, déploiement.

### 2026-12-14 — Phase 7.1 (stabilisation technique)

- Cause OOM `tsc` : heap défaut ≈ 2,2 Go + Mac 8 Go sous pression ; corrigé avec heap 4096 + `include` recentré `src/**`.
- `prisma validate` / `generate` PASS ; build Next local PASS (≈ 230 s, heap 4096).
- Tests 15+19+21 PASS ; migration SQL non testée (DB injoignable).
- Doc : `docs/phase-7-1-stabilisation-technique.md` — **NO GO** déploiement.
- Aucun commit / push / migration partagée / prod.

---

## Checklist avant toute correction future

1. Relire `docs/parcours-chantier.md` et cette fiche.
2. Identifier les modules impactés (métré, devis, planning, supply, suivi, facturation…).
3. Préserver les mécanismes déjà cohérents.
4. Tests fictifs + second chantier distinct.
5. Mettre à jour ce journal et la doc concernée.
6. Attendre validation humaine avant commit / push / prod.

### 2026-12-30 — Phase 9 (locale)

- Audit MOREL/MARTIN validé. Branche `phase-9-integrite-metier-transversale`.
- Service d’intégrité, imports sans réutilisation silencieuse, indicateurs planning/hypothèses/supply, journal sensible.
- Scripts dry-run uniquement. Aucune écriture production, aucun déploiement.
- Règle permanente : `.cursor/rules/bework-evolution-continue.mdc`.

### 2026-12-30 — Phase 9.1 (locale)

- Écart 19 vs 6 : 19 = base production entière ; 6 = organisation URBAN. 0 archive. Aucune disparition.
- Identités Option B des 6 chantiers URBAN : proposition seulement, `clientExternalOrgId` production toujours nul.
- Imports ChatGPT idempotents ; création vs modification sans `projectId` distinguées ; incompatibilité majeure non contournable.
- Recette navigateur sur restauration isolée. Réparation MOREL/MARTIN APPLY / UNDO / rollback simulé uniquement en isolé.
- TypeScript PASS (heap 2048). Build local PASS (heap 3072). Aucune écriture production, aucun déploiement.
