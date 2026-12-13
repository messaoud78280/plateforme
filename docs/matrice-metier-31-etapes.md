# BeWork | Matrice métier exhaustive — 31 étapes

Phase 3 — 13 décembre 2026.  
Sources : Prisma, `src/app/dashboard/**`, `src/lib/**`, audits Phases 1–2, revue UI kit (données démo).  
**DB live** : NON VÉRIFIÉ cette session (échec d’authentification pooler — voir `docs/inventaire-donnees-chantier.md`).

Légende maturité : **0** inexistante · **1** structure seule · **2** partielle · **3** fonctionnelle manuelle · **4** automatisée · **5** sync+contrôles+tests.  
Colonnes preuves : **Code** / **UI** / **Testé**.

---

## Synthèse rapide

| # | Étape | Maturité | Code | UI | Testé |
|---|---|---:|---|---|---|
| 01 | Création du client | 3 | Oui | Oui (`devis-facturation/clients`, fournisseurs) | Partiel |
| 02 | Création du dossier chantier | 3 | Oui | Oui (`projets`) | Partiel |
| 03 | Visite de chantier | 3 | Oui | Oui (`visites-metres`) | Partiel |
| 04 | Relevés et photographies | 3 | Oui | Oui | Partiel |
| 05 | Analyse technique | 2 | Oui (findings/hypotheses JSON) | Partiel | NON VÉRIFIÉ |
| 06 | Décomposition des ouvrages | 3 | Oui (`PrepTakeoffLine`) | Oui | Partiel |
| 07 | Métrés et quantitatifs | 4 | Oui | Oui | Oui (tests + snapshot 32) |
| 08 | Bibliothèque d’ouvrages | 3 | Oui (WorkItem / CommercialWorkItem / SiteResource) | Oui | Partiel |
| 09 | Étude de prix / déboursé sec | 2 | Coûts ligne + composition | Partiel | NON VÉRIFIÉ |
| 10 | Chiffrage et marge | 3 | Oui (`unitCostHt`/`unitSellHt`/marge) | Oui | Partiel |
| 11 | Devis | 4 | Oui (`CommercialQuote*`) | Oui | Oui (patches/tests) |
| 12 | Acceptation du devis | 3 | Oui (status, snapshot PDF, budget) | Oui | Partiel |
| 13 | Préparation du chantier | 3 | Oui (scopes, état préparation) | Oui | Oui (tests état) |
| 14 | Planning prévisionnel | 4 | Oui (`PrepSchedulePlan`) | Oui | Oui |
| 15 | Main-d’œuvre et ressources | 2 | `crewJson` / labor resources | Partiel | NON VÉRIFIÉ |
| 16 | Matériels et engins | 2 | `equipmentJson` / equipment resources | Partiel | NON VÉRIFIÉ |
| 17 | Approvisionnements | 3 | Oui (`MaterialRequirement`) | Oui | Oui (phase3/4) |
| 18 | Consultations fournisseurs | 3 | Oui (`SupplyOffer`) | Oui | Oui |
| 19 | Commandes et livraisons | 3 | Oui (`PurchaseOrder*`) | Oui | Partiel |
| 20 | Sous-traitance | 2 | `CommercialSubcontract` + pilotage | Partiel | NON VÉRIFIÉ |
| 21 | Exécution des travaux | 2 | Champs exécution tâches | Partiel | NON VÉRIFIÉ |
| 22 | Suivi d’avancement | 2 | Suivi planning + follow-up | Partiel | NON VÉRIFIÉ |
| 23 | Comptes rendus | 2 | `SiteDocument` / reports | Partiel | NON VÉRIFIÉ |
| 24 | Travaux supplémentaires / avenants | 3 | `CommercialAmendment*` | Oui | Partiel |
| 25 | Situations et facturation | 3 | `CommercialProgressStatement` / invoices | Oui | Partiel |
| 26 | Rentabilité prévisionnelle / réelle | 2 | `ProjectBudget` + rentabilité UI | Partiel | NON VÉRIFIÉ |
| 27 | Réception des travaux | 1–2 | Surtout `WorksitePilotage*` | Peu branché parcours principal | NON VÉRIFIÉ |
| 28 | Levée des réserves | 1–2 | Pilotage / réserves JSON tâches | Partiel | NON VÉRIFIÉ |
| 29 | Solde et encaissement | 2–3 | Paiements commerciaux | Oui | Partiel |
| 30 | Clôture et archivage | 2 | `archivedAt`, statuts | Partiel | NON VÉRIFIÉ |
| 31 | Retour d’expérience | 1 | `PilotageLesson` | Faible | NON VÉRIFIÉ |

