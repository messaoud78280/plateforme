# BeWork — Audit global après Phase 5

**Date** : 14 décembre 2026  
**Nature** : audit et documentation uniquement — **aucune** modification applicative, migration, déploiement, suppression de données ni réinitialisation de base.  
**Objectif** : établir un état des lieux exhaustif avant reprise des développements, pour une plateforme de conduite de travaux couvrant le cycle de vie chantier sans double saisie.

---

## Méthode et limites

| Source | Périmètre | Fiabilité |
|---|---|---|
| Git local / `origin/main` | Historique, commit Phase 4+5, fichiers non commités | Vérifié |
| Documentation mission (`docs/suivi-evolutions-chantier.md`, phases 4–5, plan, matrices) | Objectifs, décisions, feuille de route | Vérifié |
| Tests isolés `test:phase4-integrity-p0` / `test:phase5-identity-p0` | Intégrité IDs / identité | **15/15** et **19/19 PASS** |
| Prisma local (`.env`) | Connectivité app | **AUTH_FAILED** (pooler + direct) |
| Supabase MCP (SQL lecture seule + advisors) | Compteurs agrégés, santé projet | Vérifié (projet `ACTIVE_HEALTHY`) |
| Production `https://www.bework.fr` | Page connexion (navigateur) | Site joignable ; dashboard **non** authentifié dans cette session |
| Railway CLI | Déploiements | **Non accessible** (erreur tunnel / unauthorized) |
| Code `src/app/dashboard/**`, libs chantier / commercial / patch | 26 modules + parcours | Analyse code |

**Légende des constats**  
- **CODE** : dérivé du dépôt.  
- **DB** : agrégats SQL lecture seule via MCP (pas d’écriture).  
- **UI** : vérifié dans l’interface (limité à la page connexion publique).  
- **NON VÉRIFIÉ UI** : observation utilisateur ou code sans login dashboard.

Les URI, mots de passe et jetons ne sont **jamais** reproduits ici.

---

## A. État d’avancement réel du projet

### Objectif initial de la refonte (retrouvé, non réinventé)

Source principale : `docs/suivi-evolutions-chantier.md`, `docs/parcours-chantier.md`, `.cursor/rules/bework-chantier.mdc`, `docs/plan-correction-parcours-chantier.md`.

BeWork doit devenir une plateforme de **conduite de travaux** pour tous corps d’état, avec :

1. Continuité du parcours visite → métré → devis → préparation → appro → exécution → facturation → réception → rentabilité → archivage.  
2. Traçabilité et réutilisation intelligente des données **sans** double saisie.  
3. Isolation stricte entre chantiers et organisations (rattachements par **identifiants stables** uniquement).  
4. Aucune correction silencieuse des historiques ; preview humaine avant commit destructif.  
5. Affichage conducteur : urgent / manquant / prêt / bloquant / à valider, en moins de 10 secondes.

### Position actuelle

| Domaine | État |
|---|---|
| Cœur préparation (visite, métré, devis commercial, planning, supply) | **Fonctionnel** avec tests solides sur intégrité et états |
| Intégrité P0.1 / P0.4 + identité P0.2 (Phases 4–5) | **Code livré sur `main`** ; Phase 5 encore marquée « à valider client » dans le journal |
| Fin de parcours (réception, réserves, REX, rentabilité réelle) | **Partiel / faible** (matrice 27–31) |
| Identité client unifiée (parties, payeur, facturation) | **Lecture + alertes** (Phase 5) ; pas de table `ProjectParty` |
| Credentials Postgres locaux | **Bloquants** pour inventaire SQL P0.3 et outils Prisma locaux |
| Doublons architecture (clients, devis, bibliothèques, pilotage) | Encore présents |

**Verdict** : BeWork est déjà une plateforme riche et opérationnelle sur le **milieu** du cycle (étude / préparation / commercial / appro). Elle n’est **pas encore** une conduite de travaux bout-en-bout sans rupture, notamment après acceptation du devis jusqu’à réception / REX, ni sur l’identité client affichée de façon fiable.

---

## B. État des cinq premières phases

Source : `docs/suivi-evolutions-chantier.md` (ne pas confondre avec d’anciennes « phases » marketing / catalogue / planning historiques dans le journal Git).

