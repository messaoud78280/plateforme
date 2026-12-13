# BeWork | Architecture métier chantier (recommandée + état réel)

Document durable — Phase 2 (13 déc. 2026).  
Complète `docs/parcours-chantier.md`. Aucune modification de code associée.

---

## 1. Diagnostic court

BeWork dispose déjà d’un **socle riche et multi-tenant** autour de `Project` + `organizationId`, avec un **pipeline patch universel** (`bework_patch_v1`) et des liens structurels métré ↔ devis ↔ planning (`PrepQuoteLink`, `PrepScheduleTakeoffLink`, `PrepScheduleQuoteLink`).

La faiblesse principale n’est pas l’absence de modèles : c’est la **coexistence de plusieurs identités client / site / responsable**, des **résolutions heuristiques** (visite par adresse / mots-clés), et une **propagation d’écarts encore partielle** (surtout après documents engagés).

---

## 2. Modèles réellement utilisés (canoniques)

| Notion métier | Modèle Prisma principal | Identifiant stable | Remarques |
|---|---|---|---|
| Organisation | `Organization` | `id` | Isolation multi-tenant via `organizationId` |
| Client commercial | `ExternalOrganization` (+ `ExternalOrgContact`) | `id` | Utilisé par devis / visite |
| Client « projet » legacy | `User` (via `Project.clientId`) | `User.id` | **Pas** le même objet que le client devis |
| Chantier | `Project` | `id` | Conteneur central |
| Lot / périmètre | `ProjectScope` | `id` (+ `code` unique par projet) | Baselines `referenceStudyId` / `referenceQuoteId` / `referenceSchedulePlanId` |
| Visite | `SiteVisit` | `id` | `projectId` optionnel ; `clientName` texte libre |
| Métré | `PrepStudy` + `PrepTakeoffLine` + `PrepParameter` | `study.id`, `line.code` unique/study | Version optimistic `PrepStudy.version` |
| Ouvrage bibliothèque | `WorkItem` / `CommercialWorkItem` / `SiteResource` | ids | Plusieurs bibliothèques historiques |
| Devis commercial | `CommercialQuote` + `CommercialQuoteVersion` + lines/sections | `quote.id`, `versionNumber` | Snapshot client / émetteur JSON |
| Devis legacy | `QuoteDocument` / `QuoteLine` / `QuoteProject` | — | **Ancienne architecture** encore présente |
| Planning | `PrepSchedulePlan` + `PrepScheduleTask` | `plan.id`, `stepCode` | Révisions `parentPlanId`, `revisionNumber` |
| Approvisionnement | `MaterialRequirement` + `SupplyOffer` | ids | `selectedOfferId` sur le besoin (pas `isSelected` seul) |
| Commande | `PurchaseOrder` + lines / receipts | ids | Liens `MaterialRequirementOrderLink` |
| Fournisseur | `ExternalOrganization` | `id` | Parent / agence |
| Fiche de suivi | `FollowUpSheet` | `id` | `projectId` et `prepSchedulePlanId` optionnels |
| CR / Notice | `SiteDocument` (+ médias / imports ChatGPT) | `id` | Kinds documentaires |
| Facturation commerciale | `CommercialInvoice`, `CommercialProgressStatement`, `CommercialPayment` | ids | Chaîne devis accepté → situations |
| Facture legacy | `Invoice` | ids | Autre fil |
| Rentabilité chantier | `ProjectBudget` | `projectId` unique | Snapshot devis accepté figé |
| Pilotage avancé | `WorksitePilotage` + sous-modèles | ids | Module parallèle (PPSPS, DOE, réserves…) |
| Patch universel | `BeworkUniversalPatch` | `(org, patchId…)` | Audit + idempotence commit |

### Relations critiques à risque

1. **Deux notions de client**  
   - `Project.clientId` → `User`  
   - `CommercialQuote.clientExternalOrgId` / `SiteVisit.clientExternalOrgId` → `ExternalOrganization`  
   - `SiteVisit.clientName` (string) indépendant  
   → Divergence affichée sans être une « corruption » SQL.

2. **Visite ↔ chantier** (mis à jour Phase 4 / P0.1)  
   - FK `SiteVisit.projectId` (nullable) = rattachement explicite.  
   - `resolveProjectVisit` : **identifiants uniquement** (`projectId`, ou visite orpheline + `commercialQuoteId` d’un devis du chantier).  
   - `visitSharesSite` / `suggestOrphanVisitsForProject` : **suggestion UI uniquement**, jamais d’écriture automatique.  
   → Aligné avec la règle permanente d’identifiants stables.

3. **Responsable**  
   - `Project.assignedToId` (User)  
   - `Project.internalManager` (string libre)  
   - `SiteVisit.responsibleId` / `CommercialQuote.responsibleId`  
   → Plusieurs sources, pas une vérité unique.

4. **Axes de regroupement distincts**  
   - Lots métré (`PrepTakeoffLine.lot`)  
   - Sections devis (`CommercialQuoteSection`)  
   - Phases / tâches planning (`PrepScheduleTask` + classification)  
   - Phases suivi  
   → Liens via codes / liens structurels, pas fusion automatique des libellés.

