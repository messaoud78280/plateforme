# BEWORK — AUDIT PRODUIT END-TO-END — NOUVEAU CHANTIER → DOSSIER COMPLET

> **Nature** : audit produit lecture seule du code source.  
> **Date** : 2026-10-03  
> **Cible** : parcours générique d’un **futur chantier** (entreprise cliente, sans Cursor).  
> **C-01 / MOREL** : non-régression uniquement — **pas** le produit cible.  
> **Interdit** : modification code, migration, seed, backfill, écriture DB, création chantier prod.

---

## Question centrale (résumé exécutif)

**Si demain une entreprise crée un chantier, réalise sa visite et ajoute éventuellement un plan, jusqu’où peut-elle aller sans développeur ?**

| Étape | Autonomie aujourd’hui |
|-------|------------------------|
| Créer chantier vierge | **OUI** |
| Saisir visite terrain (mesures, photos, contraintes) | **OUI** |
| Ajouter plan GED facultatif | **PARTIEL** (après existence d’un métré, défaut UI encore C-01) |
| Générer métré depuis visite seule | **NON** (besoin devis **ou** import JSON) |
| Compléter métré via ChatGPT (patch) | **OUI** si étude déjà créée |
| Générer devis structurel depuis métré | **OUI** (prix à 0, client « à préciser ») |
| Chiffrer / accepter devis | **OUI** (humain) |
| Générer planning | **PARTIEL** (squelette ; date, crews, deps à valider) |
| Créer notice / CR | **OUI** (UI) ; ChatGPT = **MODIFY** |
| Suivi depuis planning | **OUI** (lien plan + tâches plan, pas de copie) |
| Facturer depuis devis accepté | **OUI** (module commercial) |
| « Préparer le dossier » one-click | **NON** (boutons séparés ; global-prep = devis→métré+planning) |

**Verdict** : BeWork est solide en **pilotage + modification assistée** d’un dossier déjà amorcé. Le maillon faible produit pour un chantier neuf « terrain-first » est :

> **Visite (+ plan) → PrepStudy technique** n’existe pas comme parcours autonome générique.

---

## 1. Parcours actuel réel

```
CREATE Project (POST /api/projets)
  → folders GED vides uniquement
  → PAS de scope / visit / study / quote / plan

OPTION A — Terrain-first (cible produit)
  SiteVisit (create, ± projectId)
  → mesures / photos / contraintes
  → ??? PrepStudy  ← GAP PRINCIPAL
  → quote-bridge → CommercialQuote (prix 0)
  → schedule transfer → PrepSchedulePlan
  → ensurePlanningSuivi → FollowUpSheet
  → SiteDocument NOTICE / COMPTE_RENDU
  → accept quote → ProgressStatement / Invoice

OPTION B — Devis-first (existant « global-prep »)
  CommercialQuote existant + visite optionnelle
  → createGlobalPrepFromQuote
  → PrepStudy (scope null, lignes = postes devis)
  → PrepSchedulePlan CURRENT
  → regex quantités souvent cuisine/SDB

OPTION C — Bundle JSON (pro / démo)
  Import PrepStudy JSON
  → étude riche (formules, workflow, rates)
  → transferts devis / planning
  → nécessite JSON préparé (souvent hors BeWork)
```

### 1.1 Nouveau chantier — création

| Élément | Réalité code |
|---------|--------------|
| UI | `CreateChantierForm` → `POST /api/projets` ; aussi `PrepNewProjectModal` |
| Minimal | `title` obligatoire ; `clientId` (staff) ; adresse / ville optionnelles |
| Statut | `chantierStatus` défaut `ETUDE` ; `status` miroir lifecycle |
| Org | résolue (tenant) |
| Auto | `ensureChantierFolders` uniquement |
| Scopes | **non** créés |
| Study / Quote / Plan / Visit | **non** créés |

**Chantier vierge sans métré/devis/planning ? → OUI.**

### 1.2 Visite terrain

| Capacité | Structuré | Texte libre | → Métré | → ChatGPT VISIT |
|----------|-----------|-------------|---------|-----------------|
| Besoin client | — | `clientNeed` | notes | exposé |
| Description travaux | — | subject / comments / proposedWorks | notes | partiel |
| Mesures L×l×H, qty, unité, lot | `SiteVisitMeasurement` | observation | blob texte global-prep, **pas** mapping param | exposé (sans déductions/waste) |
| Photos + légendes | media + caption/category | observation / hypothesis | GED possible | refs sans caption/hypothèse |
| Contraintes accès/sécurité | `constraintsJson` | — | **perdu** ChatGPT | **non exposé** |
| Infos manquantes | `SiteVisitMissingInfo` | — | pilotage | **non exposé** |
| Matériaux / ouvrages existants | findings / lots | — | faible | **non exposé** |