| Phase | Contenu | Statut documenté | Preuve code / tests |
|---|---|---|---|
| **1** | Mémoire permanente (règle `bework-chantier.mdc`, `parcours-chantier.md`, journal) | **Validée** (13/12/2026) | Présent dans le dépôt |
| **2** | Audit technique + architecture + plan de correction | **Validée** | `architecture-metier-chantier.md`, `audit-technique-parcours-chantier.md`, `plan-correction-parcours-chantier.md` |
| **3** | Matrice 31 étapes, inventaire, identité, propagation | **Validée** (sous réserve SQL) | Matrices / diagnostic / inventaire ; SQL live reporté |
| **4** | P0.1 rattachement ID-only + P0.4 contextes / patches | **Validée** (sous réserve) | `phase-4-integrite-chantier.md` ; tests **15/15 PASS** (relancés 14/12) |
| **5** | Finalisation P0 + carte d’identité + orphelines + diag PG | **Livrée locale — à valider client** | `phase-5-identite-chantier.md` ; tests **19/19 PASS** ; commit `b2180493` sur `main` |

### Fonctionnalités réalisées (Phases 4–5)

- Résolution visite / devis / planning par IDs ; suggestions orphelines en lecture seule.  
- `allowedTargetIds` calculé **serveur** (`collectAllowedTargetIdsFromSubgraph`).  
- Preview / analyze / commit : org session, périmètre chantier, refus cross-tenant / mismatch / version / doublon patch.  
- Garde `commercialQuoteId` orphelin → devis doit appartenir au chantier cible.  
- Carte d’identité + cohérence + panneau UI + APIs `identity` / `orphan-visits`.  
- Garde identité ChatGPT dans les contextes.

### Restant à réaliser (plan déjà prévu — non inventé)

| ID | Contenu | Statut |
|---|---|---|
| **P0.3** | Inventaire SQL FK / runbook séparation historique | **Bloqué** (AUTH_FAILED credentials locaux ; MCP SQL possible mais inventaire complet non livré) |
| **Phase 6** (journal) | Inventaire SQL P0.3 | Bloquée |
| **P1.1–P1.6** | Statuts unifiés, badge planning, dates supply, provenance métré, échéancier, sync métré→deps | Non démarré |
| **P2.*** | Automatisations besoins / alertes / replanification | Non démarré |
| **P3.*** | Ergonomie conflits identité, CR vs Notice, axes regroupement | Partiel (identité UI existe) |
| **P4.*** | Réception / rentabilité réelle / REX | Non démarré |
| **Vagues V2–V4** | Voir `plan-correction-parcours-chantier.md` | Après validation Phase 5 + P0.3 |

### Décisions techniques validées (extrait)

- Deux règles alwaysApply : conducteur travaux + parcours chantier.  
- Pas d’AGENTS.md pour l’instant.  
- Pas de mutation silencieuse des données démo / MOREL.  
- Heuristiques adresse/titre = diagnostic / suggestion uniquement, jamais écriture.  
- Pas de table Party dans Phase 5 ; proposition Prisma documentée pour plus tard.  
- Travail séquentiel par phases ; validation humaine avant correction suivante.

### Informations manquantes / écarts documentaires

1. Le journal dit encore « Phase 5 livrée locale — à valider » alors que le commit est déjà sur `origin/main`.  
2. `docs/audit-technique-parcours-chantier.md` évoque encore l’ancienne heuristique `resolveProjectVisit` (adresse/titre) — **périmé** depuis Phase 4.  
3. `docs/plan-correction-parcours-chantier.md` n’a pas été mis à jour « Phase 5 » en en-tête (mentionne encore Phase 4).  
4. SHA exact du déploiement Railway **non confirmé** (CLI inaccessible).  
5. Inventaire SQL P0.3 complet (FK orphelines nominatives) **non** produit.

### Fichiers modifiés mais non commités (état Git)

Branche active : **`main`** = `origin/main` = `b2180493`.

| Type | Contenu |
|---|---|
| Modifié (non stagé) | Suppression locale `docs/DEPLOI-RAILWAY.md` (fichier présent historiquement ; `docs/DEPLOIEMENT-RAILWAY.md` existe) |
| Non suivis | Nombreux `tmp/**`, audits racine (`BEWORK_*.md`), assets marketing `public/marketing/**`, script `scripts/railway-list-deploys.sh`, `.tmp/` |
| Stagé | Rien |

Aucun fichier applicatif Phase 4/5 n’est « en suspens » : ils sont **déjà commités** sur `main`.

---

## C. État du déploiement

