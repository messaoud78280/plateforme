# Phase 8 — Inventaire exhaustif des contextes et formats ChatGPT

> Audit lecture seule — aucune modification applicative.  
> Périmètre : communication BeWork ↔ ChatGPT (copier-coller / import JSON).  
> Date : 2026-12-14.

---

## 1. Synthèse chiffrée

| Indicateur | Valeur |
|---|---|
| Identifiants de format `bework_*_vN` trouvés dans le code | **23** |
| Formats d’**échange** ChatGPT encore actifs (export ou import) | **14** |
| Formats **legacy / convertis / gated** | **7** |
| Formats **internes** (snapshot, garde, marqueur) | **3** |
| Versions de protocole dominante | **`_v1`** |
| Versions concurrentes actives (planning) | **`bework_schedule_ai_v1` + `bework_schedule_ai_v2`** |
| Champ `schema_version` parallèle | **1** (nombre) ou **`"1.0"`** (string technique) |

> Ne pas confondre : un format `_v1` peut coexister avec un `schema_version: 1` — ce ne sont pas deux protocoles distincts, mais deux niveaux de versionnage.

---

## 2. Catalogue complet des formats (23)

### 2.1 Formats d’échange actifs

| # | Nom exact | Version | Module | Rôle | Emplacement principal | Export BeWork | Retour ChatGPT attendu |
|---|---|---|---|---|---|---|---|
| 1 | `bework_chatgpt_context_v1` | v1 | Universel | Contexte clipboard (MODIFY + CREATE wrappers) | `src/lib/bework-patch/types.ts`, `context.ts`, `build-context.ts`, `bework-context/adapters.ts` | Oui | Selon `expected_output` |
| 2 | `bework_patch_v1` | v1 | Universel | Patch MODIFY (proposition contrôlée) | `src/lib/bework-patch/` | Non (entrée) | Oui — format principal MODIFY |
| 3 | `bework_prep_bundle_v1` | v1 | Métré / Prep | CREATE étude métré | `src/lib/preparation/types.ts`, import Prep | Contexte CREATE takeoff | Oui |
| 4 | `bework_quote_bundle_v1` | v1 | Devis | CREATE devis commercial | `src/lib/commercial/chatgpt-bundle/` | Contexte CREATE quote | Oui |
| 5 | `bework_schedule_ai_v2` | v2 | Planning | CREATE planning (parcours principal) | `src/lib/schedule-domain/ai-contract.ts` | Contexte Planning V2 | Oui |
| 6 | `bework_schedule_ai_v1` | v1 | Planning | CREATE planning (encore accepté) | idem | Oui (legacy V2 UI) | Oui |
| 7 | `bework_schedule_bundle_v1` | v1 | Planning | CREATE planning historique | `src/lib/bework-context/adapt-planning-create.ts` | Modal CREATE V1 | Oui (flux parallèle) |
| 8 | `bework_technical_bundle_v1` | v1 | Étude technique | CREATE étude technique élargie | `src/lib/technical-engine/` | Prompt maître docs | Oui |
| 9 | `bework_site_survey_v1` | v1 | Visite | Remplir / CREATE structure visite | `src/lib/site-visits/survey-types.ts` | VisitFill / VisitCreate | Oui |
| 10 | `bework_site_report_v1` | v1 | Documents | Import CR / notice | `src/lib/site-documents/types.ts` | SiteDocChatGptModal | Oui |
| 11 | `bework_ppsps_v1` | v1 | Documents / Skills | Import PPSPS | `src/lib/site-documents/types.ts` | SiteDoc + skill PPSPS | Oui |
| 12 | `bework_quote_patch_v1` | v1 | Devis | Patch devis **legacy** | `src/lib/commercial/chatgpt-patch/` | UI legacy encore visible | Oui — **écritures gated 410** |
| 13 | `bework_prep_patch_v1` | v1 | Métré | Patch métré **legacy** | `src/lib/preparation/chatgpt-patch/` | UI legacy encore visible | Oui — **écritures gated 410** |
| 14 | `bework_quote_context_v1` | v1 | Devis | Contexte legacy devis | `src/lib/commercial/chatgpt-patch/context.ts` | Legacy | Attend `bework_quote_patch_v1` |

### 2.2 Formats internes (pas une réponse ChatGPT)

| # | Nom exact | Rôle | Emplacement |
|---|---|---|---|
| 15 | `bework_project_context_v1` | Snapshot canonique chantier (source des adapters) | `src/lib/bework-context/types.ts`, `build-project-context.ts` |
| 16 | `bework_project_identity_v1` | Garde identité injectée dans les contextes | `src/lib/chantier/project-identity.ts`, `bework-patch/context.ts` |
| 17 | `bework_global_metre_v1` | Marqueur interne étude « métré global » | `src/lib/chantier/global-prep-from-quote.ts` |