---

## Fiche type (appliquée à chaque étape)

Pour chaque étape ci-dessous : objectif · entrées · sorties · Prisma · API · services · UI · relations · auto · manuel · contrôles · conséquences modif · versions · ChatGPT · manquant · risques · améliorations · tests · **maturité justifiée**.

---

### 01 — Création du client

1. **Objectif** : référencer le donneur d’ordre / client commercial.  
2. **Entrées** : raison sociale, contacts, adresse, SIRET éventuel.  
3. **Sorties** : `ExternalOrganization` (+ contacts).  
4. **Prisma** : `ExternalOrganization`, `ExternalOrgContact`, parfois `User` (client plateforme).  
5. **API** : `/api/commercial/clients`, `/api/commercial/external-orgs`, `/api/suppliers`.  
6. **Services** : modules commercial / suppliers.  
7. **UI** : `dashboard/devis-facturation/clients`, `fournisseurs`.  
8. **Relations** : devis, visite, fournisseurs (même modèle org externe).  
9. **Auto** : peu.  
10. **Manuel** : saisie fiche.  
11. **Contrôles** : multi-tenant `organizationId`.  
12. **Conséquences** : snapshots devis conservent l’état au moment de l’émission.  
13. **Versions** : snapshots JSON devis, pas version client dédiée.  
14. **ChatGPT** : patch visite/devis peut toucher libellés client — risque.  
15. **Manquant** : rôles parties (payeur / site / DO) unifiés.  
16. **Risques** : confusion User vs ExternalOrganization.  
17. **Amélioration** : carte d’identité (P0.2).  
18. **Tests** : 2 chantiers même client.  
**Maturité 3** — UI+CRUD présents ; pas de modèle « parties » unifié.

### 02 — Création du dossier chantier

1. Conteneur opérationnel unique.  
2. Titre, client, org, adresse, dates, responsable.  
3. `Project` (+ accès, scopes éventuels).  
4. `Project`, `ProjectAccess`, `ProjectScope`.  
5. `/api/projets`, création projet.  
6. `src/lib/chantier/portfolio.ts`, workspace.  
7. `dashboard/projets`, `projets/[id]`.  
8. Hub de tous les modules.  
9. Templates métier possibles (`trade-templates`).  
10. Saisie création.  
11. Isolation org ; soft-archive `archivedAt`.  
12. Impacte toutes les FK `projectId`.  
13. Pas de « version chantier » globale.  
14. Contexte patch lié à `projectId`.  
15. Identité parties incomplète.  
16. Recyclage démo = contamination contenu.  
17. Nouveau chantier vierge (structure seule).  
18. Cas #1, #13 parcours.  
**Maturité 3**.

### 03 — Visite de chantier

1. Capturer besoin terrain avant/pendant métré.  
2. Client/site/contraintes/lots/zones.  
3. `SiteVisit` + statut survey.  
4. `SiteVisit`.  
5. APIs visites-metres / site-visits.  
6. `visit-ops` (patch), préparation-inputs.  
7. `dashboard/visites-metres/**`.  
8. Lien optionnel `projectId`, `commercialQuoteId`.  
9. Patch VISIT.  
10. Planification, saisie.  
11. `PROJECT_MISMATCH` en patch ; heuristique lecture `resolveProjectVisit`.  
12. Mauvaise FK → mauvaise identité affichée.  
13. Statuts visite ; pas de version immutable complète.  
14. Section VISIT AVAILABLE.  
15. Garde sujet métier ≠ périmètre chantier.  
16. Heuristique adresse/titre.  
17. P0.1 écriture ID-only.  
18. Cas #9.  
**Maturité 3** (fonctionnelle) — résolution floue = limite conception.

### 04 — Relevés et photographies