| Contrôle | Résultat |
|---|---|
| Branche active | `main` |
| Dernier commit local | `b2180493` — *feat: project identity, chantier integrity, orphan visit binding and ChatGPT patch validation* (13/12/2026 17:04) |
| Dernier commit distant | **Identique** (`LOCAL == origin/main`) |
| Différence local/remote | Aucune sur le code commité |
| Railway | CLI : échec réseau tunnel / unauthorized — **SHA déployé non vérifiable** depuis cet environnement |
| Production `bework.fr` | **UI** : page `/connexion` chargée (navigateur). Curl CLI → 403 (protection bot probable). |
| Présence Phase 5 en prod | **Probable** si Railway déploie `main` automatiquement (`docs/DEPLOIEMENT-RAILWAY.md`) ; **non prouvée** sans logs Railway ni login dashboard (panneau Identité). Code Phase 5 est bien dans le commit aligné remote. |
| Compilation | Script prod : `prisma generate` + `next build` avec heap **8192 Mo** (`scripts/build-production.sh`). Log local `tmp/build-phase1.log` : échec TS sur `tmp/prep-migrate.ts` — `tmp` est désormais **exclu** de `tsconfig.json` ; ce log n’est pas une preuve d’échec Railway actuel. |
| Mémoire build | Mesurable localement via plafond 8 Go ; pas de preuve OOM sur le dernier déploiement Railway (API inaccessible). |
| Prisma local | **AUTH_FAILED** pooler **6543** et direct **5432** (credentials invalides / expirés) |
| Supabase projet | `ACTIVE_HEALTHY` (MCP) — distinct de la validité des URI stockées en local |

### Distinction des problèmes

| Classe | Constat |
|---|---|
| **Authentification DB** | AUTH_FAILED sur URI locales (pooler + direct) — **persiste** depuis le diagnostic Phase 5 |
| **Mémoire** | Mitigée côté script (8 Go) ; pas de preuve d’OOM actuel |
| **Stockage** | Non diagnostiqué (pas d’alerte volume dans cette session) |
| **Compilation** | Non bloquante sur le commit actuel d’après alignement Git ; échec historique lié à fichiers `tmp/` hors prod |
| **Réseau / ops** | Railway GraphQL inaccessible depuis l’environnement d’audit ; curl site filtré |

---

## D. État de la base de données

**Accès** : SQL lecture seule via Supabase MCP OK. Prisma applicatif local KO (AUTH_FAILED).

### Agrégats globaux (toutes organisations — DB)

| Indicateur | Valeur |
|---|---|
| Projets actifs (`archivedAt` null) | 19 |
| Organisations avec projets actifs | 5 |
| Répartition `chantierStatus` | ETUDE 13 · EN_COURS 3 · EN_ATTENTE 1 · TERMINE 2 |
| Visites liées / orphelines | 5 / **8** |
| Devis avec / sans `projectId` | 13 / **7** |
| `Project.clientId` → User INTERNAL | **18** / 19 actifs |
| `Project.clientId` → CLIENT_EXT | **0** |

Ces totaux **globaux** ne correspondent pas forcément à la vue filtrée d’une organisation (ex. « 6 chantiers » côté UI utilisateur) : l’UI applique ACL / org / archive.

### Sécurité Postgres (advisors)

- ~**180** tables avec RLS activé **sans policy** → isolation réelle = filtres Prisma `organizationId` côté app (pas RLS Postgres métier).  
- WARN : fonction `rls_auto_enable` exécutable anon/authenticated ; `quote_document_recompute_totals` search_path mutable.

### Implications métier

- Beaucoup de clients affichés « À définir » sont **cohérents avec les données** : le champ `clientId` pointe vers un user **INTERNAL**, et `party-labels` refuse volontairement d’afficher un interne comme client.  
- Les suffixes de titre (« — MOREL », « — ROCKMAN », etc.) ne sont **pas** une source d’identité client (décision Phase 4/5 : pas d’inférence depuis le titre).  
- Orphelines visite / devis sans projet : dette P0.3 / réparation manuelle guidée (API orphan-visits Phase 5).

---

## E. Tableau des fonctionnalités par module

*Constat principal : **CODE**. UI dashboard : **NON VÉRIFIÉ** (pas de session). UI publique : connexion OK.*

