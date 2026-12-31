# BEWORK — AUDIT ARCHITECTURE VERSIONING / CURRENT / RÉVISION DOSSIER

> **Nature** : audit technique lecture seule du code source + validation conceptuelle C-01 (SELECT).  
> **Date** : 2026-10-03  
> **Interdit** : modification code, migration, seed, backfill, commit, déploiement, écriture prod, régénération.

---

## 1. Cartographie versioning actuelle

| Domaine | Modèle Prisma | Colonne(s) version | CURRENT | Archive | Fingerprint / base_version | Ancienne modifiable ? | Nouvelle version | Relations aval |
|---------|---------------|--------------------|---------|---------|----------------------------|----------------------|------------------|----------------|
| **VISITE** | `SiteVisit` (+ Measurement/Media) | **aucune** en DB | N/A (1 ligne) | statut métier | Empreinte SHA → uint48 (`visit-context-version.ts`) = `base_version` ChatGPT | oui in-place | recalcul empreinte | lien faible → Project / Quote |
| **MÉTRÉ** | `PrepStudy` | `version` Int (compteur) | ligne `archivedAt = null` | `archivedAt` | `study.version` dans fingerprint | oui sur étude active | `version + 1` à save/import/patch | transfer devis, `studyVersionAtGeneration` planning |
| **DEVIS** | `CommercialQuote` + `CommercialQuoteVersion` | `versionNumber` ; pointeur `currentVersionId` | **FK `currentVersionId`** | anciennes versions conservées (pas ARCHIVED) | `versionNumber` + `quoteVersionId` fingerprint | seulement si `lockState = DRAFT` | `newVersion()` copie sections/lignes | situations / PDF / `acceptedVersionId` |
| **PLANNING** | `PrepSchedulePlan` | `revisionNumber` + `revisionKind` + `status` | `status = CURRENT` (idéal) ; sinon rang helper | `status = ARCHIVED` | `revisionNumber` = `base_version` ; + `studyVersionAtGeneration` | CURRENT/INITIAL oui | replace → archive + nouveau CURRENT rev+1 | FollowUp `prepSchedulePlanId`, scope ref |
| **SUIVI** | `FollowUpSheet` | **aucune** compteur | status ≠ ARCHIVE | status ARCHIVE | empreinte title/status/notes/planId | oui | recalcul empreinte | agenda / attention |
| **NOTICE / CR** | `SiteDocument` | `versionNumber` (souvent **non bumpé**) | doc par id ; non ARCHIVED | `status = ARCHIVED` | empreinte contenu (`report-context-version`) | DRAFT oui | update contenu ≠ bump versionNumber | GED / ChatGPT import |
| **FACTURATION** | `CommercialInvoice*` / ProgressStatement | numéros / liens quote | N/A version dossier | — | — | selon statut | — | peut lire `acceptedVersionId \|\| currentVersionId` |

### Nature du versioning par domaine

| Domaine | Type réel |
|---------|-----------|
| Métré | **Entité unique versionnée in-place** (compteur monotone) |
| Devis | **Versions distinctes** + pointeur CURRENT explicite |
| Planning | **Documents distincts** (nouvelles lignes) + statut CURRENT/ARCHIVED |
| Visite / Suivi / Notice / CR | **Mutation in-place** + empreinte technique ChatGPT (pas d’historique métier versionné) |

---

## 2. Toutes les définitions de CURRENT trouvées

### Tableau CONCEPT × CODE

