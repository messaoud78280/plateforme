# BeWork | Phase 5 — Protocole de recette fonctionnelle

**Date** : 14 décembre 2026  
**Objectif** : valider en interface les livrables Phase 5 (identité chantier, cohérence, orphelines, gardes patch)  
**Statut Phase 5** : code sur `main` (`b2180493`) — **validation fonctionnelle encore à faire**  
**Écritures** : uniquement sur **environnement de test isolé** (org démo / copie) — jamais en production métier sans consigne explicite

Prérequis :

- Compte conducteur / manager sur org de test.  
- Au moins 2 chantiers distincts dans la **même** org.  
- Accès à une 2ᵉ organisation (ou compte) pour les tests d’isolation.  
- Idéalement credentials Prisma locaux réparés (sinon API UI suffit).

---

## Bloc R1 — Panneau Identité du chantier

| ID | Page / navigation | Action | Résultat attendu | Critère de réussite |
|---|---|---|---|---|
| R1.1 | `/dashboard/projets` → ouvrir un chantier | Localiser la signature chantier | Bouton / entrée **Identité du chantier** visible | Contrôle présent sans erreur console |
| R1.2 | Fiche chantier | Ouvrir le panneau Identité | Drawer avec rubriques : générales, client/intervenants, adresses, équipe, travaux, documents, cohérence, suggestions | Toutes les sections s’affichent (même vides) |
| R1.3 | Panneau ouvert | Lire « Client » | Soit un libellé ExternalOrg / label autorisé, soit **À définir** / manquant — **jamais** un user INTERNAL présenté comme client commercial | Conforme `party-labels` / Phase 5 |
| R1.4 | Panneau | Lire rôles portail vs client | Distinction visible compte plateforme ≠ client commercial | Texte ou champs distincts |
| R1.5 | Panneau | Fermer / rouvrir | Données stables, pas d’écriture | Rechargement = mêmes infos |

---

## Bloc R2 — Alertes d’incohérence

| ID | Préparation (test isolé) | Action | Résultat attendu | Critère |
|---|---|---|---|---|
| R2.1 | Chantier sans responsable | Ouvrir Identité | Alerte type A_COMPLETER responsable | Sévérité visible, consultation dossier **non** bloquée |
| R2.2 | Chantier sans client commercial | Identité | Alerte client manquant | CTA ou message d’action |
| R2.3 | Devis ambigu (plusieurs sans référence de lot) si reproductible | Identité / dossier | Alerte ambiguïté devis — pas de choix silencieux | Pas de devis « inventé » |
| R2.4 | Fiche suivi sur ancien plan (si cas test) | Identité | Alerte révision planning | `blocksAction` limité à l’action concernée |

---

## Bloc R3 — Suggestions de visites orphelines

| ID | Navigation | Action | Résultat attendu | Critère |
|---|---|---|---|---|
| R3.1 | Chantier org A ayant une orpheline suggérable (ex. classe A plan P0.3) | Identité → suggestions | Liste de propositions **sans** rattachement auto | IDs visit visibles / ouvrables |
| R3.2 | Chantier sans candidat | Suggestions | Liste vide ou message neutre | Pas d’erreur |
| R3.3 | Comparer 2 chantiers même adresse (org test) | Suggestions sur chacun | Pas d’absorption croisée automatique | Conforme P0.1 |

---

## Bloc R4 — Rattachement proposé (écriture = org test seulement)

| ID | Navigation | Action | Résultat attendu | Critère |
|---|---|---|---|---|
| R4.1 | Suggestion orpheline | Lancer prévisualisation / écran de confirmation | Demande de **confirm: true** explicite | Pas d’écriture au simple clic « voir » |
| R4.2 | Confirmer rattachement sur org test | Valider | `projectId` de la visite = chantier cible ; suggestion disparaît | Vérifier fiche visite |
| R4.3 | Visite déjà sur un **autre** chantier | Tenter rattachement | **Refus** serveur | Message métier clair |
| R4.4 | Visite d’une **autre** organisation | Tenter via API/UI | Refus isolation | Aucune modification |

---

## Bloc R5 — Preview / contrôles avant validation (patches)

| ID | Contexte | Action | Résultat attendu | Critère |
|---|---|---|---|---|
| R5.1 | Chantier test + contexte ChatGPT | Analyze / preview patch | `allowedTargetIds` appliqués côté serveur ; aperçu impacts | Pas d’écriture à la preview |
| R5.2 | Patch visant un autre `project_id` | Commit | Refus `PROJECT_MISMATCH` | Données inchangées |
| R5.3 | Rejouer le même patch | Commit | `DUPLICATE_PATCH` ou équivalent | Pas de doublon |
| R5.4 | Devis accepté (si disponible en test) | Patch modification lignes | Protection devis | Pas d’écrasement |
| R5.5 | Contexte identité | Tenter de modifier identité via patch | Refus / garde `project_identity_guard` | Identité intacte |

---

## Bloc R6 — Séparation deux chantiers (même org)

| ID | Action | Résultat attendu | Critère |
|---|---|---|---|
| R6.1 | Ouvrir chantier 1 puis 2 | Identités, devis, métrés distincts | Aucun mélange de lignes |
| R6.2 | Suggestion orpheline sur chantier 1 | N’apparaît pas comme liée au chantier 2 tant que non confirmée | Isolation ID |
| R6.3 | Modifier titre chantier 1 | Chantier 2 inchangé | Non-régression P0.1 |

---

## Bloc R7 — Séparation deux entreprises

| ID | Action | Résultat attendu | Critère |
|---|---|---|---|
| R7.1 | Session org A : lister projets | Uniquement org A | ACL |
| R7.2 | Tenter URL directe projet org B | 404 / refus | Pas de fuite |
| R7.3 | Patch / orphan-visits cross-org | Refus `ORGANIZATION_MISMATCH` / équivalent | Aucune écriture |

---

## Bloc R8 — Conservation des données existantes

| ID | Action | Résultat attendu | Critère |
|---|---|---|---|
| R8.1 | Parcourir dossier déjà lié (métré/devis/planning) | Liens PrepQuote / schedule préservés | Compteurs stables |
| R8.2 | Ouvrir Identité seule | Aucun changement DB | `updatedAt` entités métier inchangés |
| R8.3 | Refuser une suggestion | Orpheline reste orpheline | `projectId` null conservé |

---

## Grille de décision validation Phase 5

| Résultat | Décision |
|---|---|
| R1–R3 + R6–R8 OK, R4–R5 OK sur org test | **Phase 5 validée fonctionnellement** → journal à mettre à jour |
| Échec isolation (R6/R7) | **Bloquant** — ne pas lancer P1 |
| Échec UX mineur (libellés) | Valider sous réserve → tickets P3 |
| Prod inaccessible / pas d’org test | Reporter validation ; ne pas déclarer Phase 5 validée |

---

## Hors scope de cette recette

- Rattachement de masse des 8+7 orphelins en production.  
- Migration `ProjectParty`.  
- Correction des 18 `clientId` INTERNAL.  
- Redéploiement Railway.