| # | Module | Route | État CODE | Opérationnel | Incomplet / risques |
|---|---|---|---|---|---|
| 1 | Espace de travail | `/dashboard` | Opérationnel / partiel démo | Accueil ops, à traiter, KPIs | Double logique ops vs legacy démo |
| 2 | À traiter | `/dashboard/a-traiter` | Opérationnel | Collecte unifiée + badge | Plafonds échantillon ; doublon pilotage/a-traiter |
| 3 | Chantiers | `/dashboard/projets` | Opérationnel | Portfolio, KPIs, création | Sémantique KPI Étude/Préparation (voir §F/G) |
| 4 | Dossier chantier | `/dashboard/projets/[id]` | Opérationnel / fin de parcours partielle | Cockpit, prep, docs, identité Phase 5 | Workspace lourd ; réception faible |
| 5 | Visites & métrés | `/dashboard/visites-metres` | Opérationnel | Visite, PrepStudy, patch | Mesures ≠ lignes métré ; orphelines |
| 6 | Devis & facturation | `/dashboard/devis-facturation` | Opérationnel | CommercialQuote*, PDF, situations | Étude prix partielle ; legacy QuoteDocument |
| 7 | Bibliothèque ouvrages | Documents universe + commercial | Opérationnel / legacy | CommercialWorkItem | 3 filières (WorkItem / Commercial / SiteResource) |
| 8 | Planning | `/dashboard/planning` + Gantt étude | Opérationnel / partiel | Gantt prep, board charge | MO/engins faibles ; multi-CURRENT |
| 9 | Agenda | `/dashboard/agenda` | Opérationnel | Événements liés chantier | Doublon partiel avec `/messages` RDV |
| 10 | Fiches de suivi | `/dashboard/fiches-suivi` | Opérationnel | Workflow, attention | clientName texte libre |
| 11 | Tâches | `/dashboard/taches` | Opérationnel | Liste / missions | Exécution physique partielle |
| 12 | Commandes & appro | `/dashboard/commandes` + section projet | Opérationnel / partiel | PO, MaterialRequirement, offres | Appro surtout dans dossier ; drift dates |
| 13 | Dépenses | `/dashboard/depenses` | Opérationnel | Factures fournisseur | Rapprochement manuel |
| 14 | Fournisseurs | `/dashboard/fournisseurs` | Opérationnel | ExternalOrganization | Confusion portail SUPPLIER vs fiche |
| 15 | Catalogue matériaux | `/dashboard/catalogue-materiaux` | Opérationnel | Catalogue + pont offre | Doublon prix commercial |
| 16 | Messagerie | `/dashboard/messagerie` | Opérationnel | Canaux chantier | ≠ `/dashboard/messages` (RDV) |
| 17 | Documents | `/dashboard/documents` | Opérationnel / partiel | GED hub | Legacy Document ; GED chantier parallèle |
| 18 | Équipes & partenaires | `/dashboard/equipe` | Opérationnel | Invitations, personas | Agents MANAGER à part |
| 19 | Contrats annuels | `/dashboard/contrats-annuels` | Opérationnel | Board + facturation | Planning dédié parallèle |
| 20 | Leads | `/dashboard/leads` | Opérationnel | CommercialLead | Conversion lead→client à durcir |
| 21 | Clients | `/dashboard/devis-facturation/clients` | Opérationnel + **legacy** | ExternalOrganization | `/dashboard/clients` = User CLIENT (MANAGER) |
| 22 | Pilotage des travaux | `/dashboard/pilotage-travaux` | Partiel | WorksitePilotage + portfolio | Parcours parallèle au dossier |
| 23 | Rentabilité | `/dashboard/rentabilite` | Partiel | ProjectBudget / UI | Réel vs prévu insuffisant |
| 24 | Rapports | `/dashboard/rapports` | Opérationnel / partiel | Stats tâches/docs | Pas le parcours 31 étapes |
| 25 | Assistant IA | `/dashboard/assistant-ia` | Stub / partiel | Catalogue outils | Exécution réelle = bework-patch / skills |
| 26 | Paramètres & abonnements | `/parametres`, `/abonnement` | Opérationnel | Org, sécurité, checkout | Double entrée abonnement |

---

## F. Liste des anomalies constatées

### Synthèse priorisée

