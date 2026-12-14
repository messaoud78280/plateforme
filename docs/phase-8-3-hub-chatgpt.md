# Phase 8.3 — Hub « Travailler avec ChatGPT »

> Développement local. Aucun build Next complet, migration, push ni déploiement.  
> Réutilise Phase 8.1 (contexte autonome) et Phase 8.2 (`routeImportPayload`).

---

## 1. Fonctionnalités réalisées

| Fonction | Détail |
|---|---|
| Espace central chantier | Page `/dashboard/projets/[id]/chatgpt` |
| Bouton en-tête dossier | « Travailler avec ChatGPT » dans `ProjectSignature` |
| Progression | Préparer → Importer → Vérifier (+ Historique) |
| 7 missions opérationnelles | Cartes FR sans jargon de formats |
| Identité chantier permanente | Nom, réf., client, adresse, statut, actualisation |
| Niveaux de détail | Essentiel / Standard (défaut) / Détaillé |
| Demande personnalisée | Appendée après le contexte autonome |
| Copie contexte | `buildAutonomousClipboard` + toast / copie manuelle |
| Lien ChatGPT | Ouverture externe (jamais d’envoi auto) |
| Import commun | Zone collage + presse-papiers + fichier JSON |
| Analyse | `POST /api/bework-import/analyze` → `routeImportPayload` |
| Correction | `buildInstructionsToCopyBack` + conservation mission/chantier |
| Preview harmonisée | Résumé 8.2 + boutons preview/commit modules existants |
| Historique | Lecture `BeworkUniversalPatch` + `PrepImport` + `PrepQuoteTransfer` (ChatGPT) + `PrepSchedulePlan` V2 |
| Deep-links | `?mission=&visitId=&studyId=&entityId=&section=&step=` |

---

## 2. Composants créés

### Lib

- `src/lib/chatgpt-hub/mission-ui.ts`
- `src/lib/chatgpt-hub/append-user-demand.ts`
- `src/lib/chatgpt-hub/context-summary.ts`
- `src/lib/chatgpt-hub/load-hub-snapshot.ts`
- `src/lib/chatgpt-hub/load-hub-history.ts`
- `src/lib/chatgpt-hub/index.ts`
- `src/lib/chatgpt-hub/chatgpt-hub.test.ts`

### UI

- `src/components/chatgpt-hub/ChatgptHubWorkspace.tsx`
- `src/app/dashboard/projets/[id]/chatgpt/page.tsx`

### API

- `GET /api/projets/[id]/chatgpt-hub/bootstrap`
- `POST /api/projets/[id]/chatgpt-hub/context`
- `GET /api/projets/[id]/chatgpt-hub/history`

### Modifiés (accès)

- `ProjectSignature` (+ slot bouton)
- Fiche `dashboard/projets/[id]/page.tsx`
- `ChantierDossierNavHost` → hub
- `ProjectPreparationOverview` → hub (métré / devis / planning ChatGPT)
- `BeworkPatchToolbar` → hub si `projectId` présent
- `SiteVisitSimpleClient` → liens hub visite / métré

Les modales module historiques (`QuoteCreateFromChatgptModal`, etc.) restent dans le code pour non-régression / fallback hors dossier, mais les actions ChatGPT du dossier ouvrent le hub.

---

## 3. Accès réellement branchés

| Entrée | Mission présélectionnée |
|---|---|
| Bouton signature chantier | Aucune (choix dans le hub) |
| Lien au-dessus de la nav dossier (préparation) | Aucune (choix dans le hub) |
| Préparation · métré ChatGPT | `create_takeoff_from_visit` |
| Préparation · devis ChatGPT | `create_quote_from_takeoff` |
| Préparation · planning ChatGPT | `create_planning_v2` |
| Toolbar patch (métré/devis/planning/appro/visite…) | `modify_section` / `planning_only` / `supply_research` selon section |
| Visite liée · compléter | `fill_visit` |
| Visite liée · préparer métré | `create_takeoff_from_visit` |
| Approvisionnements (toolbar) | `supply_research` |
| Étude de prix / devis (toolbar) | `modify_section` (QUOTE) |

---

## 4. Missions opérationnelles

Toutes les 7 missions Phase 8.1 sont proposées :

