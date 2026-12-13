# BeWork | Audit technique du parcours chantier

Phase 2 — 13 décembre 2026.  
Sources : schéma Prisma, services `src/lib/**`, pipeline `bework-patch`, revue UI `Kit-BeWork/AUDIT-MOREL.md`, CSV 32 postes, snapshot local `tmp/audit-morel-exhaustive-32.summary.json`.  
**Base de production injoignable** au moment de l’audit (pooler Supabase timeout) → pas de relecture SQL live MOREL dans cette session ; les constats data s’appuient sur l’audit UI du 13/12, les snapshots locaux et le code.

---

## 1. Architecture actuelle (vue d’ensemble)

Voir aussi `docs/architecture-metier-chantier.md`.

```mermaid
sequenceDiagram
  participant U as Conducteur
  participant UI as Next.js UI
  participant API as API Routes
  participant S as Services métier
  participant DB as Postgres Prisma

  U->>UI: Ouvre chantier Project.id
  UI->>API: GET workspace / prep / quotes / supply
  API->>S: project-workspace / preparation-state
  S->>DB: lectures filtrées organizationId+projectId
  DB-->>S: études, devis, plans, besoins, docs
  S-->>UI: snapshot + nextAction

  U->>UI: Patch ChatGPT / import JSON
  UI->>API: analyze → preview → commit
  API->>S: bework-patch pipeline
  S->>DB: écriture atomique + journal BeworkUniversalPatch
```

### Doublons d’architecture détectés

| Domaine | Canonique | Legacy / parallèle | Risque |
|---|---|---|---|
| Devis | `CommercialQuote*` | `QuoteDocument` / `QuoteLine` | Confusion si UI legacy encore accessible |
| Facture | `CommercialInvoice*` | `Invoice` | Idem |
| Client | `ExternalOrganization` | `Project.clientId` → `User` | Affichages divergents |
| Pilotage fin de chantier | `WorksitePilotage*` | Parcours principal s’arrête souvent à Notice | Fonctionnalités « présentes » mais hors parcours unique |

---

## 2. Circulation des données (transitions)

### Visite → Métré

| Élément | Constat code |
|---|---|
| Lien | `SiteVisit.projectId` optionnel ; export / création étude via services préparation / chantier |
| API | Espaces `visites-metres`, APIs prep / projets |
| Transfert | Mesures `SiteVisitMeasurement` ≠ lignes `PrepTakeoffLine` (modèles distincts) |
| Perte possible | Contenu visite (terrassement) peut rester attaché à un projet électrique **si `projectId` mal renseigné** (donnée) ; le code **n’empêche pas** un sujet métier différent du titre chantier |
| Heuristique | `resolveProjectVisit` peut rattacher une visite orpheline par CP + n° + tokens (`preparation-inputs.ts`) |

### Métré → Devis

| Élément | Constat |
|---|---|
| Transfert | `PrepQuoteTransfer` / `PrepQuoteLink` ; bridge `quote-bridge` / `adapt-quote-create` |
| Recalcul | Quantités validées / computed → lignes devis |
| Versions | `CommercialQuoteVersion` ; revalidation `revalidate-metre-sync` |
| Doublons | Idempotence fingerprint / patch_id sur patches devis |
| Modification ultérieure | Écarts signalés ; devis accepté protégé (capability / eligibility) |

### Devis → Planning

| Élément | Constat |
|---|---|
| Transfert | `src/lib/preparation/schedule/transfer.ts` + liens `PrepScheduleQuoteLink` |
| Snapshots | `sellHtSnapshot` / coûts sur tâches |
| Révisions | `PrepSchedulePlan.parentPlanId`, `revisionKind`, `status` CURRENT/ARCHIVED |
| Readiness | Par tâche : READY / TO_VALIDATE / BLOCKING (`planning-view-model.ts`) — **distinct** d’un badge plan « Prêt » éventuel côté préparation |

### Métré / Planning → Approvisionnement

| Élément | Constat |
|---|---|
| Création besoins | Services supply + sync après commits (`sync-metre-drift`) |
| Dates | `neededAt`, `orderDeadlineAt`, `scheduleTaskIds` JSON — enrichissement **partiel** |
| Alertes | `src/lib/supply/summary.ts` : alertes surtout sur **drift source** et couverture commande — **pas** une alerte systématique « date manquante / prix manquant / fournisseur manquant » |
| Offres | Patch section `SUPPLY` ; `selectedOfferId` sur besoin |

### Planning → Suivi / Documents