1. Preuves dimensionnelles / photos.  
2. Zones, mesures, médias.  
3. `SiteVisitMeasurement`, `SiteVisitMedia`, photos chantier.  
4. Idem + `ChantierFile` éventuel.  
5. Upload médias / mesures.  
6. Services visite / chantier photos.  
7. UI visite + documents chantier.  
8. Alimente analyse / métré (pas copie auto complète).  
9. Calculs quantité mesure.  
10. Prise de vue, validation.  
11. Provenance mesures.  
12. Modif mesure → drift éventuel si déjà transmis.  
13. `modifiedAfterTransmit` sur mesure.  
14. Patch mesures.  
15. Lien systématique photo↔poste.  
16. Photos partagées hors contexte (audit UI).  
17. Rattachement media explicite.  
18. Tests transmission.  
**Maturité 3**.

### 05 — Analyse technique

1. Formaliser constats / hypothèses / travaux proposés.  
2. Findings, constraints, proposed works JSON.  
3. Champs JSON visite + hypothèses étude.  
4. `SiteVisit.*Json`, `PrepStudy.hypothesesJson`.  
5. APIs visite / prep.  
6. Prep import provenance.  
7. Espaces visite / étude.  
8. Amont du métré.  
9. Peu d’auto décisionnel.  
10. Conducteur / ChatGPT assisté.  
11. Distinction hypothèse / relevé (import).  
12. Hypothèse ouverte ≠ quantité validée.  
13. Events prep.  
14. Patches TAKEOFF/VISIT.  
15. Workflow analyse formalisé UI.  
16. Confusion compteurs hypothèses (audit).  
17. P1.4.  
18. Tests provenance.  
**Maturité 2** — données présentes, parcours peu industrialisé.

### 06 — Décomposition des ouvrages

1. Découper le chantier en postes/lots.  
2. Lots, codes, désignations.  
3. Lignes métré structurées.  
4. `PrepTakeoffLine`, lots JSON.  
5. Prep study APIs / patches.  
6. `preparation/service`, parse bundle.  
7. `PrepStudyWorkspace`.  
8. Base devis/planning/supply.  
9. Import bundle / ChatGPT.  
10. Reclassement manuel.  
11. Codes uniques/study.  
12. Ajout/suppression → sync dépendances.  
13. `PrepStudy.version`.  
14. TAKEOFF ops.  
15. Axes regroupement unifiés (non souhaitable de forcer).  
16. Doublons codes.  
17. Correspondances visibles axes.  
18. Cas #4.  
**Maturité 3**.

### 07 — Métrés et quantitatifs

1. Quantifier chaque poste avec provenance.  
2. Formules, paramètres, validations.  
3. `computedQuantity` / `validatedQuantity`.  
4. `PrepTakeoffLine`, `PrepParameter`.  
5. `/api/prep-studies/**`, patches.  
6. Moteur calcul prep, `sync-metre-drift`.  
7. Études métré UI.  
8. Devis, planning, supply.  
9. Recalcul formules ; drift.  
10. Validation lignes.  
11. Provenance + source protection patch.  
12. Δ qty → écarts aval.  
13. Version étude + imports undo.  
14. TAKEOFF fort.  
15. Justificatifs plan toujours rattachés.  
16. Remplacement silencieux bloqué en partie.  
17. Preview écarts systématique.  
18. Snapshot 32 liens ; tests moteur.  
**Maturité 4** — automatisé + testé ; sync aval pas niveau 5.

### 08 — Bibliothèque d’ouvrages

1. Capitaliser postes/ressources réutilisables.  
2. Ouvrages, matériaux, composants.  
3. Fiches biblio / catalogue.  
4. `WorkItem*`, `CommercialWorkItem*`, `SiteResource*`, `Catalog*`.  
5. APIs bibliothèque / catalogue-materiaux.  
6. Services commercial library / catalog.  
7. `devis-facturation/bibliothèque`, `catalogue-materiaux`, ressources chantier.  
8. Alimentation devis / supply.  
9. Capitalisation depuis offre.  
10. Curation, fusions.  
11. Propositions fusion (pas auto destructive).  
12. Changement biblio ≠ devis figé (snapshot composition).  
13. Prix observations.  
14. Peu direct sur biblio via patch chantier.  
15. Une seule biblio canonique.  
16. Multi-bibliothèques historiques.  
17. Harmonisation prudente.  
18. Tests non-régression composition.  
**Maturité 3**.

### 09 — Étude de prix et déboursé sec