| # | CONCEPT | FICHIER | FONCTION / LIEU | RÈGLE ACTUELLE | RISQUE |
|---|---------|---------|-----------------|----------------|--------|
| 1 | Planning CURRENT (helper) | `resolve-workspace-entities.ts` | `resolveCurrentSchedulePlan` | rank status CURRENT > kind CURRENT > INITIAL > DRAFT ; puis `revisionNumber` max ; `createdAt` tie-break ; ignore ARCHIVED | Bonne règle UI ; **pas utilisée partout** |
| 2 | Planning CURRENT (scope UI) | idem | `resolveSchedulePlanForScope` | candidats scope/ref/study → `resolveCurrentSchedulePlan` ; ref seulement si non ARCHIVED | OK si candidats complets |
| 3 | Planning CURRENT (workspace global) | idem | `resolvePrepSchedulePlanForWorkspace` | d’abord plans `scopeId=null` du study, puis study, puis ref active, puis unique actif | Peut préférer un plan **global** au plan scopé |
| 4 | Planning via ProjectScope ref | `project-workspace.ts` (historique) / writes | `referenceSchedulePlanId` | Pointeur FK unique ; **écrit** à attach / replace ; **lu** comme baseline | Stale si non mis à jour (bug C-01 historique) |
| 5 | Planning findFirst createdAt | `global-prep-from-quote.ts`, `attachStudyToScope` | `findFirst({ orderBy: createdAt desc })` | Dernier créé non archivé / **sans filtre status** (attachStudy) | Peut pointer ARCHIVED ou INITIAL |
| 6 | Planning findFirst status desc | `planning-suivi.ts` | `resolveGlobalPlanForProject` | `status not ARCHIVED`, `orderBy status desc, createdAt desc` | Lexico status : `INITIAL` > `CURRENT` (`I`>`C`) → **peut préférer INITIAL** |
| 7 | Planning load-subgraph patch | `impact/load-subgraph.ts` | `findMany orderBy createdAt desc take 5` | Pas de filtre CURRENT ; `plans[0]` dans fingerprint | Fingerprint / impact sur plan non-CURRENT si `entity_id` absent |
| 8 | Planning context list | `build-project-context.ts` | `findMany orderBy revisionNumber desc` | Liste ; ne résout pas via helper | ChatGPT peut voir plusieurs plans |
| 9 | Devis CURRENT | `commercial/quotes.ts` | `currentVersionId` FK | Pointeur explicite mis à jour dans `newVersion()` | Solide |
| 10 | Devis accepté | `progress-statements.ts`, rentabilité | `acceptedVersionId ?? currentVersionId` | Snapshot contractuel ≠ current brouillon | Confusion « quelle version pilote » |
| 11 | Métré « courant » | `PrepStudy` | `archivedAt: null` | Une étude active ; `version` = compteur | Pas d’historique structurel |
| 12 | ChatGPT base_version Visit/FU/Doc | `*-context-version.ts` | empreinte SHA | Version technique stale, pas métier | Champs hors empreinte → stale silencieux |
| 13 | SiteDocument.versionNumber | schema + updates | souvent inchangé à l’édition | Fausse fraîcheur UI | Trompeur vs empreinte |
| 14 | Fingerprint patch | `fingerprint.ts` | `collectVersionSnapshot` | study.version, quoteVersion(+id), planRevision, studyVersionAtGeneration, empreintes | `subgraph.plans[0]` dépend ordre load |

### Nombre de mécanismes DISTINCTS

**14 stratégies** listées ci-dessus, regroupables en **6 familles** :

1. **Pointeur FK explicite** (`currentVersionId`, `reference*Id`)  
2. **Statut + rang** (`resolveCurrentSchedulePlan`)  
3. **orderBy createdAt / revisionNumber / status** (findFirst heuristique)  
4. **Compteur in-place** (`PrepStudy.version`)  
5. **Empreinte dérivée** (Visit / FollowUp / Report / Notice)  
6. **Pointeur contractuel alternatif** (`acceptedVersionId`)

---

## 3. Analyse ProjectScope references

### Schéma (preuve)

```prisma
/// Baselines de référence (optionnelles — un scope peut avoir N objets).
referenceStudyId         String?  @unique
referenceQuoteId         String?
referenceSchedulePlanId  String?  @unique
```

→ Le schéma les définit déjà comme **baselines optionnelles**, pas comme « unique CURRENT système ».

### Qui écrit