| Élément | Constat |
|---|---|
| Suivi exécution | Champs sur `PrepScheduleTask` (`executionStatus`, progress, actual dates) |
| Follow-up | `FollowUpSheet.projectId` + `prepSchedulePlanId` optionnels ; snapshots client en texte (`clientName`) |
| CR / Notice | `SiteDocument` ; workspace oriente vers documents chantier ; CR et Notice peuvent partager des sélecteurs UI |

### Devis → Facturation / Rentabilité / Clôture

| Élément | Constat |
|---|---|
| Budget | `ProjectBudget` figé à l’acceptation (commentaire schéma) |
| Situations / factures | Modèles commerciaux présents |
| Échéancier | `paymentScheduleJson` sur devis — montants non stockés, dérivés du TTC |
| Réception / réserves / solde | Plus aboutis dans `WorksitePilotage*` que dans le parcours chantier principal |

---

## 3. ChatGPT, JSON et patches

### Pipeline universel `bework_patch_v1`

Fichiers clés :

- Contexte : `build-context.ts`, `build-supply-context.ts`, `validate-context.ts`
- Parse : `parse.ts`
- Impact : `impact/analyze-impact.ts`, `source-protection.ts`
- Éligibilité : `commit/eligibility.ts`
- Commit : `commit/commit-universal.ts` + ops section (`planning-ops`, `visit-ops`, `supply-ops`, …)
- Capacités : `capability.ts` (QUOTE, TAKEOFF, PLANNING, VISIT, FOLLOW_UP, REPORT, NOTICE, SUPPLY = AVAILABLE)

### Protections présentes (preuves code)

| Risque | Protection actuelle | Limite |
|---|---|---|
| Mauvais chantier | `PROJECT_MISMATCH` si `entity_id` / cible hors subgraph | Dépend du contexte chargé côté UI |
| Mauvaise org | `ORGANIZATION_MISMATCH` | Idem |
| Patch périmé | `base_version` vs version / empreinte contexte | Doit rafraîchir le Preview |
| Écrasement provenance | `evaluatePatchSourceProtection` | Hypothèses / UNKNOWN gérés ; pas magique |
| Devis protégé | Eligibility BLOCKED / QUOTE_ONLY | Intent commercial restreint |
| Doublons supply | Duplicate candidates + validation offre | Confirmation humaine |
| SUPPLY hors projet | entity_id = projectId obligatoire | — |
| Undo / audit | `BeworkUniversalPatch`, patches devis/prep dédiés | Sections hétérogènes |

### Risques restants (conception / process)

| Risque | Classification | Preuve |
|---|---|---|
| Patch VISIT modifie `clientName` / adresse sans aligner Project | **E** conception + **C** sync | Ops `update_visit` locaux ; pas de sync forcée vers Project |
| Contexte IA trop large (autre lot) | **E/F** | Règle permanente exige périmètre vérifié — à renforcer côté builders |
| Heuristique visite orpheline | **E** | `resolveProjectVisit` tokens titre |
| Legacy patch routes | **E** | `legacy-chatgpt-patch-gate*` encore présent |

Les patches **ne semblent pas** pouvoir changer de `projectId` silencieusement si le contexte et les gardes mismatch sont respectés — **sous réserve** que l’UI charge toujours le bon subgraph (non re-vérifié live ici).

---

## 4. Audit MOREL — confrontation code / observations UI

Légende causes : **A** données démo · **B** rattachement · **C** sync · **D** affichage · **E** conception · **F** incomplet · **G** indéterminé (pas de preuve live DB cette session)

