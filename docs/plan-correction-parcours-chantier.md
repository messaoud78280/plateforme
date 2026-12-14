# BeWork | Plan de correction parcours chantier

Mis à jour Phase 6 — 14 décembre 2026 (P0.3 inventaire SQL via MCP ; Phase 5 code sur `main`, recette UI pending).  
Références : audit technique, architecture métier, matrice 31 étapes, diagnostic identité, matrice propagation, inventaire anonymisé, `docs/phase-4-integrite-chantier.md`, `docs/phase-5-identite-chantier.md`, `docs/phase-6-inventaire-integrite-p0-3.md`, `docs/phase-7-identite-client-option-b.md`, `docs/audit-global-bework-apres-phase-5.md`.

---

## Principes d’exécution

1. Une phase de correction = un objectif + tests + maj de `docs/suivi-evolutions-chantier.md`.  
2. Aucune correction silencieuse des données de démo en production.  
3. Préserver les 32 liens métré/devis/planning déjà cohérents.  
4. Pas de solution « spéciale MOREL » : règles universelles + jeux de tests fictifs (2 chantiers).  
5. Preview humaine avant tout commit destructif / sync.

---

## Priorités

### P0 — Intégrité et isolation des données

| ID | Action | Dépendances | Zones | Tests avant prod |
|---|---|---|---|---|
| P0.1 | Interdire rattachement **écriture** par titre/adresse ; heuristiques = diagnostic lecture | Aucune (premier) | `preparation-inputs.ts`, `project-binding.ts` | **Fait** — tests 01–05, 13 (`test:phase4-integrity-p0`) |
| P0.2 | Carte d’identité chantier + conflits visibles | Après P0.1/P0.4 | `project-identity*`, panneau fiche | **Fait (Phase 5)** — lecture + alertes ; pas de table Party |
| P0.3 | Inventaire SQL readonly FK démo + runbook séparation historique | MCP Supabase (Prisma local encore AUTH_FAILED) | docs phase-6 | **Inventaire livré 14/12** — rattachements manuels non exécutés |
| P0.4 | Durcir contextes patch au périmètre actif | Peut parallèle P0.1 | analyze/commit + `allowed-targets` | **Fait + finalisé Phase 5** |
| P0.5 | Option B : `Project.clientExternalOrgId` + source identité unique + scoring orphelins | Décision client 14/12 | Phase 7 | **Code local livré** — migration **non appliquée** ; attendre validation |

**Ordre recommandé restant** : valider Phase 7 → migration staging → recette → vagues P1.

### P1 — Cohérence métier et synchronisation

| ID | Action | Zones | Risque | Tests |
|---|---|---|---|---|
| P1.1 | Unifier sémantique des statuts : technique / commercial / exécution / financier (libellés UI) | `project-preparation-state`, devis, planning VM | Confusion utilisateurs habitués | Snapshots états |
| P1.2 | Aligner badge planning « Prêt » avec compteurs READY / TO_VALIDATE / PAST | `planning-view-model.ts`, UI plan | — | Cas #12 |
| P1.3 | Propager / alerter dates besoin supply depuis planning (sans inventer) | `sync-metre-drift`, supply summary, planning date drift | Fausses alertes | Cas #5, #12 |
| P1.4 | Distinguer provenance affichée vs hypothèses ouvertes dans le résumé métré | Prep UI / compute | — | Lignes HYPOTHESE |
| P1.5 | Échéancier devis : rapprochement conditions texte ↔ `paymentScheduleJson` avant envoi | Devis commercial | — | Cas #11 |
| P1.6 | Sync contrôlée métré→dépendances avec preview d’écarts (devis accepté inchangé) | quote-bridge, bework-patch | Sync agressive | Cas #3 |

### P2 — Automatisation

| ID | Action | Zones | Risque | Tests |
|---|---|---|---|---|
| P2.1 | Génération besoins matériaux depuis postes (coefficients/pertes) avec fingerprint | supply + takeoff | Doublons besoins | Idempotence |
| P2.2 | Recalcul alertes supply (date, prix, fournisseur, couverture BC) | `summary.ts`, UI appro | Bruit d’alertes | Cas #6, #12 |
| P2.3 | Suggestions replanification si prévision passée et réalisé vide | planning suivi | — | Cas #5 |

### P3 — Ergonomie

| ID | Action | Zones | Risque | Tests |
|---|---|---|---|---|
| P3.1 | Afficher conflits identité en tête de dossier (priorité alertes) | workspace UI | — | Visuel + a11y |
| P3.2 | Séparer clairement actions CR vs Notice | project-workspace / docs | — | Navigation |
| P3.3 | Afficher axes de regroupement (métré / devis / Gantt) avec correspondances, sans fusion | UI métrés devis planning | — | — |
| P3.4 | Accès justificatifs plan réellement rattachés | prep plan-source | — | — |

### P4 — Intelligence métier et retour d’expérience

| ID | Action | Zones | Risque | Tests |
|---|---|---|---|---|
| P4.1 | Parcours réception / réserves / solde branché au chantier (réutiliser WorksitePilotage si pertinent) | pilotage + workspace | Scope large | Cas #7 |
| P4.2 | Rentabilité prévisionnelle vs réelle (budget figé + coûts réels) | ProjectBudget + achats + MO | — | — |
| P4.3 | Retour d’expérience (écarts quantités, délais, marges) sans contamination cross-chantier | lessons / exports | Fuite data | Isolation org |

---

## Phases de livraison recommandées (après validation)

| Vague | Contenu | Critère de sortie |
|---|---|---|
| **V1** | P0.1–P0.4 + inventaire SQL copie | Impossible d’écrire un rattachement flou ; conflits visibles |
| **V2** | P1.1–P1.6 | Statuts cohérents ; dates/alertes supply ; écarts métré→devis |
| **V3** | P2.* + P3.* | Automatisations utiles + UI conducteur |
| **V4** | P4.* | Fin de parcours réception/finance/REX |

Chaque vague : tests fictifs + non-régression 32 postes (jeu de test dédié, **pas** mutation MOREL prod) + maj journal.

---

## Risques de régression globaux

- Casser les liens PrepQuoteLink / schedule links existants.  
- Bloquer les chantiers legacy sans `ExternalOrganization`.  
- Multiplier les alertes au point de les ignorer.  
- Forcer une sync qui écrase un devis accepté.  
- Heuristiques lecture encore utilisées en écriture par erreur.

---

## Hors scope immédiat

- Redesign marketing / SEO.  
- Refonte complète du schéma Prisma en une fois.  
- Suppression immédiate des tables legacy (après inventaire d’usage).  
- Correction manuelle « cosmétique » des données MOREL en production.