| Champ | Écriture | Quand |
|-------|----------|-------|
| `referenceStudyId` | `attachStudyToScope`, `attachSchedulePlanToScope` (si vide) | rattachement lot |
| `referenceQuoteId` | `attachQuoteToScope`, classify scopes, delete-quote → null | rattachement / classification |
| `referenceSchedulePlanId` | `attachSchedulePlanToScope` **si vide** ; `attachStudyToScope` (plan `createdAt desc` **sans filtre status**) ; **`commitPrepSchedule` replace** → updateMany vers nouveau plan | attach + régénération |

### Qui lit

| Lecteur | Usage |
|---------|-------|
| `project-workspace` buildScopeCards | candidats + affichage ; navigation via `resolveSchedulePlanForScope` (CURRENT prioritaire) |
| `resolvePrepSchedulePlanForWorkspace` | fallback si pas de CURRENT trouvé |
| `build-project-context` | expose refs dans snapshot |
| portfolio / site-visits service | métadonnées |
| `quote-chantier-nav` | scopes ayant ce devis en référence |

### Obligatoires ?

**Non** — tous nullable.

### Stale possible ?

**Oui** historiquement : ref pouvait rester sur ARCHIVED après régénération (avant updateMany dans `transfer.ts`).  
**C-01 actuel (lecture)** : ref alignée sur CURRENT (voir §15).

### Verdict justifié par le code

**ProjectScope.reference* = SECONDAIRES (baselines / préférences de lot).**

Justification :

1. Commentaire Prisma explicite « Baselines ».  
2. Navigation lot utilise désormais `resolveSchedulePlanForScope` → CURRENT gagne sur ref ARCHIVED.  
3. Un même devis peut être référence de plusieurs lots (`referenceQuoteId` non unique).  
4. `referenceStudyId` / `referenceSchedulePlanId` sont `@unique` (un objet = au plus un scope-référence) — utile comme pointeur de préférence, insuffisant comme moteur CURRENT multi-révisions.

Ils **ne doivent pas** être la source canonique CURRENT.  
Ils **peuvent** rester : « entrée préférée du lot » mise à jour à chaque création/remplacement réussi.

---

## 4. Cycle de vie Planning (exact)

```
commitPrepSchedule (sans replacePlanId)
  → create PrepSchedulePlan
       status=INITIAL, revisionKind=INITIAL, revisionNumber=1
       studyVersionAtGeneration = study.version
  → tasks / links / deps / events

commitPrepSchedule (avec replacePlanId)  [TX]
  → create nouveau plan (d’abord INITIAL à la création…)
  → archive prev (status=ARCHIVED)
  → archiveMany autres CURRENT/INITIAL du même study
  → update nouveau :
       status=CURRENT, revisionKind=CURRENT
       revisionNumber = prev.revisionNumber + 1
       scopeId hérité si possible
  → updateMany ProjectScope.referenceSchedulePlanId → nouveau id
  → event PLAN_REPLACED_FROM_METRE

Navigation workspace
  → charge tous les plans projet
  → resolveSchedulePlanForScope / resolveCurrentSchedulePlan
  → href /planning/{id}

Page planning
  → charge par planId URL (fidèle à l’id, même ARCHIVED si URL forcée)

Édition ChatGPT PLANNING
  → base_version = revisionNumber
  → commit incrémente revisionNumber (+ éventuellement studyVersionAtGeneration si sync dérivée)
```

### Faiblesse DB

- **Aucune contrainte d’unicité** « un seul CURRENT par (org, project, study) ».  
- Unicité seulement `(organizationId, idempotencyKey)`.  
- Historique C-01 : plusieurs CURRENT rev 2 ont coexisté avant archivage batch.

### Endroits pouvant retourner un ancien plan

1. URL directe `/planning/{oldId}`  
2. `referenceSchedulePlanId` stale (mitigé en résolution UI)  
3. `attachStudyToScope` : `findFirst createdAt desc` **sans exclure ARCHIVED**  
4. `resolveGlobalPlanForProject` : `orderBy status desc` (INITIAL avant CURRENT)  
5. `load-subgraph` / fingerprint : `plans[0]` par `createdAt`  
6. FollowUp.prepSchedulePlanId non mis à jour au replace  