| Anomalie (AUDIT-MOREL) | Classification | Preuve technique |
|---|---|---|
| Visite terrassement liée au chantier électrique T3 | **A** (primaire) + **E** (absence de garde métier sujet≠périmètre) | FK `SiteVisit.projectId` autorise tout sujet ; pas de validation « lot électrique ». Heuristique `resolveProjectVisit` privilégie le lien explicite. |
| Client différent visite / chantier / devis | **E** + possible **A** | Triple modèle : `SiteVisit.clientName` / `clientExternalOrgId`, `Project.clientId`→User, `CommercialQuote.clientExternalOrgId` + snapshots JSON |
| Adresses différentes | **A/E** | Champs distincts `SiteVisit.siteAddress`, `Project.siteAddress`, `CommercialQuote.siteAddressSnapshot` — pas de contrainte d’égalité |
| Responsable non synchronisé | **E** | `assignedToId` vs `internalManager` vs responsables visite/devis |
| Anciennes références planning / fiche R+1 | **A** et/ou **B** | `FollowUpSheet` peut pointer un `prepSchedulePlanId` et stocker `clientName`/`title` libres ; note libre ≠ version active (conforme au risque décrit par la règle) |
| Regroupements métré ≠ devis ≠ Gantt | **E** (attendu) | Axes distincts documentés ; liens par codes — ne pas fusionner libellés |
| 32 postes alignés / 9 728 € HT | **À préserver** | CSV kit + `tmp/audit-morel-exhaustive-32.summary.json` (32 liens complets, 0 cross-project) |
| Planning « Prêt » vs 24 tâches à valider | **D** + **E** | Readiness tâche `TO_VALIDATE` dans `planning-view-model.ts` ; statut plan / préparation peut afficher un agrégat « prêt » distinct — **pas la même sémantique** |
| Appro sans date / sans alerte | **F** + **E** | `neededAt` nullable ; `summary.ts` n’alerte pas sur date absente |
| Hypothèses métré vs résumé « 0 hypothèse » | **D** et/ou **E** | Provenance ligne (`HYPOTHESE`) ≠ compteur « quantité dépendant d’hypothèses ouvertes » du résumé UI |
| Devis « Validé » non accepté / échéancier vide | **F** + **D** | Statuts commerciaux multiples ; `paymentScheduleJson` optionnel ; budget seulement après acceptation |
| CR/Notice même sélecteur / pas de parcours réception | **F** | `project-workspace` oriente CR vers documents ; réception plutôt `WorksitePilotage` |
| Contamination dossiers recyclés | **A** + **E** | Dossier démo multi-essais ; isolation OK si `projectId` correct, **contenu** peut être hétérogène |

Aucune anomalie ci-dessus n’est affirmée comme bug SQL sans relecture live (base injoignable).

---

## 5. Logique métier BTP — automatisé / manuel / incomplet

| Domaine | Automatisé | Manuel | Incomplet |
|---|---|---|---|
| Quantités mesurées | Moteur métré (formules, validatedQuantity) | Saisie / validation lignes | Justificatifs plan parfois non rattachés fichier |
| Quantités facturables | Lignes devis + versions | Ajustements commerciaux | Options / exclusions à discipliner |
| Matériaux à acheter | Drift + besoins liés codes | Offres, retenues, BC | Dates besoin, alertes métier |
| Déboursé / vente / marge | Totaux devis cost/sell | Composition bibliothèque | Propagation marge → rentabilité chantier hors acceptation |
| MO / rendements / engins | Snapshots planning (`crewJson`, rates) | Validation bases durée | Beaucoup de `toValidate` |
| Délais appro | Lead time saisi | — | Peu relié au Gantt en alerte |
| Avancement physique | `executionStatus` / % tâches | Saisie terrain | Agrégats chantier |
| Avancement financier | Situations commerciales | — | Parcours peu validé post-acceptation (audit UI) |

---

## 6. Fonctionnalités à conserver absolument

1. Liens structurels métré ↔ devis ↔ planning (IDs / codes).  
2. Pipeline patch preview → commit + mismatch org/projet.  
3. Protection provenance / devis protégé.  
4. Versioning devis + snapshots.  
5. Révisions planning + exécution sur la même tâche.  
6. Supply : prix null ≠ 0 ; retenir ≠ BC.  
7. Moteur d’état de préparation unique.

---

## 7. Tests existants (échantillon)

- `bework-patch/**/*.test.ts` (impact, planning, visit, supply phase4, eligibility…)  
- `chantier/preparation-state.test.ts`, `project-preparation-state.test.ts`  
- `supply/sync-metre-drift.test.ts`, `supply-offer-phase3.test.ts`  
- `preparation/schedule/planning-view-model.test.ts`  
- Snapshot local exhaustive 32 postes MOREL (hors CI formelle)

### Tests à ajouter (prioritaires)

Voir `docs/plan-correction-parcours-chantier.md` et cas 1–13 de `docs/parcours-chantier.md`.

---

## 8. Limites de cet audit

1. **Pas d’accès DB live** le 13/12 après-midi (timeout pooler) → pas de preuve SQL fraîche des IDs MOREL.  
2. Parcours post-acceptation (facturation réelle, réception) non rejoué en conditions réelles (déjà annoncé par l’audit UI).  
3. Toutes les routes API n’ont pas été tracées ligne à ligne ; focus sur services canoniques.  
4. Modules `WorksitePilotage` analysés au niveau schéma, pas parcours UX complet.  
5. Les conclusions « A données démo » pour MOREL restent **probables** tant que l’inventaire des FK n’est pas relu en SQL.