Provenance terrain → métré : les mesures visite n’ont **pas** de `provenanceKind` natif ; la protection MANUAL/MEASURE s’applique aux **PrepParameter / lignes** une fois dans l’étude (`provenance.ts` + `source-protection.ts`).

### 1.3 Plan source facultatif

| Cas | Fonctionne ? | Comment |
|-----|--------------|---------|
| A — visite + plan | **Oui** (mode `mixte`) | plan attaché à **PrepStudy** via GED + `sourcesJson` |
| B — visite sans plan | **Oui** (mode `visite`) | plan non requis |
| C — plan sans visite | **Oui** (mode `plan`) | fichiers GED + attach study |

**Limite** : le plan n’est pas rattaché au Project seul comme « plan du chantier » autonome — il passe par une **étude** (`attachPrepStudyPlanSource`). UI défaut encore teintée C-01 (`planNumber` défaut, filtre nom).

### 1.4 Règle données sources

Rang canonique (`src/lib/bework-context/provenance.ts`) :

```
MANUAL (90) > MEASURE (80) > PLAN (70) > CALCULATION (50) > HYPOTHESIS (20) > UNKNOWN (10)
```

- Guard patch : `evaluatePatchSourceProtection` — hypothèse n’écrase pas mesure.
- Validated quantity = protégé.
- **Gap** : global-prep peut poser des `HYPOTHESE` / rendements forfaitaires sans demande utilisateur explicite (estimations planning).

### 1.5 Création du métré

| Question | Verdict | Preuve |
|----------|---------|--------|
| PrepStudy depuis visite seule ? | **NON** | `createGlobalPrepFromQuote` exige devis ; UI « Un devis est requis… » |
| PrepStudy depuis devis (+ visite notes) ? | **OUI** | `POST …/global-prep` |
| PrepStudy depuis import JSON ? | **OUI** | `commitPrepImport` CREATE |
| Mapping mesures → paramètres ? | **NON** | `visitNotes` blob + regex |
| Plan attach avant study ? | **NON** | attach après study |

**Réponse critique : PARTIELLEMENT** — BeWork ne génère pas un métré technique depuis la visite sans ressaisie / sans devis / sans JSON.

### 1.6 ChatGPT métré (TAKEOFF)

| Couche | Rôle |
|--------|------|
| PARSER | `parseBeworkPatch` / analyze |
| PREVIEW | `POST /api/bework-patch/analyze` + fingerprint |
| COMMIT | `POST /api/bework-patch/commit` atomique |

- Contexte : `adaptTakeoffForChatgptContext` — **étude existante** requise.
- Ops : `update_parameter`, `update_line`, `add_line`, `delete_line`, `update_hypothesis` (catalogue).
- **CREATE study via ChatGPT : NON.**
- Contenu nouveau chantier sans study : contexte null.

### 1.7 Métré → Devis

`commitPrepToQuote` (`quote-bridge/transfer.ts`) :

- Sections / lignes / quantités / `PrepQuoteLink` / `studyVersion` : **OUI**
- Prix : **0** ; client snapshot : « Client à préciser »
- Humain : prix, marge, client, TVA métier, conditions, envoi, acceptation
- PDF : module commercial séparé

**Devis commercial complet sans ressaisie ? NON.**  
**Brouillon structurel sans ressaisie ? OUI.**

### 1.8 Métré/Devis → Planning

`commitPrepSchedule` + éventuellement global-prep :

| Élément | Auto | Manque pro |
|---------|------|------------|
| Tâches | oui (workflow/schedule JSON ou 1/ligne devis) | sémantique métier |
| Quantités | oui (validated → engine → declared) | — |
| Rendements | partiel | hypothèses / forfaits |
| Crews | souvent vides | affectation |
| Dépendances FS | souvent absentes (global-prep) | séquence chantier |
| Date démarrage | null | saisie |
| Calendar | lun–ven FR | — |
| CURRENT | oui (helper + replace) | unicité DB Phase 3 |