---

## 5. Cycle de vie Métré

- **Une `PrepStudy` = une entité logique** ; pas une table d’historique de versions.  
- `version` s’incrémente à chaque enregistrement significatif (`preparation/service.ts`).  
- Soft-delete : `archivedAt`.  
- Références précises externes :
  - Planning : `studyVersionAtGeneration` (snapshot numérique)  
  - Devis : `PrepQuoteTransfer.studyVersion` + `PrepQuoteLink.quantityAtTransfer`  
- **Historique structurel non reconstructible** (pas de snapshot params/lines par version) — seulement compteur + journaux (`PrepImport`, `PrepChatgptPatch`, events).

---

## 6. Cycle de vie Devis (inspiration)

### Avantages du modèle devis

- Pointeur **`currentVersionId` explicite** (O(1), pas d’heuristique)  
- Versions immutables après émission (`lockState`)  
- `@@unique([quoteId, versionNumber])`  
- Snapshot accepté séparé (`acceptedVersionId` / PDF)  
- Rollback conceptuel = re-pointer CURRENT (si métier l’autorise)

### Inconvénients / non-transposable tel quel au planning

- Planning = graphe tâches/dépendances lourd → copier une version = coût élevé (déjà le modèle « nouveau plan »)  
- Planning a déjà des **lignes distinctes** + ARCHIVED (proche d’un versioning document)  
- Manque surtout : **pointeur CURRENT unique** + **contrainte d’unicité**, pas une copie aveugle de `CommercialQuoteVersion`

### Comparaison objective

| Critère | Devis | Planning |
|---------|-------|----------|
| Identité version | Version row | Plan row |
| CURRENT | FK | status string |
| Unicité CURRENT | 1 FK | **non garantie DB** |
| Historique | lignes par versionId | plans ARCHIVED |
| Stale amont | transfer.studyVersion | studyVersionAtGeneration |
| Complexité copie | moyenne | élevée (déjà gérée) |

**Recommandation** : s’inspirer du **pointeur explicite + unicité**, pas dupliquer le schéma Version du devis.

---

## 7. Visite / Suivi / Notice / CR

| Question | Visite | Suivi | Notice/CR |
|----------|--------|-------|-----------|
| Vraie version métier ? | Non | Non | Partielle (`versionNumber` peu fiable) |
| Fingerprint technique ? | Oui CTX-07 | Oui CTX-02C | Oui CTX-02D/E |
| Historique reconstructible ? | Non | Non | Non (sauf exports/GED) |
| Ancienne version consultable ? | Non | Non | Docs ARCHIVED / duplicates |
| Rollback ? | Non natif | Non | Non |
| Cohérence versionNumber ↔ contenu ? | N/A | N/A | **Non** (commentaire code explicite) |
| Impact révision globale dossier | Empreinte ou id+empreinte dans snapshot | idem | id + empreinte ou versionNumber si fiabilisé |

---

## 8. Problèmes exacts identifiés

1. **Plusieurs resolveurs CURRENT** non alignés (helper vs findFirst vs status desc).  
2. **Pas d’unicité DB** du CURRENT planning.  
3. **ProjectScope refs** écrites comme navigation mais conçues comme baselines ; stale possible.  
4. **INITIAL ≠ CURRENT** : première génération reste INITIAL jusqu’à replace — certains orderBy status peuvent le préférer.  
5. **Fingerprint planning** dépend de `plans[0]` non résolu via helper.  
6. **Métré** : compteur sans snapshot → révision dossier ne peut pas « rejouer » un état params/lines passé sans nouveau design.  
7. **Documents** : versionNumber trompeur.  
8. **FollowUp** peut rester lié à un plan archivé.  
9. **Scope/global** : `resolvePrepSchedulePlanForWorkspace` priorise `scopeId=null`.  
10. **acceptedVersionId vs currentVersionId** : deux « vérités » devis selon écran.