| ID | Prio | Module | Problème | Preuve | Fichiers | Cause probable | Correction recommandée | Dépendances | Risque régression | Tests |
|---|---|---|---|---|---|---|---|---|---|---|
| A1 | **P0** | Infra DB locale / outils | AUTH_FAILED Prisma (pooler 6543 + direct 5432) | Probe Prisma 14/12 ; Phase 5 doc | `.env` (non versionné), `docs/phase-5-identite-chantier.md` | Credentials expirés / régénérés côté Supabase | Régénérer URI Transaction + Direct ; valider `SELECT 1` ; **ne pas** coller secrets dans le chat | Accès dashboard Supabase / Railway vars | Faible si seuls secrets changent | Smoke `SELECT 1` + 1 lecture Project |
| A2 | **P0** | Données / intégrité | 8 visites orphelines + 7 devis sans projet (global) | SQL MCP | `SiteVisit`, `CommercialQuote`, APIs orphan-visits | Historique pré–P0.1 + créations sans rattachement | Inventaire P0.3 + rattachements manuels confirmés (Phase 5) ; pas d’auto-merge | Credentials OK, UI suggestions | Moyen si rattachement faux | Tests 04/05 Phase 4 ; scénarios 2 chantiers |
| A3 | **P1** | Clients / Chantiers | Client UI « À définir » alors que le titre porte un nom client | CODE `party-labels` + DB : 18/19 `clientId` = INTERNAL ; UI utilisateur | `party-labels.ts`, `portfolio.ts`, `ProjectSignatureCompact.tsx` | `clientId` = créateur interne ; pas d’ExternalOrganization liée affichée ; **interdit** d’inférer depuis le titre | Saisir / lier client commercial (`ExternalOrganization`) ; compléter Phase 5 identity ; éventuelle migration guidée Party | P0.2 UI déjà là ; P0.3 data | Moyen (affichages) | Cas 2 chantiers même client ; snapshot titres |
| A4 | **P1** | Chantiers KPI | « Études en cours » et « En préparation » se superposent | CODE KPIs : `prep = etude + enAttente` ; hint total = `etude` | `ChantiersPortfolioKpis.tsx` | Sémantique volontaire mais confuse | P1.1 unifier libellés (technique vs commercial vs préparation) | Validation métier libellés | Faible UI | Snapshot KPI 6/6/0/1 |
| A5 | **P1** | Parcours / Pilotage | Fin de chantier (réception, réserves, REX) hors parcours principal | Matrice 27–31 maturité 1–2 | `WorksitePilotage*`, dossier projet | Deux architectures | P4.1 brancher réception au dossier | P1 statuts | Élevé | Cas #7 parcours |
| A6 | **P1** | Clients | Double modèle client (User vs ExternalOrganization) | CODE + audits | `/devis-facturation/clients`, `/dashboard/clients` | Legacy + commercial | Canoniser ExternalOrganization ; déprécier liste User | Identité | Élevé | Isolation org |
| A7 | **P1** | Devis | Double filière CommercialQuote vs QuoteDocument | CODE routes `/devis` legacy | `QuoteDocument*`, commercial | Migration incomplète | Masquer / figer legacy ; smoke commercial only | — | Moyen | Liste devis org test |
| A8 | **P1** | Sync | Visite « Prête à chiffrer » alors que devis prêt | CODE : statuts visite et devis **indépendants** ; `READY_TO_QUOTE` compte visite complétée | `project-preparation-state.ts` | Pas de propagation auto du statut visite à la création devis | Alerte / nextAction « clôturer visite » ou sync contrôlée statut | P1.1 | Faible | Cas visite READY + devis READY |
| A9 | **P1** | Sync | Devis/planning « prêts » + préparation partielle | CODE : % = étapes 8 (dont supply, CR, notice) | `project-preparation-state.ts` | Normal métier si appro/docs manquent | Clarifier UI « préparation globale » vs « cœur métré/devis/planning » | P3 UX | Faible | Tests état existants |
| A10 | **P1** | Lead → Client → Chantier | Transmission non garantie sans ressaisie | Matrice + CODE | leads, clients, CreateChantierForm | Pas de pipeline unique | Wizard conversion avec IDs | Identité | Moyen | E2E fictif 2 orgs |
| A11 | **P2** | Sécurité DB | RLS sans policies (~180 tables) | Advisors Supabase | Schéma public | RLS « on » sans règles | Documenter modèle confiance Prisma ; policies minimales Storage ; révoquer `rls_auto_enable` si inutile | Ops Supabase | Élevé si mal fait | Advisors + smoke tenant |
| A12 | **P2** | Chantiers UI | Actions menu en double dans la structure carte | CODE : `RowMenu` ×2 (`lg:hidden` + `hidden lg:block`) | `ChantiersPortfolioList.tsx` | Responsive, pas deux menus visibles ensemble en théorie | Un seul menu + CSS ; audit overflow | — | Faible | Visuel mobile/desktop |
| A13 | **P2** | Chantiers UI | Titres excessivement longs | DB `title_len` jusqu’à 98+ | Project.title, Signature | Titre = description demande | displayTitle + truncate ; titre court vs désignation | Identité | Faible | Snapshot Signature |
| A14 | **P2** | Docs | Audit technique périmé (heuristique visite) | Doc vs code Phase 4 | `audit-technique-parcours-chantier.md` | Doc non resynchronisée | Mettre à jour après validation audit | — | Nul | — |
| A15 | **P2** | Assistant IA | Hub sans exécution LLM | CODE `assistant-ia` | tools.ts | Catalogue | Clarifier UX « outils réels = patch chantier » | — | Faible | — |
| A16 | **P3** | Build / hygiene | `tmp/` et audits non suivis encombrent le dépôt local | `git status` | tmp/, BEWORK_*.md | Scripts d’audit | .gitignore / nettoyage local (sans toucher prod) | — | Nul | — |
| A17 | **P3** | Perf | Workspace / à-traiter / messagerie lourds | Audits antérieurs | `project-workspace.ts`, collect a-traiter | N+1 / agrégats | Mesurer après credentials OK | — | Moyen | Perf budget |
| A18 | **P3** | Bibliothèques | Trois référentiels ouvrages | CODE | WorkItem, CommercialWorkItem, SiteResource | Historique produit | Harmonisation traçable (déjà règle métier) | — | Élevé | Isolation |