---

## 3. Architecture actuelle (flux)

```mermaid
flowchart LR
  Org[Organization]
  Proj[Project]
  Scope[ProjectScope]
  Visit[SiteVisit]
  Study[PrepStudy / Takeoff]
  Quote[CommercialQuote / Version]
  Plan[PrepSchedulePlan / Tasks]
  Need[MaterialRequirement]
  Offer[SupplyOffer]
  PO[PurchaseOrder]
  FU[FollowUpSheet]
  Doc[SiteDocument CR/Notice]
  Bud[ProjectBudget]
  Inv[CommercialInvoice / Situations]

  Org --> Proj
  Proj --> Scope
  Proj --> Visit
  Proj --> Study
  Proj --> Quote
  Proj --> Plan
  Proj --> Need
  Proj --> FU
  Proj --> Doc
  Scope -.-> Study
  Scope -.-> Quote
  Scope -.-> Plan
  Study -->|PrepQuoteLink / Transfer| Quote
  Study -->|TakeoffLink| Plan
  Quote -->|QuoteLink| Plan
  Study -->|sync-metre-drift| Need
  Plan -->|scheduleTaskIds / dates| Need
  Need --> Offer
  Need --> PO
  Quote -->|accepté| Bud
  Quote --> Inv
  Plan -.-> FU
```

Légende : traits pleins = FK / services de transfert ; pointillés = baselines scope ou liens optionnels.

---

## 4. Architecture recommandée (cible)

```mermaid
flowchart TB
  subgraph Identite[Identité chantier]
    Org2[Organization.id]
    Proj2[Project.id]
    Scope2[ProjectScope.id]
    Parties[Parties: donneur d ordre / payeur / site / responsables]
  end

  subgraph Versions[Versions verrouillables]
    VVisit[Visite versionnée]
    VMetre[Métré version N]
    VQuote[Devis version N + snapshots émis]
    VPlan[Planning révision CURRENT vs ARCHIVED]
  end

  subgraph Propagation[Propagation contrôlée]
    Diff[Moteur d écarts]
    Preview[Prévisualisation]
    Commit[Commit atomique + journal]
  end

  Org2 --> Proj2 --> Scope2
  Proj2 --> Parties
  Scope2 --> VVisit
  Scope2 --> VMetre
  Scope2 --> VQuote
  Scope2 --> VPlan
  VMetre --> Diff
  VQuote --> Diff
  VPlan --> Diff
  Diff --> Preview --> Commit
  Commit --> VMetre
  Commit --> VQuote
  Commit --> VPlan
```

Principes cibles (alignés règles permanentes) :

1. **Aucun rattachement par titre / adresse seule** en écriture.  
2. **Une vérité d’identité chantier** exposée au conducteur (parties distinctes).  
3. **Écart visible** avant toute sync vers documents protégés.  
4. **Prévision ≠ engagement ≠ réalisé** (déjà partiellement dans planning executionStatus / budget figé).  
5. **Isolation stricte** `organizationId` + `projectId` sur tout commit IA.

---

## 5. Matrice de dépendances (simplifiée)

| Source | Dépendants | Mécanisme actuel | Sync auto ? |
|---|---|---|---|
| Visite | Affichage préparation, parfois devis | `resolveProjectVisit` (IDs) ; suggestions orphelines en lecture | Non |
| Métré | Devis, planning, supply | `PrepQuoteLink`, schedule links, `sync-metre-drift` | Partielle (drift + revalidate) |
| Devis | Planning, budget, factures | Transfer schedule ; `ProjectBudget` à l’acceptation | Partielle |
| Planning | Suivi, supply dates, FollowUp | `executionStatus` ; `neededAt` enrichi | Partielle / incomplète |
| Supply | Commandes | Offres + PO links | Manuelle + patch SUPPLY |
| Acceptation devis | Rentabilité | `ProjectBudget` | Oui à l’acceptation (si parcours utilisé) |

---

## 6. Ce qu’il faut préserver

- Liens structurels 32 postes métré ↔ devis ↔ planning (preuve locale : `tmp/audit-morel-exhaustive-32.summary.json` — 32/32 liens complets, 0 cross-project).  
- Pipeline `bework_patch_v1` (parse → impact → eligibility → preview → commit) avec `PROJECT_MISMATCH` / `ORGANIZATION_MISMATCH` / protection de provenance.  
- Versioning devis (`CommercialQuoteVersion`, snapshots PDF) et révisions planning (`parentPlanId`).  
- Distinction `selectedOfferId` / pas de BC créé par « Retenir ».  
- Moteur d’état de préparation unique (`computeProjectPreparationState`).

---

## 7. Dettes structurelles (non nominatives)

- Dualité client User vs ExternalOrganization.  
- Heuristiques de résolution visite.  
- Modules legacy (`QuoteDocument`, `Invoice`) encore dans le schéma.  
- Axes de regroupement multiples non unifiés côté UI.  
- Chaîne réception / levée / solde incomplète sur le parcours principal (pilotage parallèle existe mais non branché comme parcours unique).
