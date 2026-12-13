# BeWork | Phase 4 — Intégrité chantier (P0.1 + P0.4)

Date : 13 décembre 2026  
Statut : **validée client** (sous réserve contrôles complémentaires) — finalisations dans Phase 5  
Périmètre autorisé : P0.1 (rattachement par IDs) + P0.4 (contextes / patches ChatGPT).  
Hors périmètre : P0.2 identité client, migrations Prisma, données MOREL/prod, push, deploy.

---

## 1. Corrections réalisées

### P0.1 — Rattachement par identifiants stables

| Avant | Après |
|---|---|
| `resolveProjectVisit` pouvait choisir une visite orpheline via adresse (CP + n°) puis tokens titre | Résolution **uniquement** par `visit.projectId` ou visite orpheline + `commercialQuoteId` d’un devis du chantier |
| Plusieurs devis sans `referenceQuoteId` → premier devis non annulé | Un seul devis actif → OK ; plusieurs sans référence de lot → `null` (pas de choix arbitraire) |
| Heuristique adresse mélangée à la résolution opérationnelle | `visitSharesSite` conservé + `suggestOrphanVisitsForProject` pour **propositions UI uniquement** |

### P0.4 — Sécurisation contextes / commit ChatGPT

| Avant | Après |
|---|---|
| Contrôle projet déjà présent, messages techniques | Messages métier + garde organisation explicite |
| Commit non-VISIT : `null !== null` pouvait laisser passer un projet manquant | Projet **obligatoire** des deux côtés pour les sections non VISIT |
| Ownership org/projet au commit peu explicite | `project.findFirst({ id, organizationId })` avant analyse |
| Cibles hors périmètre peu contrôlées en snapshot | `allowedTargetIds` + refus si `target.project_id` ≠ chantier ouvert |
| Analyse contextuelle sans org session | `sessionOrganizationId` → `ORGANIZATION_MISMATCH` |

Pipeline `bework_patch_v1` conservé (parse, impact, fingerprint, eligibility, protections devis).

---

## 2. Règles désormais appliquées par le code

1. Aucune écriture / rattachement définitif sur nom, titre, adresse, ville, « dernier consulté », « dernière version », fuzzy textuel.  
2. Une recherche textuelle peut **proposer** ; seul un ID confirmé rattache.  
3. Visite sans chantier : autorisée (`projectId` null) ; VISIT autonome reste commitable.  
4. Patch hors chantier ouvert → refus `PROJECT_MISMATCH`.  
5. Patch hors organisation de session → refus `ORGANIZATION_MISMATCH` / `CROSS_TENANT`.  
6. Version source obsolète → `VERSION_CONFLICT` (preview ≠ dispense de recontrôle au commit).  
7. Patch déjà appliqué → `DUPLICATE_PATCH`.  
8. Devis ACCEPTED / SENT / … → protégé (`isQuoteProtected`) — pas d’écrasement silencieux.  
9. Bibliothèques / paramètres org : non touchés.  
10. Aucune correction automatique des historiques ambigus (MOREL inclus).

---

## 3. Fichiers créés / modifiés

### Créés

- `src/lib/chantier/project-binding.ts` — gardes ID / org / ambiguïté  
- `src/lib/chantier/phase4-integrity-p0.test.ts` — scénarios 01–15  
- `docs/phase-4-integrite-chantier.md` (ce document)

### Modifiés

- `src/lib/chantier/preparation-inputs.ts` — resolve ID-only + suggestions  
- `src/lib/chantier/preparation-state.ts` — réexport `suggestOrphanVisitsForProject`  
- `src/lib/chantier/preparation-state.test.ts` — attentes P0.1  
- `src/lib/bework-patch/validate-context.ts` — org, cibles, messages  
- `src/lib/bework-patch/analyze.ts` — `sessionOrganizationId`  
- `src/lib/bework-patch/commit/commit-universal.ts` — ownership org + messages  
- `package.json` — script `test:phase4-integrity-p0`  
- `docs/suivi-evolutions-chantier.md`, `docs/plan-correction-parcours-chantier.md`, `docs/architecture-metier-chantier.md`

### Non modifiés (volontairement)

- Schéma Prisma, migrations, `.env`, données prod / MOREL  
- UI identité client (P0.2)  
- Design général