### Observations page Chantiers (détail — pas automatiquement des bugs)

| Observation utilisateur | Verdict | Explication |
|---|---|---|
| 6 / 6 études / 6 préparation / 0 réalisation / 1 à surveiller | **Cohérent avec le code KPI** pour une org où tous les actifs sont `ETUDE` | KPI « En préparation » = `etude + enAttente` ; hint « études en cours » = `etude` ; « En réalisation » = `EN_COURS` ; « À surveiller » = attention |
| Client « À définir » vs nom dans le titre | **Comportement voulu + donnée** | Pas d’extraction client depuis le titre ; `clientId` souvent INTERNAL |
| Étude ∩ En préparation | **Incohérence de libellé** (P1.1), pas un double comptage de lignes | Même chantier compté dans le hint et dans le KPI prep |
| Devis/planning prêts + prep partielle | **Souvent justifié** | % préparation inclut supply, suivi, CR, notice |
| Visite « Prête à chiffrer » + devis prêt | **Statuts découplés** | Visite non basculée auto en TRANSMITTED |
| Titres trop longs | **Donnée + UX** | Titre = intitulé long de demande |
| Actions en double | **Structure responsive** | Deux `RowMenu` conditionnés par breakpoint |

### Formule exacte du pourcentage d’avancement de préparation

Source : `src/lib/chantier/project-preparation-state.ts`.

1. Construire **8 étapes** applicables : visite, métré, devis, planning, approvisionnements, suivi, compte rendu, notice.  
2. `completedCount` = nombre d’étapes avec `countsAsCompleted === true`.  
3. `totalCount` = nombre d’étapes `applicable` (minimum 1).  
4. **`progressPercent = Math.round((completedCount / totalCount) * 100)`**.

Règles notables `countsAsCompleted` :

- Visite : `READY` ou `DONE` (donc **« Prête à chiffrer » compte**).  
- Métré : seulement si validé (`DONE`), pas si « à vérifier ».  
- Devis / planning : selon moteur `evaluateCorePreparationTriple`.  
- Appro : besoins présents **et** sans drift source/date.  
- Suivi : fiche non archivée.  
- CR / Notice : document finalisé / prêt.

Sur la liste portfolio, ce même `progressPercent` alimente la barre (« Avancement préparation » si statut ≠ EN_COURS/RECEPTION/TERMINE).

---

## G. Liste des ruptures dans le parcours métier

Parcours cible : Prospect → Client → Chantier → Visite → Métré → Étude prix → Devis → Acceptation → Préparation → Appro → Planning → Équipes → Exécution → Suivi → Facturation → Réception → Rentabilité → Archivage.