**Planning exploitable auto ? PARTIELLEMENT.**

### 1.9 Notice / Suivi / CR / Facturation

| Module | CREATE UI | ChatGPT | Notes |
|--------|-----------|---------|-------|
| NOTICE | `POST site-documents` | MODIFY texte / import JSON | PDF libellé encore « COMPTE RENDU » ; prompt peu distinct |
| FOLLOW_UP | `ensurePlanningSuivi` | MODIFY title/notes | tâches = `PrepScheduleTask` (lien fort plan) |
| COMPTE_RENDU | idem docs | MODIFY / import | pas de reprise auto suivi |
| FACTURATION | commercial | — | ancrée `acceptedVersionId` — ne pas casser |

### 1.10 Vue dossier `/dashboard/projets/[id]`

Workflow cartes : Visite · Métré · Devis · Planning · Suivi · CR · Notice (+ plan source à part).

Statuts via `project-preparation-state` / `core-preparation-state` (ABSENT, À valider, À revalider, Prêt, etc.).

**Gaps UX** :
- CR / Notice « Générer » → souvent navigation hub (`primaryAction: "open"`), pas POST create.
- Pas de bouton unique « Préparer le dossier ».
- Global-prep = parcours **devis-first**, pas terrain-first.

---

## 2. Ce qui fonctionne

1. Création chantier vierge multi-tenant + GED structurée.  
2. Visite terrain riche (mesures, photos, contraintes, missing).  
3. Protection provenance MANUAL/MEASURE/PLAN sur patch TAKEOFF.  
4. Pipeline ChatGPT universel MODIFY (context → analyze → preview → commit) pour TAKEOFF / QUOTE / PLANNING / VISIT / FOLLOW_UP / NOTICE / REPORT.  
5. Transfert métré → devis structurel traçable (`PrepQuoteLink`, `studyVersion`).  
6. Génération / remplacement planning avec CURRENT + sync métré (`studyVersionAtGeneration`).  
7. Suivi d’exécution sur les vraies tâches planning.  
8. Facturation depuis devis ACCEPTED / snapshot.  
9. Vue dossier avec états de préparation.  
10. Deep-links historiques planning (Phases 1–2 CURRENT).

---

## 3. Ce qui est partiel

1. Visite → métré (notes + regex, pas mapping structuré).  
2. Global-prep biaisé cuisine/SDB.  
3. Plan source dépendant d’une study + UI teintée C-01.  
4. Contexte ChatGPT VISIT : perd contraintes, missing, captions, findings.  
5. Planning auto sans crews/deps/date.  
6. Devis à prix 0.  
7. Notice/CR : création UI OK, enrichissement multi-sources faible.  
8. Cartes CR/Notice « Générer » vs create réel.  
9. Catalogue ops ChatGPT expose des ops non commitables (hors PLANNING filtré).  
10. « Préparer le dossier » n’existe pas comme parcours guidé.

---

## 4. Ce qui manque (GAP produit)

| ID | Gap | Impact terrain |
|----|-----|----------------|
| G1 | **Visite (+ plan) → PrepStudy** sans devis ni JSON | Bloque le parcours cible |
| G2 | Mapping `SiteVisitMeasurement` → `PrepParameter` + provenance MEASURE | Ressaisie / perte de preuve |
| G3 | CREATE entités via ChatGPT (study, notice, CR) | Utilisateur reste en « modifier l’existant » |
| G4 | Plan source au niveau Project (avant study) | Cas C fragile |
| G5 | One-click « Préparer le dossier » (preview → validation) | Expérience fragmentée |
| G6 | Prompt/PDF NOTICE distincts + seed visit/metre/plan | Notice peu professionnelle |
| G7 | Reprise suivi → CR | Double saisie |
| G8 | Hardcodes C-01 / cuisine dans UI plan & global-prep | Non générique BTP |
| G9 | Cursor / JSON bundle encore nécessaires pour démos riches | Pas autonome client |
| G10 | ProjectRevision dossier (Phase H versioning) | Cohérence multi-modules |

---

## 5. Graphe DB réel