---

## 4. Tests ajoutés et résultats

Commande : `npm run test:phase4-integrity-p0`

| ID | Scénario | Attendu | Avant (observable) | Après | Résultat |
|---|---|---|---|---|---|
| 01 | 2 chantiers même client | Visites isolées par ID | Risque fusion orpheline | Isolé | **PASS** |
| 02 | Même adresse | Pas d’auto-rattachement ; suggestion OK | `visitSharesSite` pouvait résoudre | `null` + suggestions | **PASS** |
| 03 | Même intitulé | Pas d’auto-rattachement | Tokens titre | `null` | **PASS** |
| 04 | Visite sans chantier | Reste orpheline ; VISIT autonome OK | Absorption possible | Orpheline | **PASS** |
| 05 | Visite d’un autre chantier | Non résolue | Filtre ID (déjà) | `null` | **PASS** |
| 06 | Patch autre chantier | `PROJECT_MISMATCH` | Déjà partiel | Refus | **PASS** |
| 07 | Ancienne version métré | `VERSION_CONFLICT` | Déjà | Refus | **PASS** |
| 08 | Double application | `DUPLICATE_PATCH` | Déjà | Refus | **PASS** |
| 09 | Edit manuelle entre preview/commit | Conflit version | Fingerprint commit | `VERSION_CONFLICT` | **PASS** |
| 10 | Devis accepté | Protégé | Déjà Impact Engine | `isQuoteProtected` | **PASS** |
| 11 | Plusieurs lots | Quote via `referenceQuoteId` ; sinon null si ambigu | Premier devis | Strict | **PASS** |
| 12 | Suivi / ancienne révision | Conflit version | Déjà | Refus | **PASS** |
| 13 | Chantier vierge | Aucun héritage | Adresse pouvait importer | Vierge | **PASS** |
| 14 | Cross-org | `ORGANIZATION_MISMATCH` | Partiel | Refus explicite | **PASS** |
| 15 | 32 postes fictifs | Périmètre IDs ; ligne étrangère refusée | N/A | Isolé | **PASS** |

Autres exécutés avec succès : `preparation-state.test.ts`, `project-preparation-state.test.ts`, `bework-patch.test.ts`, `pipeline-contract-v1.test.ts`, `ui-messages.test.ts`.

**Non exécutés comme « réussis »** : tests SQL live / urban / C01 nécessitant Postgres (auth pooler invalide).

---

## 5. Risques résiduels

- L’UI de rattachement visite→chantier doit encore **consommer** `suggestOrphanVisitsForProject` (helper prêt ; pas de refonte UI dans cette phase).  
- `allowedTargetIds` n’est efficace que si l’appelant le remplit au preview/commit (API à brancher progressivement).  
- `resolveProjectQuote` retourne `null` si plusieurs devis sans référence de lot → certains écrans peuvent afficher « pas de devis » alors qu’il en existe plusieurs (comportement voulu ; UI doit forcer le choix).  
- Inventaire SQL historique (P0.3) toujours en attente.

---

## 6. Vérifications restantes (dès que Postgres répond)

1. Readonly MOREL : compter visites liées vs orphelines partageant CP+n°.  
2. Vérifier qu’aucun chemin d’écriture API ne recalcule encore un `projectId` via heuristique.  
3. Smoke preview/commit patch sur org de test (pas MOREL).  
4. Contrôler non-régression 32 postes démo en lecture seule.  
5. Brancher `sessionOrganizationId` + `allowedTargetIds` dans les routes preview si pas déjà propagés.

---

## 7. Procédure de retour arrière

1. Revenir aux commits Git antérieurs sur les fichiers listés §3 (pas de migration à annuler).  
2. Restaurer l’ancien `resolveProjectVisit` uniquement si un incident métier critique l’exige — **déconseillé** (réintroduit le flou).  
3. Les suggestions orphelines peuvent rester même en rollback partiel.

Aucune donnée production n’a été modifiée : rollback = code uniquement.

---

## 8. Recommandation Phase 5

Prioriser **P0.3** (inventaire SQL readonly) dès DB disponible, puis **P0.2** (identité client / conflits visibles) sans mutation historique.  
Ne pas lancer P1 (statuts / supply dates) avant validation de cette Phase 4.