1. Coût de production avant marge.  
2. Composition matériaux/MO/matériel.  
3. `unitCostHt`, snapshots composition.  
4. Lignes devis + resources commercial.  
5. Quotes lines APIs.  
6. `quotes.ts` totaux.  
7. Éditeur devis / prix.  
8. Marge / vente.  
9. Calcul totaux cost.  
10. Saisie coûts.  
11. Séparation cost/sell dans schéma.  
12. Modif coût → marge.  
13. Versions devis.  
14. Patch commercial restreint.  
15. Déboursé sec chantier agrégé (frais chantier/généraux) incomplet.  
16. Assimiler vente=coût : **évité** au niveau champs (cost≠sell) mais UI doit rester claire.  
17. Sous-détail exhaustif.  
18. Tests totaux.  
**Maturité 2**.

### 10 — Chiffrage et marge

1. Fixer prix de vente et marge.  
2. Coûts + politique marge.  
3. `unitSellHt`, `marginAmount`, `marginPercent`.  
4. `CommercialQuote` / lines / version.  
5. APIs devis.  
6. Totaux quotes.  
7. `QuoteEditor`.  
8. Acceptation / budget.  
9. Recalcul totaux version.  
10. Décision commerciale.  
11. Devis démonstration non facturable.  
12. Avant acceptation : nouvelle version ; après : avenant.  
13. Versions + lockState.  
14. QUOTE patches.  
15. Simulations multi-scénarios.  
16. Patch commercial sur devis protégé bloqué.  
17. P1.5 échéancier.  
18. Tests capability quote.  
**Maturité 3**.

### 11 — Devis

1. Document commercial versionné.  
2. Sections, lignes, conditions, TVA.  
3. Devis émis / PDF.  
4. `CommercialQuote*` complet.  
5. `/api/commercial/quotes/**`.  
6. quotes, chatgpt patches, bridge métré.  
7. `devis-facturation/devis/**`.  
8. Projet, visite, prep, planning, budget.  
9. Import/patch/revalidate.  
10. Édition, envoi.  
11. Status machine ; isDemonstration.  
12. Sync métré via revalidate.  
13. Versions + snapshots.  
14. QUOTE AVAILABLE.  
15. Échéancier structuré systématique.  
16. Doublons devis sur lot (audit).  
17. Afficher clairement les devis du scope.  
18. Nombreux tests patch.  
**Maturité 4**.

### 12 — Acceptation du devis

1. Verrouiller l’accord client.  
2. Version à accepter.  
3. `acceptedAt`, snapshot PDF, `ProjectBudget`.  
4. Quote + `CommercialQuoteSnapshot` + `ProjectBudget`.  
5. Status / accept APIs.  
6. Services acceptation / budget.  
7. UI devis.  
8. Déclenche budget figé.  
9. Snapshot PDF.  
10. Confirmation humaine.  
11. Pas d’acceptation par simple consultation (règle).  
12. Après acceptation → avenant / F conservation.  
13. ACCEPTED_SNAPSHOT.  
14. Ne doit pas accepter via IA.  
15. Parcours post-acceptation peu validé terrain.  
16. Budget manquant si jamais accepté (cas démo).  
17. Tests acceptation simulée.  
18. Cas #7/#11.  
**Maturité 3**.

### 13 — Préparation du chantier

1. Rendre le dossier exécutable (scopes, readiness).  
2. Métré/devis/planning présents.  
3. `ProjectScope`, état préparation, nextAction.  
4. Scope + études/plans liés.  
5. `/api/projets/[id]/global-prep`, préparation.  
6. `project-preparation-state`, `global-prep-from-quote`.  
7. `ProjectPreparationOverview`, `preparation/[scopeId]`.  
8. Tous modules amont.  
9. Calcul nextAction.  
10. Choix baselines scope.  
11. Tests état préparation.  
12. Changement baseline → sync.  
13. Baselines référence scope.  
14. Contextes multi-sections.  
15. Préparation sans forcer acceptation (déjà partiel).  
16. Mauvais scope.  
17. Clarifier simulation vs confirmé.  
18. preparation-state tests.  
**Maturité 3**.

### 14 — Planning prévisionnel