| Transition | Transmission auto | Relations | Source de référence | Ressaisie | Duplication | Statuts | Propagation | Historique | Rupture |
|---|---|---|---|---|---|---|---|---|---|
| Prospect → Client | Partielle | Lead / ExternalOrg | CommercialLead | Souvent | Possible | — | Manuelle | Faible | **R1** conversion non canonique |
| Client → Chantier | Partielle | `clientId` User souvent | User ≠ client commercial | Oui si ExternalOrg non liée | Titre porte le nom | ETUDE par défaut | — | — | **R2** identité client (A3) |
| Chantier → Visite | Manuelle / suggestion | `projectId` optionnel | SiteVisit | Photos/mesures | Orphelines | READY_TO_QUOTE… | Patch VISIT | Oui | **R3** orphelines (A2) |
| Visite → Métré | Assistée (patch) | study ↔ visit | PrepStudy | Dimensions peuvent diverger | — | dossierStatus | Drift signalé | Versions study | **R4** mesures ≠ lignes |
| Métré → Étude prix | Partielle | coûts ligne | unitCost / composition | Oui | — | — | — | — | **R5** maturité 2 |
| Métré → Devis | Oui (bridge/patch) | PrepQuoteLink | CommercialQuoteVersion | Regroupements | Fingerprint | DRAFT…ACCEPTED | Écarts si accepté | Snapshots | OK relatif |
| Acceptation → Préparation / Budget | Partielle | ProjectBudget | Snapshot acceptation | — | — | chantierStatus souvent encore ETUDE | Budget figé | Snapshot | **R6** statut chantier pas auto EN_COURS |
| Préparation → Appro | Partielle | MaterialRequirement | Postes / drift | Coeff/pertes | Doublons besoins | — | Alertes drift | — | **R7** dates besoin |
| Devis → Planning | Oui | PrepSchedule*Link | Plan CURRENT | — | multi-CURRENT | readiness tâches | Stale plan | parentPlanId | **R8** badge Prêt vs compteurs |
| Planning → Équipes | Faible | crewJson / tasks | User assigné | Oui | — | — | — | — | **R9** MO partielle |
| Exécution → Suivi | Partielle | FollowUp / exécution tâches | Plan actif | CR | Pilotage parallèle | — | — | Timeline | **R10** double suivi |
| Suivi → Facturation | Via commercial | Situations | Devis accepté | — | Legacy invoice | — | — | — | **R11** échéancier texte vs JSON |
| Facturation → Réception | Faible | Pilotage | WorksitePilotage | Oui | — | — | — | — | **R12** hors parcours principal |
| Réception → Rentabilité | Faible | ProjectBudget + coûts | Budget + PO/MO | Oui | — | — | — | — | **R13** réel vs prévu |
| Rentabilité → Archivage | Partielle | archivedAt | Project | — | — | TERMINE | — | Conservé | **R14** checklist clôture incomplète |

**Points positifs Phase 4–5** : écritures de rattachement floues bloquées ; conflits d’identité **signalés** ; patches bornés au chantier / org ; devis accepté protégé.

---

## H. Dette technique

1. Credentials Postgres locaux invalides (bloque P0.3 et smokes live).  
2. RLS « enabled, no policy » à grande échelle.  
3. Doublons : clients, devis, bibliothèques, pilotage vs dossier, messagerie vs messages RDV.  
4. Documentation d’audit Phase 2 non resynchronisée après Phase 4.  
5. Hub Assistant IA décorrélé des pipelines réels.  
6. Workspace / agrégats potentiellement coûteux.  
7. Fichiers `tmp/` et audits locaux non versionnés (bruit).  
8. Railway non observable depuis l’environnement d’audit.  
9. Absence de modèle Party / payeur / adresse facturation (documenté Phase 5).  
10. `docs/audit-technique` encore mentionne heuristiques écriture visite (périmé).

---

## I. Améliorations ergonomiques recommandées

1. **KPI Chantiers** : séparer clairement « Statut dossier = Étude » et « Progression préparation » (éviter deux cartes qui disent la même chose).  
2. **Client** : si manquant, CTA « Lier le client commercial » + ouvrir panneau Identité (déjà Phase 5) en tête de carte.  
3. **Titres** : titre court obligatoire + sous-titre / désignation longue.  
4. **Modules carte** : légende « Prêt » = cœur métré/devis/planning vs barre = préparation complète 8 étapes.  
5. **Visite** : si devis créé, proposer « Marquer la visite comme transmise ».  
6. **Menu actions** : un seul contrôle accessible (éviter double DOM).  
7. **Assistant IA** : renvoyer vers les actions patch du chantier plutôt qu’un catalogue mort.  
8. **Navigation** : masquer ou marquer « legacy » `/dashboard/devis` et `/dashboard/clients`.