```
Project
├── ProjectScope (optionnel, N) ── referenceStudyId / referenceQuoteId / referenceSchedulePlanId  [FAIBLE / baseline]
├── ChantierFolder / ChantierFile (GED)  [FORT]
├── SiteVisit? (projectId optionnel)  [FAIBLE→FORT si rattaché]
│     ├── SiteVisitMeasurement
│     ├── SiteVisitMedia (± chantierFileId)
│     └── SiteVisitMissingInfo
├── PrepStudy? (projectId, scopeId?)
│     ├── PrepParameter / PrepTakeoffLine / PrepHypothesis
│     ├── sourcesJson → ChantierFile (plan)  [FORT si attaché]
│     ├── PrepQuoteTransfer / PrepQuoteLink → CommercialQuote  [FORT]
│     └── PrepSchedulePlan* → tasks / deps / events  [FORT]
├── CommercialQuote? (projectId?, sourcePrepStudyId?)
│     ├── CommercialQuoteVersion (currentVersionId, acceptedVersionId)
│     └── → ProgressStatement / CommercialInvoice  [FORT si accepté]
├── FollowUpSheet? (projectId?, prepSchedulePlanId?)  [FORT si lié]
└── SiteDocument* (NOTICE | COMPTE_RENDU | …)  [FAIBLE vers visit/metre/plan]
```

| Lien | Type |
|------|------|
| Project → PrepStudy | FORT (FK) |
| PrepStudy → Quote (source + links) | FORT |
| PrepStudy → SchedulePlan | FORT |
| SchedulePlan → FollowUpSheet | FORT (nullable) |
| Project → SiteVisit | FAIBLE (optionnel) |
| Visit → PrepStudy | **ABSENT** (heuristique texte) |
| Project → Plan GED → Study sources | FORT après attach |
| Scope.reference* | FAIBLE (baseline) |
| SiteDocument ↔ Visit/Study/Plan | **ABSENT** / heuristique prompt pauvre |
| Visit → Quote (create-quote) | FAIBLE (chemin commercial) |

---

## 6. CREATE vs MODIFY

| MODULE | CREATE UI | CREATE API | CREATE ChatGPT | MODIFY ChatGPT | PREVIEW | COMMIT | MANQUES |
|--------|-----------|------------|----------------|----------------|---------|--------|---------|
| VISIT | Oui | Oui | Non | Texte sûr | Oui | VISIT_ONLY | mesures/médias non commitables |
| TAKEOFF | Import / global-prep | Oui | Non | Oui (params/lignes) | Oui | FULL/SAFE | pas CREATE study ; visit→study |
| QUOTE | Oui + bridge | Oui | Non | Prix/désignation si DRAFT | Oui | QUOTE_ONLY | SENT/ACCEPTED protégés |
| PLANNING | Oui (transfer) | Oui | Non | 6 ops | Oui | PLANNING_ONLY | add/remove task exclus |
| FOLLOW_UP | Oui | Oui | Non | title/notes | Oui | FOLLOW_UP_ONLY | pas progress tâches |
| NOTICE | Oui | Oui | Non | texte / import JSON | Oui | NOTICE_ONLY | CREATE + sources |
| REPORT | Oui | Oui | Non | texte / import JSON | Oui | REPORT_ONLY | reprise suivi |

**Constante produit** : `bework_patch_v1` = **MODIFY**. La création reste UI/API BeWork (ou import JSON).

---

## 7. Pipeline ChatGPT (utilisateur final)

Workflow réel autonome :

```
BeWork (entité existe)
  → Copier contexte (toolbar)
  → ChatGPT (externe)
  → Coller bework_patch_v1
  → Analyze / Impact / Preview
  → Commit atomique
```

| Encore « mode développeur » | Preuve |
|-----------------------------|--------|
| Bundle JSON métré riche | import manuel |
| Global-prep dépend d’un devis déjà chiffré | inverse du parcours terrain |
| Ops catalogue ≠ ops commitables | confusion utilisateur |
| Scripts / seeds / C-01 | démos internes |
| Cursor pour produire JSON | GAP autonomie |

---

## 8. Provenance & sources de vérité (futur chantier)

| Concept | Source canonique | Ne pas dupliquer comme vérité |
|---------|------------------|-------------------------------|
| Mesures terrain | `SiteVisitMeasurement` (+ photos) | hypothèses planning |
| Dimensions plan | `PrepSource` / GED + params `PLAN` | regex devis |
| Quantités métré | `PrepTakeoffLine` validated > computed > declared | qty devis si override |
| Prix | `CommercialQuoteVersion` (current / accepted) | snapshots planning HT |
| Planning | `PrepSchedulePlan` CURRENT | referenceSchedulePlanId |
| Statut travaux | `PrepScheduleTask.executionStatus` | FollowUp notes seules |
| Photos | `SiteVisitMedia` / GED | CR sans lien |
| Client / adresse | `Project` (+ User client) | snapshots devis (copie) |
| Lot | `ProjectScope` + lot ligne | heuristiques section |
| Version courante | resolvers CURRENT (Phases 1–2) | orderBy createdAt |

