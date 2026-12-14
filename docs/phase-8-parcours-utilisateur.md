# Phase 8 — Parcours utilisateur BeWork ↔ ChatGPT

> Audit + conception — sans développement.  
> Objectif : localiser pertes, doublons, ressaisies et flous sur le cycle de vie chantier.

---

## 1. Principe terrain

Un conducteur ne doit **jamais** réexpliquer BeWork à ChatGPT.  
Il doit pouvoir :

1. Ouvrir le dossier chantier  
2. Choisir une mission  
3. Copier un contexte **autonome**  
4. Poser **uniquement** sa demande métier  
5. Coller un JSON  
6. Voir un **avant / après**  
7. Valider ou annuler  

Aujourd’hui : étapes 1–2 et 5–7 existent **par module**, mais 3–4 sont **incomplets** (contexte souvent sectionnel, pas autonome).

---

## 2. Matrice des étapes métier × ChatGPT

Légende maturité ChatGPT : **A** actif fiable · **P** partiel · **L** legacy/gated · **Ø** absent · **R** risque perte

| Étape métier | Création UI | Contexte ChatGPT | Retour JSON | Preview | Commit contrôlé | Lacunes / pertes |
|---|---|---|---|---|---|---|
| Création chantier | Oui (UI) | Ø | Ø | — | — | Pas de bundle « create project » ; réexplication identité |
| Analyse demande client | Partiel (visite/notes) | P | survey / notes | P | P | Demande libre non structurée dans un protocole unique |
| Visite technique | Oui | A (`site_survey` / VISIT patch) | survey / patch | A | A | Contraintes / findings parfois absents du contexte MODIFY |
| CR de visite | Oui (docs) | A (REPORT/NOTICE) | site_report / patch | A | A | Confusion CR vs Notice ; prompts peu distincts |
| Métré | Import + UI | A CREATE prep_bundle / MODIFY patch | prep_bundle / patch | A | A | CREATE nécessite visite **ou** devis **ou** import ; pas « depuis demande seule » fluide |
| Quantitatif | Via métré | A | lié prep | A | A | Rôles quote/indicator/logistics à rappeler à ChatGPT |
| Étude de prix / déboursé | Partiel (library, paste) | P | paste hors bework_* | P | P | Hors protocole chantier ; pas dans contexte autonome |
| Bibliothèque ouvrages | Admin / dico | P | JSON dico | P | P | Séparé du dossier chantier |
| Devis commercial | Oui | A CREATE quote_bundle / MODIFY patch | quote_bundle / patch | A | A | Legacy quote_patch encore visible ; totaux JSON non vérité |
| Planning prévisionnel **avant acceptation** | Oui (V2) | A schedule_ai_v2 | schedule_ai_v2 | A | A | **Triple format** ; peu lié au devis DRAFT dans un seul flux |
| Main-d’œuvre | Via planning / prep | P | schedule / patch | P | P | Crew JSON ; peu exposé en mission dédiée |
| Matériel / engins | Via prep resources / planning | P | legacy resources converti | P | P | Pas de mission ChatGPT claire « engins » |
| Approvisionnements **dès chiffrage** | Hub SUPPLY | A (SUPPLY patch) | patch | A | A | Existe, mais **pas déclenché** depuis CREATE devis / métré |
| Consultations fournisseurs | SUPPLY | A | patch add_supplier/offer | A | A | Recherche URL manuelle ChatGPT — OK métier |
| Commandes | Partiel | Ø/P | — | — | — | Peu/pas de protocole ChatGPT dédié |
| Planning d’exécution | Planning + suivi | A MODIFY PLANNING | patch | A | A | Doit préserver devis/métré (ops ciblées) |
| Suivi de chantier | Follow-up | A FOLLOW_UP | patch | A | A | Typologie / alertes Phase 7 — hors JSON |
| Travaux supplémentaires / avenants | Devis versions | P | patch / nouveau devis | P | P | Pas de mission « avenant » packagée |
| Situations de travaux | Partiel | Ø | — | — | — | Hors pipeline ChatGPT actuel |
| Rentabilité | Partiel UI | Ø | — | — | — | Calculs internes ; pas d’export mission |
| Réception / réserves | Docs / follow-up | P | report / patch | P | P | Pas de format PV réserves ChatGPT dédié |
| Clôture chantier | UI statut | Ø | — | — | — | Pas de protocole |