---

## 9. Architecture CURRENT proposée (sans code)

### Principe

```
resolveCurrentX({ orgId, projectId, scopeId?, logicalKey })
  1. filtre org + project (+ scope si scoped)
  2. exclure ARCHIVED / soft-deleted
  3. privilégier marqueur CURRENT explicite
  4. max(version|revisionNumber)
  5. createdAt tie-break uniquement
  6. JAMAIS fallback silencieux cross-scope
```

### Spécialisations

| Entité | Marqueur CURRENT proposé | Remarque |
|---------|--------------------------|----------|
| Planning | `status=CURRENT` (+ contrainte unique partielle plus tard) | Helper déjà proche |
| Devis | garder `currentVersionId` | ne pas casser |
| Métré | étude active `archivedAt=null` (+ `referenceStudyId` baseline) | compteur `version` reste |
| FollowUp / Visit / Doc | « current » = enregistrement actif non archivé ; empreinte pour stale ChatGPT | pas de faux versionNumber |

### ProjectScope

- **SECONDAIRE** : `preferredStudyId` / `preferredQuoteId` / `preferredPlanId` (noms futurs) = shortcuts  
- Mis à jour **dans la même TX** que création/remplacement CURRENT  
- Navigation : `resolveCurrent` d’abord ; preferred seulement s’il est encore actif et cohérent

### Politique « zéro ancienne version par erreur »

- Toute UI liste / carte / bouton Ouvrir passe par resolveCurrent*  
- URL deep-link ARCHIVED → bandeau « version historique » + CTA « ouvrir CURRENT »  
- Interdire findFirst createdAt sans filtre status pour navigation

---

## 10. Révision globale du dossier — 3 options

### OPTION A — `ProjectRevision` + `ProjectRevisionItem` (recommandée)

```
ProjectRevision
  id, organizationId, projectId, revisionNumber, label, createdAt, createdById, note

ProjectRevisionItem
  revisionId, module (VISIT|TAKEOFF|QUOTE|PLANNING|FOLLOW_UP|NOTICE|REPORT|…)
  entityType, entityId
  entityVersion (int | string | null)   -- study.version / quote.versionNumber / plan.revisionNumber / fingerprint
  scopeId nullable
  metaJson nullable
```

| Critère | Éval |
|---------|------|
| Avantages | Intégrité, audit, rollback sélectif, multi-tenant clair, items typés |
| Inconvénients | Migration + UI historique |
| Intégrité | FK possibles vers entities |
| Perf | lecture O(items) ; pointeur `Project.currentDossierRevisionId` optionnel |
| Migrations | **OUI** (plus tard) |
| Rollback | sélection revision N → navigation vers entityIds (sans destroy) |
| ChatGPT | dossier revision dans context + fingerprint |
| Simplicité UI | « Dossier R12 » lisible |

### OPTION B — Snapshot JSON versionné sur Project

| Critère | Éval |
|---------|------|
| Avantages | Rapide à prototyper |
| Inconvénients | Faible intégrité, JSON opaque, migrations soft quand même, rollback fragile |
| Perf | JSON gros |
| Audit | médiocre |

### OPTION C — Réutiliser structures existantes

Candidats : `BeworkUniversalPatch.versionsAfterJson`, events Prep*, snapshots devis.

| Critère | Éval |
|---------|------|
| Avantages | Zéro nouvelle table court terme |
| Inconvénients | Couverture partielle (pas visite/suivi), sémantique « patch » ≠ « révision dossier », pas d’UI historique unifiée |
| Verdict | **insuffisant** comme vérité dossier |

### Recommandation

**OPTION A** — photographie cohérente multi-modules **sans** forcer un numéro unique partagé (takeoff v5 + quote v3 + planning v4 dans Dossier R12).

Court terme (sans migration) : **ne pas** créer ProjectRevision ; d’abord unifier CURRENT (Phase 1–3).

---

## 11. Graphe dépendances / stale

