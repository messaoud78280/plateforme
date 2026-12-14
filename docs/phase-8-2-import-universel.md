# Phase 8.2 — Import universel JSON et correction assistée

> Développement local. Aucun build Next, migration appliquée, push ni déploiement.  
> Non-régression : `docs/phase-8-1-reponse-chatgpt-vrd-quote.json` accepté au premier passage.

---

## 1. Fonctionnalités développées

| Fonction | Détail |
|---|---|
| `routeImportPayload` | Routeur central — détection, délégation parseurs, gardes, résumé |
| Extraction collage | BOM, markdown, texte autour, multi-blocs (sélection obligatoire) |
| Mauvais contexte | Message métier unique + actions (pas de dump d’erreurs techniques) |
| `buildInstructionsToCopyBack` | Texte de correction à coller dans ChatGPT |
| Idempotence runtime | fingerprint canonique (indentation indépendante), patch_id, proposal_id |
| Gardes chantier/org | PROJECT_MISMATCH / ORGANIZATION_MISMATCH ; CREATE sans project_id → confirmation |
| Cross-module | Planning collé dans devis → `CROSS_MODULE_REDIRECT` (pas d’application auto) |
| Preview harmonisée | `HarmonizedPreviewSummary` (type, lignes, warnings, binding…) |
| Classification erreurs | JSON / contexte / version / auth / métier / **SERVER_DB** distinct |
| API analyse | `POST /api/bework-import/analyze` — lecture seule |
| Devis ACCEPTED | Import CREATE / patch devis refusé |

---

## 2. Formats reconnus

Tous les formats inventoriés Phase 8 (détecteur `detectFormatKind`) :

- Contextes : `bework_chatgpt_context_v1`, `bework_metre_chatgpt_context_v1`, `bework_quote_context_v1`, `bework_project_context_v1`
- Patch : `bework_patch_v1`, legacy `bework_quote_patch_v1` / `bework_prep_patch_v1`
- CREATE : `bework_quote_bundle_v1`, `bework_prep_bundle_v1`, `bework_schedule_ai_v2` / `v1`, `bework_schedule_bundle_v1`, `bework_technical_bundle_v1`, `bework_site_survey_v1`, `bework_site_report_v1`, `bework_ppsps_v1`
- Legacy convertibles : foundations / takeoff / workflow / resources / prep_legacy
- Internes : identity, global_metre

---

## 3. Formats réellement importables (délégation parseur)

| Format | Parseur | Statut |
|---|---|---|
| `bework_quote_bundle_v1` | `parseBeworkQuoteBundle` | Importable → preview |
| `bework_patch_v1` | `parseBeworkPatch` | Importable → preview |
| `bework_prep_bundle_v1` (+ legacy adapt) | `parsePrepJsonText` | Importable → preview |
| `bework_schedule_ai_v2` / `v1` | `parseAiScheduleBundle` | Importable → preview |
| `bework_schedule_bundle_v1` | `parseBeworkScheduleBundle` | Importable (warn si parcours V2) |
| `bework_site_survey_v1` | `parseSurveyJsonRaw` | Importable → preview |
| `bework_site_report_v1` / `ppsps` / `technical` | Structure acceptée | Orienté preview module dédié |
| Contextes ChatGPT | — | **Non importables** (WRONG_CONTEXT) |
| quote/prep patch legacy | — | **Refus** (gated → utiliser patch universel) |
| Formats internes | — | **Non importables** |

---

## 4. Protections mises en place

1. Pas de sélection arbitraire multi-blocs.  
2. Pas de modification silencieuse des quantités / prix / IDs (seules normalisations des parseurs existants).  
3. Mauvais contexte → message métier fixe.  
4. Org / chantier mismatch.  
5. CREATE sans `project_id` → note de binding + chantier ouvert confirmé (jamais déduit du client/adresse).  
6. Doublon content fingerprint / patch_id / proposal_id.  
7. Devis `ACCEPTED` bloqué.  
8. `simulateDbUnavailable` / erreur Prisma → classe `SERVER_DB`, message distinct de ChatGPT.  
9. Migration idempotence durable **documentée, non appliquée** : `docs/phase-8-2-migration-idempotence-proposal-id.md`.