---

## 3. Parcours réel aujourd’hui (utilisateur)

### 3.1 Nouveau chantier VRD (Scénario A cible)

**Aujourd’hui**

1. Créer projet en UI BeWork (obligatoire)  
2. Éventuellement visite autonome ou liée  
3. Pour métré : modal CREATE → copier contexte → ChatGPT → `prep_bundle`  
4. Pour devis : autre modal → autre contexte → `quote_bundle`  
5. Pour planning : encore un autre modal → `schedule_ai_v2`  
6. Appro : section séparée → patch SUPPLY  

**Pertes / friction**

- Réexpliquer BeWork à chaque nouvelle conversation ChatGPT  
- Changer de format (`prep` vs `quote` vs `schedule_ai_v2` vs `patch`)  
- Identifiants (`project_id`, `entity_id`, `base_version`) à préserver sans les voir clairement  
- Planning / appro **avant acceptation** possibles techniquement, mais **parcours non unifié**

### 3.2 Modification quantité après devis (Scénario D)

**Aujourd’hui**

1. Toolbar TAKEOFF → contexte → `bework_patch_v1` `update_parameter` / `update_line`  
2. Impact engine simule devis / planning  
3. Si devis ACCEPTED → protection (SAFE_PARTIAL / blocage selon cas)  
4. Sync planning / appro **pas automatique** — utilisateur doit rappeler ChatGPT ou relancer SUPPLY  

**Pertes**

- Conséquences appro / planning visibles partiellement en preview impact, **pas packagées** en mission « cascade »  
- Risque de ressaisie manuelle des besoins matériaux

### 3.3 Nouvelle conversation ChatGPT (Scénario E)

**Aujourd’hui**

- Contexte sectionnel : ChatGPT reçoit la **section** (TAKEOFF, QUOTE…) + contrat patch  
- **Manque** : règles permanentes BeWork, mémoire entreprise, historique décisions, étapes déjà validées, missions possibles  

→ L’utilisateur doit coller des docs (`BEWORK_CHATGPT_MASTER_PROMPT_V1.md`, instructions prep…) **à la main**.

---

## 4. Points de perte / duplication / mauvaise interprétation

| Symptôme | Cause technique | Impact métier |
|---|---|---|
| « ChatGPT ne connaît pas BeWork » | Pas de Niveau 1 dans le clipboard | Réexplication permanente |
| Coller le contexte au lieu du JSON | UX confuse (surtout Planning V2) | Erreur d’import, perte de temps |
| Format legacy collé | schedule_bundle / quote_patch / prep_patch / metre_context | Refus ou mauvais moteur |
| Mauvais chantier | Contexte sans garde forte côté CREATE bundles | Risque import croisé (partiellement couvert en patch) |
| Doublon import | patch_id OK en universel ; bundles CREATE moins homogènes | Doublons d’études / lignes |
| Quantité « inventée » | Instructions dispersées ; ChatGPT ignore provenances | Litige / plus-value |
| Champ absent = suppression | Comportement patch : ops explicites (bon) ; bundles CREATE peuvent recréer | Selon format |
| Devis accepté écrasé | Protections impact présentes | OK pipeline universel — à étendre à tous les imports |
| Planning sans toucher devis | Ops PLANNING ciblées existent | OK si mission claire ; sinon ChatGPT propose trop large |
| Appro avant acceptation | SUPPLY indépendant du statut devis | Fonctionnel mais non guidé |

---

## 5. Exigence métier clé — chiffrage anticipé

> Le planning prévisionnel et les besoins d’approvisionnement doivent pouvoir être étudiés **dès le chiffrage**, **avant** acceptation du devis.

