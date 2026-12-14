# BeWork | Phase 6 — Plan de rattachement historique (orphelins)

**Date** : 14 décembre 2026  
**Nature** : propositions **lecture seule** — **aucun** rattachement, fusion, ni modification de données  
**Chiffres actualisés** : **8** visites sans `projectId` · **7** devis sans `projectId` (inchangés vs audit Phase 5)

Règles : pas d’inférence d’écriture depuis le titre seul ; suggestions adresse/CP = **aide au diagnostic** uniquement (Phases 4–5).

Légende confiance :

| Classe | Signification |
|---|---|
| **A** | Rattachement fortement justifié (IDs / adresse+sujet convergents, une seule cible) |
| **B** | Probable — à confirmer conducteur |
| **C** | Plusieurs possibilités |
| **D** | Aucun chantier identifiable — créer dossier ou laisser orphelin |
| **E** | Absence de rattachement **légitime** (démo, smoke, brouillon jetable) |

---

## 1. Visites orphelines

### V1 — Démo SETRIM `cmsw2rbg90001hz7hyjec8jrm`

| Champ | Valeur |
|---|---|
| Type | Visite |
| Org | `cmbeworkdemo001org` |
| Client texte | Résidence Les Peupliers |
| Adresse | 12 Allée des Peupliers, 94000 Créteil |
| Sujet | Étanchéité terrasse |
| Statut | READY_TO_QUOTE |
| `demoKey` | SETRIM-VISIT-PEUPLIERS |
| Devis lié | non |
| Chantier potentiel | Aucun « Peupliers » ; projets démo Lyon/Villeurbanne **adresses différentes** |
| Justification | Seed démo historique |
| Ambiguïtés | Matches titre « Résidence* » = **faux positifs** |
| Classe | **E** |
| Action | Conserver orpheline en org démo **ou** rattacher manuellement à un chantier démo dédié après création explicite |

### V2 — Démo SETRIM `cmsw2rbuy0007hz7hggjdlvda`

| Champ | Valeur |
|---|---|
| Client / sujet | Résidence République · Visite avant devis ravalement |
| Adresse | 45 Avenue de la République, 75011 Paris |
| `demoKey` | SETRIM-VISIT-REPUBLIQUE |
| Chantier potentiel | `cmbeworkdemo001prj2` « Chantier République » (Villeurbanne — **autre adresse**) |
| Classe | **C** (homonymie) → plutôt **E** si on refuse l’homonymie |
| Action | Ne pas rattacher sur le seul mot « République » ; confirmer en UI ou laisser orpheline démo |

### V3 — Démo SETRIM `cmsw2rc2z0009hz7h59fcy45l`

| Champ | Valeur |
|---|---|
| Sujet | Toiture zinc — relevé (Haussmann 75009) |
| `demoKey` | SETRIM-VISIT-HAUSSMANN |
| Chantier potentiel | Aucun |
| Classe | **E** / **D** |
| Action | Conserver orpheline démo |

### V4 — `cmu9t0g8600087pvwt48rdj9v` (org `cmt2nx23j…`)

| Champ | Valeur |
|---|---|
| Client texte | Marc MOREL |
| Adresse | 3 rue de la liberté, **78190**, Montigny le Bretonneux |
| Statut / stage | TO_PLAN · SYNTHESIS |
| Chantier potentiel principal | `cmu9rnpb3002u13zsky5vm5uw` — même rue / **78190 Montigny** · élec maison |
| Autres candidats | `cmu9n5t3h…` (Guyancourt **78280**, titre MOREL) — **autre CP** |
| Justification | Convergence adresse+CP (diagnostic) ; métiers potentiellement distincts |
| Ambiguïtés | Deux dossiers « famille MOREL / liberté » sur CP différents |
| Classe | **B** (vers `cmu9rnpb…`) ou **C** si doute métier |
| Action | Confirmation humaine dans panneau Identité / orphan-visits du chantier Montigny ; vérifier sujet vs lot |

### V5 — `cmu9t1hxq000a7pvwh53ppeql` (org `cmu6p99c…`)

| Champ | Valeur |
|---|---|
| Client texte | Martin |
| Adresse | 12 alle des pinsons, **78280**, GUYANCOURT |
| Sujet | Rénovation complète des menuiseries… |
| Stage | EXPORTED |
| Chantier potentiel | `cmu9tmix6000i7pvw4otm7by3` — **même adresse pinsons / Guyancourt** · menuiseries |
| Second candidat | `cmua6ll3s003m7pvwm0792z4b` — titre menuiseries **sans adresse** |
| Justification | Adresse + sujet alignés sur un seul chantier adressé |
| Classe | **A** (vers `cmu9tmix…`) ; **C** si on hésite avec le doublon de titre |
| Action | Rattachement manuel confirmé recommandé vers `cmu9tmix…` après contrôle UI |

### V6 — `cmufksfbp0005ndtwzwl2ezb0` (org `cmt2nx23j…`)