---

## 5. Tests

```bash
node --import tsx src/lib/bework-import/route-import.test.ts
```

| # | Cas | Résultat |
|---|---|---|
| 1 | Devis VRD original | **OK** READY_FOR_PREVIEW, 5 lignes |
| 2 | Markdown | **OK** |
| 3 | Texte autour | **OK** |
| 4 | JSON mal formé | **OK** REFUSED + correction |
| 5 | Quantité invalide | **OK** REFUSED + instructions |
| 6 | Mauvaise version | **OK** |
| 7 | Contexte collé | **OK** WRONG_CONTEXT |
| 8 | Planning dans devis | **OK** CROSS_MODULE_REDIRECT |
| 9–10 | Double import / indentation | **OK** DUPLICATE |
| 11 | Mauvais chantier | **OK** (mismatch ou validation) |
| 12 | Mauvaise org | **OK** |
| 13 | Version / patch | **OK** traité |
| 14 | Multi-blocs | **OK** NEED_BLOCK_SELECTION |
| 15 | Planning legacy | **OK** reconnu |
| 16 | Devis accepté | **OK** AUTHORIZATION |
| 17 | Quantité invalide | **OK** |
| 18 | Prix invalide | **OK** |
| 19 | DB simulée down | **OK** SERVER_DB_UNAVAILABLE |
| 20 | Instructions correction | **OK** fichier généré |
| + | BOM | **OK** |

**Échoués** : aucun sur cette batterie.

**Non couvert ici** : preview Prisma live (credentials locales — déjà isolé en Phase 8.1).

---

## 6. Exemple JSON erroné

[`docs/phase-8-2-exemple-json-errone-quote.json`](./phase-8-2-exemple-json-errone-quote.json)

- Format correct `bework_quote_bundle_v1`
- Ligne TERR-01 valide (à préserver)
- ASSA-01 avec `"quantity": "cent-quatre-vingts"` → refus parseur

---

## 7. Instructions de correction générées

Fichier prêt pour votre test manuel ChatGPT :

[`docs/phase-8-2-instructions-correction-exemple.txt`](./phase-8-2-instructions-correction-exemple.txt)

Contient : mission, format, erreurs précises, IDs, données à préserver, réponse précédente filtrée, exemple minimal conforme.

**Test manuel suggéré**

1. Coller le contenu de `phase-8-2-instructions-correction-exemple.txt` dans une conversation ChatGPT.  
2. Récupérer le JSON corrigé.  
3. Le passer à :

```bash
node --import tsx -e 'import{readFileSync}from"fs";import{routeImportPayload}from"./src/lib/bework-import/route-import.ts"; console.log(JSON.stringify(routeImportPayload(readFileSync("VOTRE_FICHIER.json","utf8"),{expectedModule:"QUOTE",openProjectId:"prj_fixture_vrd_les_pins_8_1",openOrganizationId:"org_fixture_vrd_demo_8_1"}),null,2));'
```

(ou réutiliser le script `scripts/test-phase81-chatgpt-quote-response.ts` adapté)

---

## 8. Fichiers créés / modifiés

### Créés

- `src/lib/bework-import/` (types, extract, detect, hash, binding, messages, instructions, route-import, tests, index)
- `src/app/api/bework-import/analyze/route.ts`
- `docs/phase-8-2-exemple-json-errone-quote.json`
- `docs/phase-8-2-instructions-correction-exemple.txt`
- `docs/phase-8-2-migration-idempotence-proposal-id.md`
- `docs/phase-8-2-import-universel.md` (ce fichier)

---

## 9. Limites restantes (→ Phase 8.3+)

- Hub UI « Travailler avec ChatGPT » (espace central) non livré.  
- Bouton « Copier les instructions de correction » à brancher dans les modals existants via l’API analyze.  
- Idempotence persistante DB (migration préparée seulement).  
- Preview Prisma live dépend des credentials locales.  
- Enveloppe multi-payloads `bework_exchange_response_v1` : détection possible, import multi non déplié.

---

## 10. Suite

Attente validation fonctionnelle avant **Phase 8.3** (hub UI).