**État actuel**

| Capacité | Existe ? | Guidage utilisateur |
|---|---|---|
| Créer planning sur devis DRAFT / métré | Oui (Planning V2) | CTA préparation chantier |
| Étudier SUPPLY sans devis accepté | Oui (hub projet) | Section séparée |
| Un seul contexte « chiffrage complet » (métré + devis + planning + matériaux) | **Non** | Manquant Phase 8 |
| Impact « quantité change → planning + appro » | Partiel (impact engine) | Pas de mission dédiée |

**Cible parcours**

Mission ChatGPT : **« Étude de chiffrage anticipée »**  
→ contexte unique (niveaux 1–4)  
→ réponse multi-payloads sous **enveloppe commune** (voir architecture)  
→ preview multi-modules  
→ validation sélective (ex. valider planning sans valider devis).

---

## 6. Espace UI cible — « Travailler avec ChatGPT »

Emplacement : **dossier chantier** (nav principale), plus raccourcis module.

| Action | Comportement |
|---|---|
| Copier le contexte du chantier | Assemble N1–N3 + résumé état |
| Choisir une mission | Charge N4 (schéma + expected_output) |
| Copier les instructions complètes | Clipboard autonome |
| Importer une réponse JSON | Routeur de format (adapters) |
| Analyser / Comparer / Valider | Réutilise analyze → preview → commit |
| Historique | `BeworkUniversalPatch` + imports bundles |
| Reprendre une étude | Recharge fingerprint / mission précédente |

Conserver les toolbars module (TAKEOFF, QUOTE, SUPPLY…) comme **raccourcis** vers la même mission pré-sélectionnée.

---

## 7. Scénarios A–J — résultats d’étude (fictifs)

Données fictives : org « Entreprise Démo VRD », chantier « Lotissement Les Pins — VRD », project_id `prj_demo_pins`.

| ID | Scénario | Résultat attendu architecture | Comportement actuel | Écart |
|---|---|---|---|---|
| A | Créer chantier depuis demande NL | Mission CREATE_PROJECT (à concevoir) ou UI + visite | UI seule | Gros |
| B | Métré depuis CR visite | Mission CREATE_TAKEOFF liée visit_id | Existe (modal) | Moyen (autonomie) |
| C | Devis + planning + matériaux depuis métré | Mission multi-module sous enveloppe | 3 parcours séparés | Gros |
| D | Qty change → impacts planning/appro | Patch + impact + propositions liées | Impact partiel | Moyen |
| E | Nouvelle conversation sans historique | Contexte autonome N1–N4 | Section seul | Gros |
| F | Planning only | Patch PLANNING / schedule_ai scoped | Possible si bien prompté | Moyen |
| G | Même JSON 2× | DUPLICATE / idempotence | OK patch ; variable bundles | Moyen |
| H | JSON autre chantier | PROJECT_MISMATCH | OK patch ; à durcir CREATE | Moyen |
| I | Ancien format | Adapter legacy | Partiel (prep convert, schedule warn) | Moyen |
| J | JSON invalide | Erreurs structurées + **texte de correction à recopier** | Erreurs UI techniques variables | Moyen |

---

## 8. Causes racines des pertes de contexte

1. **Pas de Niveau 1 (règles permanentes)** dans le clipboard.  
2. **Pas de Niveau 2 (entreprise)** branché (rendements, coûts, bibliothèque).  
3. Niveau 3 **tronqué** à la section ouverte.  
4. **Multiplicité des expected_output** sans routeur UX.  
5. Documents d’instructions **hors produit** (markdown docs).  
6. Legacy UI qui enseigne d’anciens formats.  
7. CREATE chantier / avenant / situation **hors protocole**.

---

## 9. Ce que l’utilisateur doit pouvoir coller demain

```
[Contexte BeWork autonome — généré]
+ 
[Une phrase métier]
« Propose le métré VRD + une esquisse planning et la liste matériaux, sans accepter le devis. »
```

Aucune explication technique supplémentaire.