---

## 9. Navigation chantier

Existante et utile pour le pilotage, mais :

- Parcours **amorcé** (devis ou import) > parcours **vierge terrain**.
- Pas de guided flow « Préparer le dossier ».
- Plan hors workflow principal.
- CR/Notice : labels « Générer » vs action réelle à aligner.

---

## 10. Problèmes génériques BTP

| Symptôme | Localisation |
|----------|--------------|
| Regex cuisine / SDB / baignoire | `global-prep-from-quote.ts` |
| Zone enum CUISINE\|SDB\|CHANTIER | idem |
| Défaut planNumber C-01 / SRC-C01 / filtre nom | `plan-source.ts`, `PrepPlanSourceActions` |
| Enrichissement textes C-01 | `c01-fondations-texts.ts` |
| Placeholders démo C-01 | `PrepNewProjectModal` |

Le moteur planning revendique l’absence de hardcode métier ; le **chemin d’amorçage** global-prep, lui, n’est pas générique.

---

## 11. Dépendances Cursor / dev encore présentes

1. Production d’un bundle métré JSON riche.  
2. Compréhension des IDs techniques pour patches manuels (atténué par toolbar).  
3. Scripts SQL / seeds démo.  
4. Enrichissements scénario C-01.  
5. Absence d’IA intégrée serveur (ChatGPT externe obligatoire).  
6. Token Railway / ops (hors produit utilisateur).

---

## 12. Performance (zones à surveiller — pas d’opti maintenant)

1. `getProjectWorkspace` charge larges graphes (plans, quotes, transfers).  
2. `buildProjectContext` multi-findMany.  
3. Commit planning / import JSON transaction longue.  
4. PDF devis / CR.  
5. Upload médias visite + GED.

(Phases perf déjà identifiées dans l’audit versioning — Phase 7.)

---

## 13. Test synthétique « Chantier X » (aucune écriture)

Scénario conceptuel :

```
Project X — « Extension garage 20 m² »
Visite :
  - besoin : extension ossature bois
  - mesures : L=5.00 m, l=4.00 m, H=2.50 m (MEASURE)
  - 2 photos façade + implant
  - manquant : nature du sol (À CONFIRMER)
Plan : facultatif PDF implant

Attendu pipeline cible :
  1. PrepStudy avec params L/l/H provenance MEASURE
  2. Lignes quantitatives dérivées (CALCULATION) sans inventer le sol
  3. Devis structurel → prix humains
  4. Planning tâches dérivées + date à saisir
  5. Notice méthodologie + Suivi sur CURRENT

Attendu AUJOURD’HUI :
  1. Project + Visit OK
  2. Plan attach seulement après study
  3. Sans devis ni JSON → PAS de PrepStudy
  4. Si devis existe → global-prep produit lignes devis (pas forcément L/l/H visite)
  5. ChatGPT peut corriger une study existante, pas la créer
```

---

## 14. Architecture cible minimale (produit)

Sans tout reconstruire :

```
1. Project (vierge)
2. SiteVisit (+ medias)  [canon mesures]
3. Plan GED optionnel au Project  [canon document]
4. « Préparer le métré » :
     - propose PrepStudy DRAFT depuis visit (+ plan)
     - preview params/lignes + provenances
     - validation humaine → commit
5. ChatGPT MODIFY sur study (déjà là)
6. « Préparer le devis » → quote-bridge (déjà là) + chiffrage
7. « Préparer le planning » → schedule transfer (déjà là) + date/crews
8. Notice / Suivi / CR créés depuis UI avec seed multi-sources
9. ProjectRevision (photo cohérente) — Phase H
```

Principe : **aucune génération destructive auto** — preview → validation → commit (comme bework_patch).

---

## 15. Roadmap PRODUIT (pas C-01)

### PHASE A — Chantier + visite fiable
- Objectif : création + visite + rattachement project stables ; contexte ChatGPT VISIT complet (contraintes, missing, captions).
- Migration : NON (sauf index mineurs plus tard).
- Risque : faible.