1. Compléter une visite technique  
2. Créer un métré depuis une visite  
3. Créer un devis depuis un métré  
4. Générer un planning prévisionnel  
5. Étudier les besoins en approvisionnement  
6. Modifier une partie du chantier  
7. Modifier uniquement le planning  

Disponibilité affichée selon données réelles (visite, métré, planning…).  
Aucune mission 8.4+ (chiffrage multi-modules, mémoire entreprise) n’est présentée comme opérationnelle.

---

## 5. Limitations restantes

- Preview « riche » avant/après ligne à ligne dépend encore des APIs module ; le hub affiche d’abord le résumé 8.2 puis appelle preview/commit existants.
- Historique = sources persistantes uniquement (pas les collages refusés). Les CREATE devis/métré/planning sont inclus s’ils ont laissé une trace (`PrepQuoteTransfer` / `PrepImport` / plan V2).
- Idempotence runtime : message explicite si doublon non certain après redémarrage.
- Visite sans chantier rattaché : conserve le parcours modal legacy pour le métré.
- Pas de capture d’écran automatisée dans cet environnement (recette visuelle manuelle ci-dessous).
- Mémoire entreprise (Niveau 2) et enveloppe multi-payloads : hors scope (Phase 8.4 / 8.5).

---

## 6. Tests

```bash
node --import tsx src/lib/chatgpt-hub/chatgpt-hub.test.ts
node --import tsx src/lib/bework-import/route-import.test.ts
```

| Cas | Résultat |
|---|---|
| 7 missions FR sans jargon | OK |
| Deep-link hub | OK |
| Demande personnalisée appendée | OK |
| Récapitulatif dynamique | OK |
| Import devis VRD 5 lignes | OK READY_FOR_PREVIEW |
| JSON erroné + instructions | OK |
| JSON corrigé | OK |
| Mauvais contexte | OK |
| Doublons runtime | OK |
| Erreur connexion simulée | OK |
| Non-régression routeur 8.2 (21) | OK |

**Non exécuté ici** : build Next · navigation navigateur réelle · accessibilité clavier manuelle · mobile device farm · écriture production.

---

## 7. Protocole de recette visuelle

### Recette locale isolée (fixtures VRD — sans auth DB)

Serveur : `npm run dev` (une instance, `127.0.0.1:3000`).

**URL exacte :** [http://127.0.0.1:3000/recette/phase-8-3](http://127.0.0.1:3000/recette/phase-8-3)

Composant réel `ChatgptHubWorkspace` · fixtures Phase 8.1 · analyse `routeImportPayload` · écriture désactivée.  
Page et APIs `/api/recette/phase83/*` absentes en production.

JSON de test : `docs/phase-8-2-exemple-json-errone-quote.json` · `docs/phase-8-1-reponse-chatgpt-vrd-quote.json`.

### Sur un chantier authentifié

1. Ouvrir un dossier chantier de test (non prod).  
2. Vérifier le bouton bleu « Travailler avec ChatGPT » dans l’en-tête.  
3. Ouvrir le hub — identité chantier visible en haut.  
4. Sélectionner « Créer un devis depuis un métré » (si métré présent).  
5. Niveau Standard · saisir une demande facultative · Copier le contexte.  
6. Ouvrir ChatGPT manuellement · coller · récupérer JSON.  
7. Étape Importer · coller · Analyser.  
8. Cas erreur : coller `docs/phase-8-2-exemple-json-errone-quote.json` · Copier les corrections · recoller JSON corrigé.  
9. Vérifier READY_FOR_PREVIEW · Prévisualisation détaillée · **ne pas** committer en prod.  
10. Onglet Historique · contrôler qu’aucun faux historique n’apparaît.  
11. Réduire la fenêtre (mobile) · vérifier lisibilité et boutons.  
12. Tabulation clavier sur missions / boutons principaux.  
13. Fermer sans valider · aucune écriture.

### Captures

Non générées automatiquement (contrainte environnement). À prendre localement :

- En-tête + bouton hub  
- Liste des missions  
- Étape Préparer avec récap  
- Étape Importer + message correction  
- Étape Vérifier  

---

## 8. Décision attendue

Valider la Phase 8.3 avant :

- Phase 8.4 (chiffrage multi-modules / enveloppe)  
- Phase 8.5 (mémoire entreprise)

Aucun démarrage de ces phases sans votre feu vert.