1. Ordonnancer tâches et durées.  
2. Liens métré/devis, calendrier.  
3. Plan + tâches + deps.  
4. `PrepSchedulePlan`, `PrepScheduleTask`, deps, links.  
5. schedule-commit / preview APIs prep.  
6. `schedule/transfer`, planning-view-model, planning-ops.  
7. `visites-metres/etudes/.../planning`, `suivi-planning`.  
8. Supply dates, follow-up, exécution.  
9. Génération depuis devis/métré ; recalcul deps.  
10. Validation tâches (toValidate).  
11. Readiness READY/TO_VALIDATE/BLOCKING.  
12. Révision plan.  
13. parentPlanId / revisionNumber / CURRENT.  
14. PLANNING_ONLY.  
15. Alignement badge « Prêt ».  
16. Anciennes révisions référencées hors actif.  
17. P1.2.  
18. planning tests + 32 tasks snapshot.  
**Maturité 4**.

### 15 — Main-d’œuvre et ressources

1. Affecter équipes / charges.  
2. Effectifs, cadences.  
3. `crewJson`, workload, `CommercialLaborResource`.  
4. Tasks + commercial labor.  
5. Planning / library resources.  
6. VM planning.  
7. Gantt / fiches tâche.  
8. Durées, coûts.  
9. Calcul charge partielle.  
10. Saisie équipes.  
11. toValidate bases durée.  
12. Modif équipe → durée/coût.  
13. Snapshots sur tâches.  
14. Planning patch limité.  
15. Planning RH consolidé.  
16. Incohérence effectifs.  
17. P2 rendements.  
18. Cas équipes.  
**Maturité 2**.

### 16 — Matériels et engins

1. Engins / matériel nécessaires.  
2. Rates engins, equipment JSON.  
3. `equipmentJson`, `CommercialEquipmentResource`.  
4. Idem.  
5. Library / planning.  
6. Transfer schedule.  
7. UI partielle.  
8. Coûts / délais.  
9. Faible.  
10. Saisie.  
11. NON VÉRIFIÉ exhaustif.  
12. Impact durée/coût.  
13. Snapshots.  
14. Limité.  
15. Planning engins dédié.  
16. Oublis.  
17. Templates métiers.  
18. Scénario VRD/terrassement.  
**Maturité 2**.

### 17 — Approvisionnements