### PHASE B — Visite / plan → métré
- Objectif : `prepareTakeoffFromVisit` (preview + commit) ; mapping mesures → params MEASURE ; plan attachable Project puis study.
- Migration : éventuelle table/lien plan-project — à décider ; sinon sourcesJson suffit.
- **Priorité P0 produit.**

### PHASE C — Métré → devis
- Objectif : bridge existant + assistant chiffrage (prix catalogues) ; client prérempli Project.
- Migration : NON.

### PHASE D — Métré / devis → planning
- Objectif : deps FS minimales, crews, date démarrage obligatoire avant « prêt », retirer biais cuisine global-prep.
- Migration : NON.

### PHASE E — Notice
- Objectif : CREATE guidé + seed visit/metre/plan + PDF NOTICE distinct + ChatGPT MODIFY.
- Migration : NON.

### PHASE F — Suivi
- Objectif : create_follow_up toujours depuis CURRENT ; bandeau historique (déjà amorcé) ; ops progress ChatGPT si besoin métier.
- Migration : NON.

### PHASE G — Compte rendu
- Objectif : seed depuis suivi/planning/photos ; CREATE UX alignée.
- Migration : NON.

### PHASE H — Dossier revision / versioning global
- Objectif : `ProjectRevision` + items (audit versioning Option A) ; stale graph UP_TO_DATE / NEEDS_REVALIDATION.
- Migration : **OUI**.

### PHASE I — « Préparer le dossier » UX
- Objectif : wizard non destructif enchaînant B→G avec previews.
- Migration : NON.

### PHASE J — Généricité BTP
- Objectif : retirer hardcodes C-01 / cuisine du chemin nominal ; packs métier optionnels.
- Migration : NON.

---

## 16. Conclusion

### Jusqu’où sans développeur aujourd’hui ?

Une entreprise peut **créer le chantier**, **documenter la visite**, **gérer la GED**, et — **si** elle dispose déjà d’un devis ou d’un JSON métré — produire un **dossier structurel** (métré, devis brouillon, planning squelette, suivi, docs) puis **modifier** chaque brique via ChatGPT avec preview/commit.

Elle **ne peut pas** encore, de façon générique et autonome :

1. Transformer visite (+ plan) en métré technique sans ressaisie / sans devis / sans JSON.  
2. Lancer un « préparer le dossier » unique.  
3. Créer notice/CR/étude **via** ChatGPT (seulement modifier).  
4. Obtenir un planning « prêt chantier » sans validation humaine (date, crews, deps).

### Étapes nécessaires pour l’autonomie dossier complet

1. **PHASE B** — Visite/plan → métré (preview validé).  
2. Aligner UX dossier (CREATE CR/Notice, plan Project-level).  
3. Enrichir seeds docs + retirer hardcodes cuisine/C-01 du chemin nominal.  
4. Renforcer planning pro (date, deps, crews).  
5. Wizard « Préparer le dossier ».  
6. ProjectRevision + stale graph.  
7. (Optionnel) IA intégrée pour supprimer le copier-coller ChatGPT externe.

---

## Annexes — preuves fichiers clés

| Domaine | Fichiers |
|---------|----------|
| Création project | `CreateChantierForm.tsx`, `api/projets/route.ts` |
| Visite | `site-visits/service.ts`, `SiteVisitDetailClient.tsx`, `schema.prisma` SiteVisit* |
| Plan | `preparation/plan-source.ts`, `api/prep-studies/[id]/plan-source` |
| Global-prep | `chantier/global-prep-from-quote.ts` |
| Import métré | `preparation/service.ts` commitPrepImport |
| Quote bridge | `preparation/quote-bridge/transfer.ts` |
| Planning | `preparation/schedule/transfer.ts` |
| CURRENT | `chantier/resolve-workspace-entities.ts` |
| Provenance | `bework-context/provenance.ts`, `bework-patch/impact/source-protection.ts` |
| ChatGPT | `bework-context/adapters.ts`, `bework-patch/*` |
| Workspace | `chantier/project-workspace.ts`, `ProjectPreparationOverview.tsx` |
| Suivi | `chantier/planning-suivi.ts` |
| Docs | `site-documents/service.ts` |

---

*Audit lecture seule. Aucune modification de code, base, ni déploiement.*