```
VISIT ──┐
        ├──► TAKEOFF ──► QUOTE
        │         └──► PLANNING ──► FOLLOW_UP
        │                  └──► NOTICE / REPORT (multi-sources)
        └──► (docs / GED)
```

### États proposés (non destructifs)

| État | Sens |
|------|------|
| `UP_TO_DATE` | aval aligné sur amont courant |
| `NEEDS_REVALIDATION` | amont a avancé ; action humaine requise |
| `STALE` | preview/patch basé sur base_version obsolète |
| `SUPERSEDED` | entité remplacée (ARCHIVED / ancienne version) — lecture seule navigation |

Mapping existant :

- Quote : `evaluateQuoteStudySyncState` → A_JOUR / MODIFICATION_DISPONIBLE / A_VERIFIER  
- Planning : `evaluatePlanningStudyVersionSync` → idem  
- Patch : `PREVIEW_STALE`

**Pas de propagation automatique destructive** — conserver le modèle actuel « détecter → proposer → confirmer ».

---

## 12. Immutabilité

| État | Comportement proposé | Compatible existant ? |
|------|----------------------|------------------------|
| DRAFT | modifiable | Oui (devis lockState, docs DRAFT, plan DRAFT) |
| CURRENT / FINALIZED | protégé (override explicite) | Partiel (devis émis déjà protégé ; planning CURRENT encore éditable via patch) |
| SUPERSEDED / ARCHIVED | lecture seule | Oui planning ARCHIVED ; à renforcer en UI |
| Accepted snapshot | immuable | Déjà |

Ne pas figer brutalement tout planning CURRENT (édition durée/dépendances est un besoin métier).  
Protéger plutôt : **quantités contractuelles**, **versions devis émises**, **plans ARCHIVED**.

---

## 13. Intégration ChatGPT

Flux cible :

```
Dossier R12 (snapshot pointers)
  → Copier contexte (entity ids + entityVersions + dossierRevision)
  → ChatGPT → bework_patch_v1
  → analyze / impact / fingerprint
  → commit atomique
  → (optionnel) Dossier R13 = nouvelle photographie
```

**Conserver** : `base_version`, `previewFingerprint`, `PREVIEW_STALE`, atomicité, provenance, protections devis.

**Fingerprint** : inclure `dossierRevisionNumber` **quand la table existera** ; d’ici là, snapshot versions modules suffit (déjà dans `VersionSnapshot`).

Risque actuel : `collectVersionSnapshot` lit `subgraph.plans[0]` — doit être le plan `origin.entity_id` / CURRENT résolu.

---

## 14. Impacts performance

### Aujourd’hui (`getProjectWorkspace`)

- Charge **tous** les plans du projet puis filtre JS  
- Charge quotes + transfers + links + sections  
- Résolution CURRENT en mémoire (OK si N petit ; coûteux si historique long)

### Gains possibles sans migration

1. Remplacer findFirst heuristiques par resolveCurrent*  
2. Pour cartes lot : query `where status=CURRENT` (+ studyId/scopeId) au lieu de tout charger  
3. Index utiles (plus tard) : `(studyId, status, revisionNumber desc)`, `(projectId, status)`  
4. Éviter `take: 5` aléatoire dans load-subgraph — charger l’id du patch

### Pointeurs

- `currentVersionId` devis = modèle à imiter (évite scan versions)  
- `Project.currentPlanningId` / par study = option Phase 3–4  
- Preferred scope refs tenues à jour = shortcut, pas scan

---

## 15. Cas réel C-01 (lecture seule)

**Projet** : DÉMO — Construction maison individuelle C-01  
**Study** : `cmuh6cy4c000y1423lqo85g5v` · **version = 4** · scope Fondations  
**Scope** : `cmui2yaj20001dli4kof4j59b`

### PrepSchedulePlan (SELECT)