---

## J. Feuille de route recommandée

> Aucune correction démarrée — **validation client requise** avant exécution.

### Vague 0 — Déblocage ops (immédiat)

1. Régénérer `DATABASE_URL` / `DIRECT_URL` (et variables Railway alignées).  
2. Confirmer SHA déployé Railway = `b2180493` (ou redéployer `main` si écart).  
3. Valider Phase 5 fonctionnellement en UI (panneau Identité, orphan-visits, patch analyze).  
4. Mettre à jour le journal : Phase 5 validée / SHA prod.

### Vague 1 — P0 restant (intégrité data)

1. **P0.3** inventaire SQL readonly (FK, orphelines, devis sans projet) + runbook.  
2. Campagne de rattachements manuels confirmés (API Phase 5) — **pas** d’auto-fix.  
3. Corriger les `clientId` INTERNAL → lier ExternalOrganization client (guidé).

### Vague 2 — P1 cohérence métier (plan existant)

Ordre du plan : P1.1 libellés statuts → P1.2 badge planning → P1.3 dates supply → P1.4 provenance métré → P1.5 échéancier → P1.6 sync métré contrôlée.

### Vague 3 — Continuité parcours commercial

Lead → Client → Chantier sans ressaisie ; masquer legacy ; clarifier KPIs et next actions.

### Vague 4 — P2 automatisations utiles + P3 ergonomie

Besoins matériaux fingerprint ; alertes supply ; replanification ; conflits identité en tête.

### Vague 5 — P4 fin de chantier

Réception / réserves / solde dans le dossier ; rentabilité réelle ; REX isolé par org.

### Critères de sortie globaux

- Aucun rattachement écriture par titre/adresse.  
- Client commercial visible et cohérent sur liste + fiche.  
- Une source de vérité par étape du parcours.  
- Tests fictifs 2 chantiers + non-régression chaînes métré/devis/planning.  
- Credentials et déploiement observables.

---

## Annexe — Contrôles Phase 4 / 5 (Étape 6)

| Contrôle | Résultat 14/12/2026 |
|---|---|
| `allowedTargetIds` serveur | CODE : `src/lib/bework-patch/allowed-targets.ts` + analyze/commit |
| Preview / analyze / commit | CODE branché ; tests 06–10, 14, 16 Phase 5 |
| `commercialQuoteId` orphelin | Test `P5-QUOTE-LINK` PASS |
| Rattachement devis / chantiers | ID-only + scopes `referenceQuoteId` |
| Réparation relations | Suggestions + POST orphan-visits confirmé (pas auto) |
| Prévention doublons patch | `DUPLICATE_PATCH` / fingerprint |
| Intégrité transactionnelle | Pipeline commit universel (tests) |
| Isolation entreprises | `ORGANIZATION_MISMATCH` / `CROSS_TENANT` |
| `npm run test:phase4-integrity-p0` | **15/15 PASS** (données fictives, pas d’écriture prod) |
| `npm run test:phase5-identity-p0` | **19/19 PASS** |
| Inventaire SQL P0.3 exhaustif | **Non** (reporté) — agrégats MCP seulement |

---

## Annexe — Vérifications UI non réalisées

Faute de session dashboard dans cette session d’audit :

- Parcours des 26 modules en interface.  
- Capture des 6 cartes chantiers de l’organisation utilisateur.  
- Présence visuelle du bouton « Identité du chantier » en production.  
- Boutons sans action / données mock en runtime.

Les constats UI listés §F pour la page Chantiers croisent **observations utilisateur** + **explication CODE/DB**.

---

## Conclusion

Les Phases **1 à 4** sont validées ; la Phase **5** est **livrée dans Git `main`** (commit `b2180493`) avec tests verts, mais reste à **valider métier en production** et à compléter par **P0.3** dès que les credentials locaux sont réparés.

Le prochain levier de valeur conducteur n’est pas une nouvelle feature isolée : c’est **refermer les ruptures d’identité client et de fin de parcours**, clarifier les **statuts / KPIs**, puis enchaîner les vagues **P1 → P4** déjà écrites dans `docs/plan-correction-parcours-chantier.md`.

**Aucune correction n’a été engagée.** Attente de validation du présent rapport et de la feuille de route.
