# Phase 8 — Plan d’implémentation progressif

> Développement **après validation** de cet audit.  
> Aucune migration destructive. Aucun déploiement dans cette étape.  
> Contrainte Mac : pas de builds inutiles ; tests unitaires ciblés d’abord.

---

## 1. Objectif produit

Éliminer la réexplication permanente de BeWork à ChatGPT, en s’appuyant sur :

1. Contexte autonome (niveaux 1–4)  
2. Enveloppe / routeur communs  
3. Hub « Travailler avec ChatGPT »  
4. Fiabilité d’import homogène  

Sans casser les formats déjà en production.

---

## 2. Phasage recommandé

### Phase 8.0 — Gel & cartographie (fait : cet audit)

- Inventaire formats / UI / protections  
- Architecture retenue  
- **Livré** : 5 docs `docs/phase-8-*.md`  
- **Critère de sortie** : validation métier + technique de l’architecture

### Phase 8.1 — Socle instructions + builder autonome (sans UI hub)

| Travail | Détail | Risque |
|---|---|---|
| `permanent-rules.ts` | Niveau 1 versionné, source unique | Faible |
| `buildAutonomousClipboard` | Assemble N1 + N3 scoped + N4 mission | Moyen (taille) |
| Catalogue `missions/*.ts` | 6–8 missions prioritaires | Faible |
| Brancher sur contextes existants | Takeoff/Quote/Planning/Supply/Visit | Moyen |
| Tests taille + absence secrets | Fixtures fictives | Faible |

**Non inclus** : nouvel format destructif, migration DB, API IA.

**Critère** : copier une mission TAKEOFF ou QUOTE produit un clipboard autonome ; import inchangé.

### Phase 8.2 — Routeur d’import + correction loop

| Travail | Détail |
|---|---|
| `routeImportPayload` | Détecte format, délègue parsers existants |
| Adapters legacy UX | Messages clairs schedule_bundle / quote_patch / metre_context |
| `instructions_to_copy_back` | Scénario J |
| Durcir org/project sur CREATE bundles | Aligné patch |
| Idempotence bundles | proposal_id / content hash |

**Critère** : scénarios G, H, I, J verts en tests.

### Phase 8.3 — Hub UI « Travailler avec ChatGPT » (livré localement)

| Travail | Détail |
|---|---|
| Page / panneau dossier chantier | `/dashboard/projets/[id]/chatgpt` + bouton signature |
| Historique imports / patches | Lecture `BeworkUniversalPatch` |
| Comparer avant/après | Résumé 8.2 + preview/commit modules |
| Raccourcis modules | Deep-link mission préremplie |

**Critère** : scénario E possible sans doc externe.  
**Doc** : `docs/phase-8-3-hub-chatgpt.md` — en attente de validation métier.

### Phase 8.4 — Mission chiffrage anticipé (multi-payloads)

| Travail | Détail |
|---|---|
| `bework_exchange_response_v1` | Enveloppe **transport** uniquement |
| Preview multi-modules | Validation sélective (planning sans devis, etc.) |
| Lien quantité → planning/appro | S’appuyer sur impact engine |

**Critère** : scénarios C, D, F.

### Phase 8.5 — Mémoire entreprise (Niveau 2) + nettoyage legacy UI

| Travail | Détail |
|---|---|
| Slice org (rendements, coûts, lib refs) | Droits + exclusions confidentialité |
| Masquer / rediriger legacy patch UI | Vers hub + patch universel |
| Déprécier `metre_chatgpt_context_v1` | Redirect |
| Planning : CREATE = v2 only en UX | v1/bundle en adapter lecture |

**Critère** : utilisateur ne voit plus qu’un chemin principal.

### Phase 8.6 — Missions avancées (plus tard)

- CREATE chantier depuis demande NL (si validé)  
- Avenants / TS  
- Situations / rentabilité / réception  
- Pont API modèle (optionnel)

---

## 3. Ordre de priorité missions (8.1)