| id | status | revisionKind | rev | studyVer | scopeId | createdAt |
|----|--------|--------------|-----|----------|---------|-----------|
| **cmus31wp300029r8m7mxw0d04** | **CURRENT** | CURRENT | **2** | **4** | Fondations | 2026-10-03 07:41 |
| cmus2gpmm003ivfsmad3hafw2 | ARCHIVED | CURRENT | 2 | 4 | null | 07:24 |
| cmus2eon7002nvfsm6m44h2y2 | ARCHIVED | CURRENT | 2 | 4 | null | 07:22 |
| cmus2e0g1001svfsmlgq66v6c | ARCHIVED | CURRENT | 2 | 4 | null | 07:22 |
| cmus2dcyu000xvfsmlzc1tsl5 | ARCHIVED | CURRENT | 2 | 4 | null | 07:21 |
| cmus1uzcx0002vfsmzanpt81t | ARCHIVED | CURRENT | 2 | 4 | null | 07:07 |
| cmui103dx0002scx8q99joufl | ARCHIVED | INITIAL | 1 | 3 | Fondations | 2026-09-26 |

### ProjectScope.referenceSchedulePlanId

`cmus31wp300029r8m7mxw0d04` — **aligné** avec CURRENT (après régénération + updateMany).

### Résolution attendue

| Resolveur | Résultat |
|-----------|----------|
| `resolveCurrentSchedulePlan` | `cmus31wp300029r8m7mxw0d04` |
| `resolveSchedulePlanForScope` | idem |
| Workspace carte Planning | CURRENT rev 2 · source métré v4 · À jour |
| href Ouvrir | `/planning/cmus31wp300029r8m7mxw0d04` |

### Cause historique du bug (reconstitution)

1. Ancien plan INITIAL `cmui103dx…` restait dans `referenceSchedulePlanId`.  
2. Workspace préférait la ref à un CURRENT plus récent.  
3. Multi-CURRENT rev 2 sans contrainte DB.  
4. Correctifs code : helper CURRENT + update ref au replace ; données C-01 réalignées par régénération ultérieure (hors de cet audit).

**Aucune écriture dans cet audit.**

---

## 16. Tests à prévoir (future implémentation)

| ID | Test |
|----|------|
| A | Un seul CURRENT par (org, project, study) après TX replace |
| B | Navigation défaut ≠ ARCHIVED / INITIAL si CURRENT existe |
| C | ProjectScope stale ARCHIVED ne gagne jamais |
| D | study.version↑ → devis/planning NEEDS_REVALIDATION |
| E | Validation humaine → (plus tard) Dossier revision +1 |
| F | Rollback dossier = sélection snapshot ; pas de delete |
| G | Scope A ≠ entités scope B |
| H | Global ne remplace pas scoped silencieusement |
| I | Patch base obsolète → PREVIEW_STALE |
| J | org mismatch → null / 403 |
| K | 2 users concurrent : un seul CURRENT final |
| L | Contrainte/unicité empêche double CURRENT |

---

## 17. Impacts DB / migrations futures

### Court terme (Phases 1–2)

**Migration = NON** si on unifie uniquement les resolveurs + écriture cohérente des refs dans le code existant.

### Moyen terme (Phase 3)

**Migration = OUI (recommandée)** :

- index `(studyId, status, revisionNumber)`  
- contrainte d’unicité partielle / trigger : un seul `status=CURRENT` par study (Postgres partial unique index)  
- optionnel : `ProjectScope` rename sémantique (pas obligatoire)

### Révision dossier (Phase 4)

**Migration = OUI** : tables `ProjectRevision` + `ProjectRevisionItem` (+ option `Project.currentDossierRevisionId`).

### Ne pas migrer maintenant

Pas de backfill C-01, pas de renumérotation, pas de suppression d’ARCHIVED.

---

## 18. Risques

| Risque | Gravité |
|--------|---------|
| findFirst heuristique oublié → régression navigation | Haute |
| Contrainte unicité CURRENT sans nettoyer multi-CURRENT existants | Haute |
| Forcer immutabilité planning CURRENT trop tôt | Moyenne (métier) |
| ProjectRevision sans snapshots métré → fausse promesse historique | Haute |
| Inclure dossierRevision au fingerprint trop tôt | Moyenne |
| Toucher acceptedVersionId / snapshots devis | Critique — **ne pas faire** |