1. Besoins commandables.  
2. Quantités validées, codes métré, tâches.  
3. `MaterialRequirement`.  
4. MaterialRequirement (+ drift).  
5. `/api/projets/[id]/materiaux/**`.  
6. supply/*, sync-metre-drift.  
7. Approvisionnements section projet.  
8. Offres, BC, planning.  
9. Drift métré ; patch SUPPLY.  
10. Validation qty commande.  
11. sourceDrift ; fingerprint.  
12. Δ métré → drift.  
13. Pas version besoin dédiée.  
14. SUPPLY_ONLY.  
15. Dates/alertes systématiques.  
16. Doublons besoins.  
17. P1.3 P2.2.  
18. supply tests.  
**Maturité 3**.

### 18 — Consultations fournisseurs

1. Comparer offres réelles.  
2. Fournisseur, prix, URL, dispo.  
3. `SupplyOffer` (+ image).  
4. SupplyOffer, ExternalOrganization.  
5. offers APIs.  
6. offer-service, supply-ops.  
7. SupplyStudyDialog.  
8. Retenue → besoin.  
9. Comparateur, patch add_offer.  
10. Retenir, saisir.  
11. Validation WEB_VERIFIED, prix null≠0.  
12. Retenue ≠ BC.  
13. priceHistory.  
14. SUPPLY.  
15. Agences physiques complètes (partiel UI).  
16. Offres sans fournisseur.  
17. Continuer UX achat.  
18. phase4 T29–T33.  
**Maturité 3**.

### 19 — Commandes et livraisons

1. Engager achats et réceptions.  
2. Offre retenue, qty.  
3. PO + receipts + links.  
4. `PurchaseOrder*`, links, events.  
5. `/api` commandes / dashboard/commandes.  
6. Services commandes.  
7. `dashboard/commandes/**`.  
8. Supply couverture.  
9. Couverture états.  
10. Création BC, réception.  
11. Multi-tenant.  
12. Après BC → pas réémettre auto (règle).  
13. Events PO.  
14. Ne doit pas créer BC depuis patch consultation.  
15. Reliquats / alertes.  
16. Double commande.  
17. Cas #6.  
18. Tests réception partielle.  
**Maturité 3**.

### 20 — Sous-traitance

1. Externaliser lots.  
2. Sous-traitant, marché.  
3. `CommercialSubcontract`, pilotage subcontractors.  
4. Idem.  
5. APIs commercial subcontracts / pilotage.  
6. Commercial services.  
7. UI commerciale / pilotage.  
8. Planning / finance.  
9. Faible.  
10. Contrats.  
11. NON VÉRIFIÉ.  
12. Avenant / planning.  
13. —  
14. Limité.  
15. Parcours intégré chantier.  
16. Hors isolation.  
17. Brancher au scope.  
18. Scénario ST.  
**Maturité 2**.

### 21 — Exécution des travaux

1. Enregistrer le réalisé.  
2. Tâches planifiées.  
3. `executionStatus`, dates réelles, photos JSON.  
4. `PrepScheduleTask` champs exécution.  
5. Suivi planning APIs.  
6. `planning-suivi`, workspace.  
7. `suivi-planning`.  
8. Avancement / CR.  
9. Peu.  
10. Saisie terrain.  
11. Séparation prévision/réalisé dans modèle.  
12. Réalisé ≠ recalcul vente auto.  
13. Historique notes/photos.  
14. Peu.  
15. Appli terrain.  
16. Inventer réalisé.  
17. P2.3.  
18. Cas #5.  
**Maturité 2**.

### 22 — Suivi d’avancement

1. Piloter % / retards / alertes.  
2. Exécution + follow-ups.  
3. Progress, FollowUpSheet.  
4. Tasks + FollowUp*.  
5. fiches-suivi APIs, projet suivi.  
6. follow-up, portfolio.  
7. `fiches-suivi`, alertes projet.  
8. Planning, messages.  
9. Workflows follow-up.  
10. Relances.  
11. nextAction.  
12. Mauvaise fiche liée = bruit.  
13. Timeline events.  
14. FOLLOW_UP section.  
15. Agrégat chantier fiable.  
16. Fiches orphelines / vieux planId.  
17. P0.3 inventaire.  
18. Cas #10.  
**Maturité 2**.

### 23 — Comptes rendus

1. Tracer faits / décisions.  
2. Événements chantier.  
3. `SiteDocument` kind report / CR ; Report legacy.  
4. SiteDocument, PilotageReport.  
5. documents-chantier APIs.  
6. report-ops patch.  
7. Documents chantier ; sélecteur CR.  
8. Visite / exécution.  
9. Préremplissage limité.  
10. Rédaction.  
11. Statuts brouillon/validé (visé).  
12. Pas d’engagement auto.  
13. Versions doc.  
14. REPORT / NOTICE.  
15. Séparer CR visite / réunion / exécution.  
16. Confusion CR/Notice UI.  
17. P3.2.  
18. Cas documents.  
**Maturité 2**.

### 24 — Travaux supplémentaires et avenants

1. Formaliser hors marché initial.  
2. Devis accepté.  
3. `CommercialAmendment*`.  
4. Amendment models.  
5. `/api/commercial/amendments`.  
6. Commercial amendments.  
7. `devis-facturation/avenants`.  
8. Facturation / budget.  
9. PDF avenant.  
10. Négociation.  
11. Lien devis.  
12. Après acceptation → E avenant.  
13. Avenant versionné.  
14. Ne pas patcher devis accepté en silence.  
15. Lien auto postes métré.  
16. Oublier avenant.  
17. Propagation P1.6.  
18. Cas post-acceptation.  
**Maturité 3**.

### 25 — Situations de travaux et facturation

1. Facturer l’avancement.  
2. Marché accepté, %/qty.  
3. Situations + factures commerciales.  
4. `CommercialProgressStatement*`, `CommercialInvoice*`.  
5. APIs situations/factures.  
6. Commercial billing.  
7. situations / factures / encaissements.  
8. RG, prorata, paiements.  
9. Préparation facture.  
10. Validation.  
11. Bases HT/TTC.  
12. Après facture → F historique.  
13. Documents émis.  
14. Interdit auto sans validation.  
15. Reste à facturer clair.  
16. Double facturation.  
17. Cas #7.  
18. Tests situations.  
**Maturité 3**.

### 26 — Rentabilité prévisionnelle et réelle

1. Comparer budget / engagé / réel.  
2. Budget figé, achats, MO.  
3. `ProjectBudget` + agrégats.  
4. ProjectBudget, supplier invoices, costs snapshots.  
5. rentabilité dashboard.  
6. Pilotage budget.  
7. UI rentabilité projet.  
8. Devis accepté, PO.  
9. Snapshot à l’acceptation.  
10. Lecture écarts.  
11. Budget non recalculé depuis biblio (commentaire schéma).  
12. Vente ≠ coût.  
13. Budget immutable.  
14. —  
15. Coûts réels consolidés.  
16. Budget absent si non accepté.  
17. P4.2.  
18. Scénarios marge.  
**Maturité 2**.

### 27 — Réception des travaux

1. Acter réception (globale/partielle).  
2. Avancement terminé.  
3. PV / statuts réception.  
4. Surtout `WorksitePilotage` / milestones ; `ChantierStatus.RECEPTION`.  
5. Pilotage APIs.  
6. Pilotage services.  
7. Parcours principal peu exposé (audit UI).  
8. Réserves / solde.  
9. Faible sur fil projet.  
10. Fort.  
11. NON VÉRIFIÉ réel.  
12. Réception partielle laisse lots ouverts (visé métier).  
13. —  
14. —  
15. Brancher au dossier chantier.  
16. Clôturer trop tôt.  
17. P4.1.  
18. Cas #7.  
**Maturité 1–2**.

### 28 — Levée des réserves

1. Suivre et lever réserves.  
2. Liste réserves.  
3. Réserves JSON tâches / pilotage NC.  
4. `executionReservesJson`, PilotageNonConformity.  
5. Pilotage / suivi.  
6. —  
7. Partiel.  
8. Réception / facture solde.  
9. Faible.  
10. Fort.  
11. NON VÉRIFIÉ.  
12. Solde bloqué si réserves.  
13. —  
14. —  
15. PV levée dédié parcours.  
16. Réserve oubliée.  
17. P4.1.  
18. Cas réserves.  
**Maturité 1–2**.

### 29 — Solde et encaissement

1. Encaisser le reste dû.  
2. Factures émises.  
3. `CommercialPayment`, encaissements.  
4. Payments.  
5. paiements / encaissements APIs.  
6. Commercial payments.  
7. `encaissements`, `paiements`.  
8. Situations / RG.  
9. Relances impayés UI.  
10. Saisie règlements.  
11. Affectation paiements.  
12. Après encaissement → F.  
13. —  
14. —  
15. Reste à encaisser vs facturer.  
16. Double imputation.  
17. Cas #7.  
18. Tests paiement.  
**Maturité 2–3**.

### 30 — Clôture et archivage

1. Fermer techniquement et administrativement.  
2. Pièces OK, réserves levées.  
3. `archivedAt`, statuts TERMINE.  
4. Project archive fields.  
5. archive projet API.  
6. portfolio filters.  
7. Listes actives vs archives.  
8. Conservations historiques.  
9. Soft archive.  
10. Décision clôture.  
11. Soft delete.  
12. Archive ≠ suppression.  
13. Historique conservé.  
14. —  
15. Checklist clôture.  
16. Archive prématurée.  
17. Séparer fin technique / finance / archive.  
18. Cas archive.  
**Maturité 2**.

### 31 — Retour d’expérience

1. Capitaliser écarts pour futurs chantiers.  
2. Écarts qty/délais/marge.  
3. `PilotageLesson` (+ exports).  
4. PilotageLesson.  
5. Pilotage.  
6. —  
7. Faible UI.  
8. Bibliothèques / rendements.  
9. Quasi nul.  
10. Fort.  
11. Isolation org.  
12. Ne pas contaminer autres chantiers.  
13. —  
14. Prompts génériques seulement.  
15. Boucle REX → biblio.  
16. Fuite données chantier.  
17. P4.3.  
18. Isolation 2 chantiers.  
**Maturité 1**.

---

## Lecture transverse

- **Cœur fort (3–4)** : client/chantier/visite/métré/devis/planning/supply/commandes/avenants/facturation de base.  
- **Faible (0–2)** : analyse formalisée, déboursé sec complet, MO/engins consolidés, exécution/suivi terrain, réception/réserves/REX.  
- **Aucun module n’atteint 5** de façon généralisée (sync aval + alertes + tests E2E métier incomplets).