| Champ | Valeur |
|---|---|
| Client | MARTIN CAMILLE |
| Adresse | 4 rue de la poissonerie, 78280 Guyancourt |
| Sujet | Rénovation électrique appartement |
| Stage | EXPORTED |
| Chantier potentiel | Aucune adresse « poissonerie » ; projets élec Guyancourt sur **autre rue** |
| Classe | **D** |
| Action | Créer chantier dédié **ou** rattacher seulement si le conducteur atteste le lien ; sinon laisser orpheline |

### V7 — `cmumsimy5000d6vy8ucyvvy9i` (org `cmt2nx23j…`)

| Champ | Valeur |
|---|---|
| Client | aubert |
| Adresse | 45 rue du General de gaulle, 51000 Chalons |
| Chantier potentiel | Aucun dans l’org |
| Classe | **D** |
| Action | Créer dossier ou conserver orpheline |

### V8 — `cmunyztta000n6vy8kl8lax31` (org `cmt2nx23j…`)

| Champ | Valeur |
|---|---|
| Client | ac entreprise |
| Adresse | 6 rue henri dunant, 78280 Guyancourt |
| Sujet | travaux de plomberie |
| Chantier potentiel | Aucun (plomberie / adresse) |
| Classe | **D** |
| Action | Créer dossier plomberie ou laisser orpheline |

---

## 2. Devis sans projet

### Q1 — `cm_df1b_smoke_quote_legacy` (org démo)

| Champ | Valeur |
|---|---|
| Number | DEV-2026-SMOKE0 |
| Sujet | DF1B-SMOKE — sans échéancier |
| Client org | Syndic Horizon Copro |
| Classe | **E** |
| Action | Ne pas rattacher en production métier ; conserver comme artefact smoke / nettoyer plus tard en org démo **avec validation** |

### Q2 — `cmt7q61940008beydr7eugf29` DEV-2026-0001

| Champ | Valeur |
|---|---|
| Org | `cmt2nx23j…` |
| Statut | VALIDATED |
| Client | Antoine DESPUJOLS |
| Site snapshot | 26 avenue Douglas Haig, 78000 VERSAILLES |
| Liens visite / study / scope | aucun |
| Classe | **D** |
| Action | Créer chantier Versailles + lier devis **manuellement** ; ou laisser devis commercial hors dossier |

### Q3 — `cmtsfu314000ai58p2bge86qm` DEV-2026-0148

| Champ | Valeur |
|---|---|
| Client | Yohann Hautbois |
| Site | 10 rue Lavoisier, 78210 Saint-Cyr-l'École |
| Statut | VALIDATED |
| Classe | **D** |
| Action | Créer un chantier Saint-Cyr puis rattacher ; coordonner avec Q4 |

### Q4 — `cmtso7yj1000pl1ksw51xiip2` DEV-2026-0149

| Champ | Valeur |
|---|---|
| Même client / même adresse que Q3 |
| Sujet | variante pavés (vs gravillon Q3) |
| Classe | **C** entre eux (deux devis même site) + **D** vs projets existants |
| Action | Décider : un chantier, deux devis (avenant/variante) ; rattacher les deux au même `projectId` après création |

### Q5–Q7 — Imports ChatGPT DRAFT (org `cmu6p99c…`)

| IDs | `cmu6s62g3…` · `cmu6sa5y6…` · `cmu9laxi3…` |
|---|---|
| Number | DEV-2026-0002 / 0003 / 0004 |
| Client ExternalOrg | null |
| Site | vide |
| Classe | **E** (brouillons d’import) |
| Action | Ne pas rattacher tant que client/site non saisis ; archiver / supprimer plus tard **uniquement** avec validation |

---

## 3. Synthèse des classes

| Classe | Visites | Devis |
|---|---:|---:|
| A | 1 (V5) | 0 |
| B | 1 (V4) | 0 |
| C | 1–2 (V2, doute V4/V5) | 1 paire Q3–Q4 |
| D | 3 (V6–V8) | 3 (Q2–Q4) |
| E | 3 (V1–V3 démo) | 4 (Q1 + Q5–Q7) |

---

## 4. Procédure de rattachement (quand autorisé)

1. Environnement de **test isolé** d’abord si écriture.  
2. Ouvrir le chantier cible → **Identité du chantier** → suggestions orphelines.  
3. Vérifier org, absence d’autre `projectId`, devis lié non ambigu.  
4. `POST /api/projets/[id]/orphan-visits` avec `{ visitId, confirm: true }` uniquement.  
5. Pour devis : utiliser les flux commercial existants de liaison projet (pas d’auto SQL).  
6. Journaliser la décision (qui / quand / pourquoi).  
7. Ne jamais fusionner deux chantiers ni déduire le client depuis le titre.

---

## 5. Données à conserver en l’état

- Les 5 visites déjà liées et les 13 devis déjà liés.  
- Toutes les PrepStudy / PrepSchedulePlan (déjà rattachées).  
- Orphelines classe **E** tant qu’aucune campagne de nettoyage démo n’est validée.  
- Devis VALIDATED sans projet (Q2–Q4) : **ne pas supprimer** — valeur commerciale.