### 2.3 Formats legacy convertis / obsolètes

| # | Nom exact | Statut | Notes |
|---|---|---|---|
| 18 | `bework_foundations_demo_bundle_v1` | Converti → prep_bundle | Démo fondations |
| 19 | `bework_takeoff_bundle_v1` | Converti → prep_bundle | Ancien métré isolé |
| 20 | `bework_workflow_bundle_v1` | Converti → prep_bundle | Ancien workflow isolé |
| 21 | `bework_resources_bundle_v1` | Converti → prep_bundle | Anciennes ressources isolées |
| 22 | `bework_prep_legacy_v0` | Label provenance | « Importé depuis l’ancien format » |
| 23 | `bework_metre_chatgpt_context_v1` | Legacy / parallèle | `src/lib/chantier/metre-chatgpt-context.ts` — hors pipeline universel |

### 2.4 Hors protocole chantier (à noter, hors consolidation Phase 8 cœur)

| Zone | Format / mécanisme | Rôle |
|---|---|---|
| Bibliothèque devis / paste | `be-work-devis-chatgpt-paste.ts` | Collage variantes / prix — **pas** de `bework_*_vN` |
| DPGF analysis | `dpgf-analysis/json-import|export` | Analyse DPGF séparée |
| Dico BTP | Import JSON admin | Dictionnaire ouvrages |
| Skills CCTP / PPSPS | Prompts markdown export | Assistants rédaction, partiellement liés à `bework_ppsps_v1` |

---

## 3. Points d’entrée UI — Copier / Importer

### 3.1 Boutons « Copier le contexte » (et équivalents)

| UI | Composant | API / builder | Sortie |
|---|---|---|---|
| Toolbar universelle | `BeworkPatchToolbar` | `GET/POST /api/bework-patch/context` | `bework_chatgpt_context_v1` → `bework_patch_v1` |
| Enrichir fiches techniques | idem (`enrich_tech_sheets`) | même route + purpose | patch multi `update_line` |
| Créer métré | `TakeoffCreateFromChatgptModal` | `/api/projets/[id]/takeoff-create/context` ou visite | attend `bework_prep_bundle_v1` |
| Préparer métré depuis visite | `VisitPrepareTakeoffModal` | takeoff-create/context | prep_bundle |
| Remplir visite | `VisitFillFromChatgptModal` | `/api/site-visits/[id]/chatgpt-fill/context` | `bework_site_survey_v1` |
| Créer devis | `QuoteCreateFromChatgptModal` | `/api/projets/[id]/quote-create/context` | `bework_quote_bundle_v1` |
| Créer planning V1 | `PlanningCreateFromChatgptModal` | `/api/projets/[id]/planning-create/context` | `bework_schedule_bundle_v1` |
| Créer planning V2 | `PlanningCreateV2Modal` | `/api/projets/[id]/planning-v2/context` | `bework_schedule_ai_v2` |
| Approvisionnements | `BeworkPatchToolbar` + `SupplyStudyDialog` | section SUPPLY + analyse URL | `bework_patch_v1` |
| Documents site | `SiteDocChatGptModal` | prompt + import | `bework_site_report_v1` / `bework_ppsps_v1` |
| Visite chiffrage / survey | `VisitChiffragePanel`, `SiteVisitSimpleClient` | export survey / prompt | survey / contexte métré |
| Ressources / skills | `CopyPromptButton`, workspaces CCTP/PPSPS | prompts texte | markdown / JSON skill |

### 3.2 Boutons « Importer JSON » / coller réponse

| UI | Format attendu | Preview | Commit |
|---|---|---|---|
| `BeworkPatchModal` | `bework_patch_v1` | analyze → preview | `/api/bework-patch/commit` |
| `PrepImportModal` / workspace | `bework_prep_bundle_v1` (+ legacy convert) | oui | `/api/prep-studies/import` |
| `ChatGptBundleImportModal` | `bework_quote_bundle_v1` | oui | chatgpt-bundle |
| `ChatGptPatchImportModal` | `bework_quote_patch_v1` | oui | **gated** |
| `PrepChatGptPatchModal` | `bework_prep_patch_v1` | oui | **gated** |
| Planning V2 modal | `bework_schedule_ai_v2` (accepte v1) | preview SchedulePlan | commit planning V2 |
| Planning CREATE V1 | `bework_schedule_bundle_v1` | preview | commit CREATE |
| Takeoff / Quote / Visit CREATE modals | bundles / survey / patch | preview | commit dédié |
| SiteDoc import | report / ppsps | guards | import snapshot |
| Technical engine | `bework_technical_bundle_v1` | preview | `/api/technical-engine/import` |