---

## 19. Roadmap par phases

### PHASE 1 — Unifier CURRENT en lecture (sans migration)

| | |
|--|--|
| **Objectif** | Toutes navigations cartes/liens passent par `resolveCurrent*` |
| **Fichiers** | `planning-suivi.ts`, `global-prep-from-quote.ts`, `project-workspace` attachStudy, `load-subgraph`/`fingerprint`, callers findFirst |
| **Migration** | **NON** |
| **Risques** | Changer un orderBy status desc peut inverser INITIAL/CURRENT |
| **Tests** | B, C, G, H |
| **Rollback** | revert code |

### PHASE 2 — Sécuriser pointeurs ProjectScope

| | |
|--|--|
| **Objectif** | Refs toujours mises à jour dans TX create/replace ; never write ARCHIVED ; attachStudy utilise resolveCurrent |
| **Fichiers** | `transfer.ts` (déjà partiel), `attachStudyToScope`, `attachSchedulePlanToScope` |
| **Migration** | **NON** |
| **Risques** | updateMany scope trop large |
| **Tests** | C, E (partiel) |
| **Rollback** | revert code |

### PHASE 3 — Garantir unicité CURRENT

| | |
|--|--|
| **Objectif** | Impossible d’avoir 2 CURRENT actifs même study |
| **Fichiers** | `transfer.ts`, migration index partiel, script audit lecture multi-CURRENT |
| **Migration** | **OUI** (index/contrainte) |
| **Risques** | données historiques multi-CURRENT |
| **Tests** | A, K, L |
| **Rollback** | drop index |

### PHASE 4 — ProjectRevision (dossier)

| | |
|--|--|
| **Objectif** | Photographie R_n des pointeurs modules |
| **Fichiers** | nouveaux models + service + UI historique |
| **Migration** | **OUI** |
| **Risques** | promesse historique métré sans snapshot |
| **Tests** | E, F |
| **Rollback** | feature flag / tables inutilisées |

### PHASE 5 — Stale graph unifié

| | |
|--|--|
| **Objectif** | API unique UP_TO_DATE / NEEDS_REVALIDATION / STALE / SUPERSEDED |
| **Fichiers** | quote-sync, planning-sync, workspace cards, preparation-state |
| **Migration** | **NON** |
| **Tests** | D, I |

### PHASE 6 — UI historique / bandeaux SUPERSEDED

| | |
|--|--|
| **Objectif** | Ouvrir une ancienne version = mode historique explicite |
| **Migration** | **NON** |
| **Tests** | B, F |

### PHASE 7 — Perf

| | |
|--|--|
| **Objectif** | Queries CURRENT ciblées ; moins de chargement historique |
| **Migration** | index OUI éventuels |
| **Tests** | perf smokes workspace |

---

## 20. Synthèse exécutive

| Question | Réponse |
|----------|---------|
| Mécanismes CURRENT | **14** stratégies / **6** familles |
| Cause principale | Navigation par **pointeurs/heuristiques** au lieu d’un **resolveur unique + contrainte** |
| ProjectScope refs | **SECONDAIRES (baselines)** — confirmé par schema + usage post-fix |
| CURRENT recommandé | Helpers `resolveCurrent*` + statut/FK explicites ; refs = shortcuts TX-alignés |
| Dossier Revision | **Option A** ProjectRevision + Items |
| Migration court terme | **NON** (Phases 1–2) |
| Migration ProjectRevision | **OUI** (Phase 4) |
| Premier changement | Remplacer les `findFirst` heuristiques restants par `resolveCurrentSchedulePlan` / scope |
| Risque principal | Réintroduire un findFirst createdAt/status qui rouvre INITIAL/ARCHIVED |

---

*Audit lecture seule. Aucune modification de code, base, ni déploiement.*