1. `modify_section` (patch universel — déjà le cœur)  
2. `create_takeoff_from_visit`  
3. `create_quote_from_takeoff`  
4. `create_planning_v2`  
5. `supply_research`  
6. `fill_visit`  
7. `planning_only`  
8. `chiffrage_anticipe` (dès 8.4)

---

## 4. Plan de tests (non-régression)

| ID | Scénario | Type |
|---|---|---|
| T-A | Demande NL → (plus tard) create project | fictif |
| T-B | Visite → prep_bundle | unitaire + intégration légère |
| T-C | Métré → quote + schedule + supply enveloppe | 8.4 |
| T-D | update qty → impacts | impact-engine existant + extension |
| T-E | Nouvelle conversation : clipboard contient N1 | assert strings/keys |
| T-F | Patch PLANNING n’altère pas quote lines | commit test |
| T-G | Même patch_id 2× → DUPLICATE | existant |
| T-H | project_id différent → MISMATCH | existant + CREATE |
| T-I | schedule_bundle collé → message adapter | UI/parse |
| T-J | JSON invalide → correction copy-back | nouveau |
| T-ORG | Deuxième chantier distinct | obligatoire règle chantier |
| T-SEC | Pas de secret / IBAN dans clipboard | grep assert |

Exécuter les tests **existants** `bework-patch`, `bework-context`, `schedule-domain` à chaque sous-phase.  
**Pas de build Next** sauf validation UI 8.3 sur machine avec espace disque.

---

## 5. Risques de régression

| Risque | Probabilité | Mitigation |
|---|---|---|
| Clipboard trop gros → échec collage ChatGPT | Haute | Budgets mission + includeLines false |
| Champs additifs cassent un parseur strict client | Faible | Champs additifs ; parsers permissifs |
| Enveloppe multi-payload mal commitée | Moyenne | Preview sélectif ; commit atomique par payload |
| Masquer legacy trop tôt | Moyenne | Feature flag + redirection douce |
| Fuite PII dans Niveau 2/3 | Moyenne | Allowlist champs + tests SEC |
| Double application CREATE devis | Moyenne | fingerprint / proposal_id |
| Confusion `exchange_response` vs nouveau silo | Haute si mal nommé | Doc : enveloppe transport only |
| Perf `buildProjectContext` | Moyenne | Cache requête + scoped builders |
| Stockage Mac (.next) | Haute si builds | Pas de build en 8.1–8.2 |

---

## 6. Estimation effort (indicatif)

| Sous-phase | Effort relatif |
|---|---|
| 8.1 Socle clipboard | M |
| 8.2 Routeur + correction | M |
| 8.3 Hub UI | L |
| 8.4 Chiffrage anticipé | L |
| 8.5 Niveau 2 + legacy cleanup | M |
| 8.6 Avancé | XL |

M ≈ quelques jours ciblés · L ≈ 1–2 semaines · XL = chantier produit.

---

## 7. Critères de validation métier (avant merge 8.1+)

1. Une nouvelle conversation ChatGPT comprend BeWork **sans** doc externe.  
2. L’utilisateur n’explique que sa demande chantier.  
3. Preview obligatoire avant toute écriture.  
4. Planning + appro possibles **avant** acceptation devis.  
5. Import autre chantier / doublon / legacy / invalide = comportement sûr + message actionnable.  
6. Aucun secret dans le clipboard par défaut.  
7. Formats production (`patch`, `prep_bundle`, `quote_bundle`, `schedule_ai_v2`) toujours importables.

---

## 8. Hors scope immédiat (rappel)

- Migration Supabase / Phase 7 prod (suspendue côté priorité)  
- Abonnement API OpenAI intégré  
- Suppression des formats legacy (adapters seulement)  
- Refonte métier hors communication ChatGPT  

---

## 9. Décision attendue du commanditaire

Valider :

1. Architecture « étendre `bework_chatgpt_context_v1` + enveloppe transport »  
2. Priorité 8.1 → 8.2 → 8.3 → 8.4  
3. Missions prioritaires listées  
4. Autorisation de commencer le développement **après** ce feu vert  

Aucun commit / push / déploiement pour cette étape d’audit.