---

## 4. Pipeline technique existant (à conserver comme socle)

```
buildProjectContext (bework_project_context_v1)
        │
        ▼
adapters sectionnels  ──►  bework_chatgpt_context_v1 (+ patch_contract)
        │
        ▼
Clipboard utilisateur  ──►  ChatGPT externe
        │
        ▼
Retour JSON (bundle CREATE ou bework_patch_v1 MODIFY)
        │
        ▼
parse → validate (org/project/version/duplicate/targets)
        → impact / eligibility
        → preview UI
        → commit explicite (jamais à la simple consultation)
```

Protections déjà présentes (MODIFY universel) :

- `PROJECT_MISMATCH` / `ORGANIZATION_MISMATCH`
- `VERSION_CONFLICT` (base_version strict)
- `DUPLICATE_PATCH` (patch_id)
- `allowedTargetIds` serveur
- protection devis `ACCEPTED` / provenances
- fingerprint contexte
- legacy quote/prep patch **écritures désactivées** (`legacy-chatgpt-patch-gate`)

---

## 5. Champs obligatoires (résumé par famille)

### `bework_chatgpt_context_v1`

- `type`, `schema_version`, `section`, `project`, `target` (`entity_type`, `id`, `version`)
- `expected_output`, `supported_operations`, `supported_change_intents`
- `patch_contract` / `validation_rules` (MODIFY)
- `data` (+ `project_identity_guard` depuis Phase 5)

### `bework_patch_v1`

- `type` (ou `format`), `schema_version`, `patch_id`
- `origin` : `{ section, project_id, entity_id, base_version }` — **objet**, jamais `"CHATGPT"`
- `change_intent`, `operations[]` avec `target` explicite
- Ops × intents × sections : `operations-catalog.ts`

### Bundles CREATE

| Format | Obligatoires typiques |
|---|---|
| prep_bundle | `format`, paramètres / lignes / provenances |
| quote_bundle | `format`, client/site, lines (totaux JSON non source de vérité) |
| schedule_ai_v2 | `format`, `activities[]` (kinds / relations contraintes) |
| site_survey | structure visite (zones, mesures, observations) |
| technical_bundle | `format`, `schema_version`, sources / takeoff / workflow |

---

## 6. Redondances et incompatibilités réelles

| Problème | Détail |
|---|---|
| **Deux mondes CREATE vs MODIFY** | Bundles distincts + patch universel — correct conceptuellement, mais **instructions dispersées** |
| **Planning triple** | `schedule_bundle_v1` + `schedule_ai_v1` + `schedule_ai_v2` — confusion utilisateur fréquente (coller le contexte au lieu du planning) |
| **Legacy patch UI encore visible** | Modals quote/prep patch alors que commit = 410 |
| **Contexte métré parallèle** | `bework_metre_chatgpt_context_v1` vs universel |
| **Prompt maître technique** | Docs demandent `technical_bundle` ; parcours chantier pousse plutôt `prep_bundle` / patch |
| **CREATE chantier inexistant via ChatGPT** | Pas de format unique « créer Project + client » — lacune parcours |
| **Approvisionnement avant acceptation** | SUPPLY via patch existe, mais **pas branché** clairement au chiffrage pré-acceptation dans un seul contexte |
| **Confusion origin** | Erreur récurrente `origin: "CHATGPT"` documentée et refusée |

---

## 7. Dépendances entre formats

```
bework_project_context_v1
  └─► adapters → bework_chatgpt_context_v1
        ├─ expected MODIFY → bework_patch_v1
        │     ├─ adapter → bework_quote_patch_v1 (délégation)
        │     └─ adapter → bework_prep_patch_v1 (délégation)
        ├─ expected CREATE takeoff → bework_prep_bundle_v1
        ├─ expected CREATE quote → bework_quote_bundle_v1
        ├─ expected CREATE planning → schedule_ai_v2 | schedule_bundle_v1
        └─ expected CREATE visit → bework_site_survey_v1

Legacy convert: takeoff|workflow|resources|foundations → prep_bundle
```

---

## 8. Conclusion inventaire

Le socle **déjà là** pour Phase 8 n’est pas « un format de plus », c’est :

1. **`bework_project_context_v1`** (mémoire chantier)
2. **`bework_chatgpt_context_v1`** (enveloppe d’export)
3. **`bework_patch_v1`** (MODIFY contrôlé)
4. **Bundles CREATE** spécialisés (à conserver, envelopper)

La dette : **dispersion des prompts**, **versions planning**, **UI legacy**, **absence d’espace central « Travailler avec ChatGPT »**, **pas de Niveau 1–2 assemblés automatiquement** dans chaque copie.
