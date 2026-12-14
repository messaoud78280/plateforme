# Phase 8 — Architecture protocole ChatGPT commun

> Conception uniquement. **Réutiliser et étendre** l’existant : ne pas inventer un 24ᵉ format incompatible.  
> Socle : `bework_project_context_v1` + `bework_chatgpt_context_v1` + `bework_patch_v1` + bundles CREATE.

---

## 1. Décision d’architecture

| Option | Verdict |
|---|---|
| Nouveau format `bework_exchange_v2` remplaçant tout | **Rejeté** — casse les imports, double maintenance |
| Tout fusionner dans un seul JSON géant sans versions | **Rejeté** — trop volumineux, non ciblé |
| **Étendre `bework_chatgpt_context_v1` + routeur d’import** | **Retenu** |
| Conserver bundles CREATE spécialisés derrière l’enveloppe | **Retenu** |
| Adapters legacy (prep_patch, quote_patch, schedule_ai_v1, takeoff_bundle…) | **Retenu** |

### Principe

```
EXPORT  = enveloppe bework_chatgpt_context_v1 enrichie (niveaux 1–4)
IMPORT  = routeur → (bework_patch_v1 | bundle CREATE | adapter legacy)
COMMIT  = preview obligatoire → validation humaine → écriture
```

Aucun champ absent ≠ suppression.  
Toute réponse ChatGPT = **proposition**.

---

## 2. Enveloppe commune (extension compatible)

Conserver `type: "bework_chatgpt_context_v1"` et `schema_version: 1`.  
Ajouter des champs **additifs** (rétrocompatibles) :

```json
{
  "type": "bework_chatgpt_context_v1",
  "schema_version": 1,
  "protocol": {
    "name": "bework_chatgpt_exchange",
    "revision": 1,
    "generated_at": "2026-12-14T02:00:00.000Z",
    "context_revision": "sha256:…"
  },
  "interaction_mode": "MODIFY",
  "section": "TAKEOFF",
  "mission": {
    "id": "mission_takeoff_correct_qty",
    "title": "Corriger une quantité de métré",
    "modules": ["TAKEOFF", "QUOTE", "PLANNING", "SUPPLY"],
    "user_request_slot": "L’utilisateur ajoutera sa demande métier après ce bloc."
  },
  "levels": {
    "permanent_rules_ref": "embedded_short",
    "organization_memory": { "included": "summary", "bytes_estimate": 8000 },
    "project_memory": { "included": "scoped", "bytes_estimate": 45000 },
    "mission": { "included": "full" }
  },
  "organization": { "id": "org_…", "name": "…" },
  "project": { "id": "prj_…", "title": "…" },
  "target": { "entity_type": "PREP_STUDY", "id": "…", "version": 12 },
  "project_identity_guard": { "type": "bework_project_identity_v1", "…": "…" },
  "state_summary": {
    "completed": ["VISIT", "TAKEOFF"],
    "in_progress": ["QUOTE"],
    "missing": ["PLANNING", "SUPPLY"],
    "validated": ["TAKEOFF#study_…@v12"],
    "blocked": []
  },
  "data": {},
  "expected_output": "bework_patch_v1",
  "allowed_output_formats": ["bework_patch_v1"],
  "patch_contract": {},
  "permanent_rules": [],
  "correction_loop": {
    "on_invalid_import": "BeWork renverra un bloc instructions_to_copy_back"
  }
}
```

### Règles de compatibilité

- Un ancien ChatGPT / JSON sans `protocol` / `levels` / `mission` **reste valide**.  
- Les parsers existants ignorent les champs inconnus.  
- `expected_output` reste la source de vérité du format de retour pour la mission courante.  
- Pour missions multi-modules : `expected_output: "bework_exchange_response_v1"` (**alias logique**, pas un 24ᵉ silo) = enveloppe contenant **payloads typés** déjà connus.

---

## 3. Réponse JSON commune (routeur)

### 3.1 Cas simple (déjà supporté)

Un seul objet :

- `bework_patch_v1`  
- ou `bework_prep_bundle_v1` / `bework_quote_bundle_v1` / `bework_schedule_ai_v2` / …

### 3.2 Cas multi-modules (extension proposée)

```json
{
  "type": "bework_exchange_response_v1",
  "schema_version": 1,
  "protocol_revision": 1,
  "organization_id": "org_demo",
  "project_id": "prj_demo_pins",
  "context_revision": "sha256:…",
  "mission_id": "mission_chiffrage_anticipe",
  "proposal_id": "prop_…",
  "payloads": [
    {
      "format": "bework_quote_bundle_v1",
      "role": "CREATE_OR_UPDATE_QUOTE",
      "apply": "preview_required",
      "body": { "format": "bework_quote_bundle_v1", "…": "…" }
    },
    {
      "format": "bework_schedule_ai_v2",
      "role": "CREATE_PLANNING_DRAFT",
      "apply": "preview_required",
      "body": { "format": "bework_schedule_ai_v2", "activities": [] }
    },
    {
      "format": "bework_patch_v1",
      "role": "SUPPLY_NEEDS",
      "apply": "preview_required",
      "body": { "type": "bework_patch_v1", "operations": [] }
    }
  ],
  "notes_for_professional": [
    "Planning et appro proposés avant acceptation — non contractuels."
  ]
}
```

> `bework_exchange_response_v1` est une **enveloppe de transport** ; chaque `payloads[].body` reste un format **déjà implémenté**.  
> Cela évite un mega-schéma incompatible tout en unifiant l’import UI.

### 3.3 Routeur d’import (logique)

```
parse JSON
  → si type/format connu singleton → chemin existant
  → si bework_exchange_response_v1 → valider org/project/context_revision
       → pour chaque payload : adapter + preview
  → si legacy (quote_patch, prep_patch, schedule_bundle, takeoff_bundle…)
       → adapter → format canonique ou message de migration
  → sinon → erreur + instructions_to_copy_back
```

---

## 4. Quatre niveaux de mémoire

### Niveau 1 — Règles permanentes BeWork

**Source unique** (à créer en code Phase 8+ à partir des docs existants) :

- Rôle BeWork / ChatGPT (propose / valide / recalcule)  
- Liste des formats et quand les utiliser  
- `origin` objet, pas `"CHATGPT"`  
- Ne jamais inventer cote / prix / date comme certitude  
- Provenances, unités, calculs serveur prioritaires  
- Devis ACCEPTED protégé  
- Champ absent ≠ delete  

**Assemblage** : version courte **toujours** dans le clipboard (~2–4 Ko texte structuré).  
Version longue : lien interne / mission « formation » uniquement.

### Niveau 2 — Mémoire entreprise

Données org (résumé, pas dump) :

- Corps d’état / méthodes  
- Rendements / équipes / coûts horaires (si présents en base)  
- Bibliothèque ouvrages **référencée** (codes + libellés, pas tout le catalogue)  
- Coefficients / marges / FG (si paramétrés)  
- Préférences rédaction  

**Assemblage** : `summary` par défaut ; `full` seulement si mission pricing / library.  
**Exclusions** : secrets, tokens API, mots de passe, IBAN, pièces d’identité.

### Niveau 3 — Mémoire chantier

Réutilise `buildProjectContext` + `state_summary` + identité Phase 5/7 :

- Identité / client / adresse (garde lecture seule)  
- Visites, métrés, devis, planning, supply, docs  
- Versions validées, fingerprints  
- Décisions / alertes déjà tranchées (résumé)  

**Assemblage intelligent** :

| Mission | Inclure |
|---|---|
| Correctif ligne métré | Study CURRENT + liens devis/planning impactés |
| CREATE devis | Takeoff transferable lines + client/site |
| Planning only | Tasks + deps + refs quantités ; **pas** tout le devis lignes prix |
| Appro | Needs + suppliers + lines quantités ; pas PDF |
| Chiffrage anticipé | Takeoff + quote draft + schedule stub + supply hints |

Soft limits existants (`TAKEOFF_LINE_SOFT_LIMIT` 2000…) : conserver + **budgets mission**.

### Niveau 4 — Mission actuelle

Catalogue de missions (exemples) :

| mission_id | expected_output | Modules |
|---|---|---|
| `create_takeoff_from_visit` | `bework_prep_bundle_v1` | TAKEOFF |
| `create_quote_from_takeoff` | `bework_quote_bundle_v1` | QUOTE |
| `create_planning_v2` | `bework_schedule_ai_v2` | PLANNING |
| `modify_section` | `bework_patch_v1` | section ouverte |
| `chiffrage_anticipe` | `bework_exchange_response_v1` | QUOTE+PLANNING+SUPPLY |
| `planning_only` | `bework_patch_v1` (PLANNING) | PLANNING |
| `supply_research` | `bework_patch_v1` (SUPPLY) | SUPPLY |
| `fill_visit` | `bework_site_survey_v1` | VISIT |

Chaque mission embarque : infos manquantes, schéma, exemple valide, interdits.

---

## 5. Fiabilité des importations (matrice)

| Protection | Existant | Phase 8 |
|---|---|---|
| Refuser autre chantier | Oui (patch) | Étendre à tous les CREATE + enveloppe |
| Refuser autre org | Oui (patch) | Idem |
| Contexte obsolète | VERSION_CONFLICT + fingerprint | + `context_revision` enveloppe |
| Doublons | DUPLICATE_PATCH | + proposal_id / content hash bundles |
| Unités incompatibles | Partiel moteurs | Renforcer messages correction |
| Relations invalides | Impact engine | Conserver |
| Recalcul serveur | Oui (prep/quote/planning) | Conserver — totaux JSON non vérité |
| Préserver hors cible | Ops ciblées | Missions scoped |
| Préserver manuel | textsUserEdited / provenance | Conserver |
| Absent ≠ delete | Ops explicites patch | Règle Niveau 1 + tests |
| Ne pas écraser devis accepté | protection.ts | Étendre UI historique |
| Preview avant validation | Oui | Hub central |
| Annulation | Undo partiel / imports | Documenter limites |
| Traçabilité | BeworkUniversalPatch + tables import | Historique hub |
| ChatGPT = proposition | Oui philosophiquement | Renforcer copy UI |
| Docs clients ≠ instructions confiance | Partiel | Niveau 1 + sanitize |

### Boucle de correction (Scénario J)

Sur import invalide, BeWork génère un bloc **à recopier dans ChatGPT** :

```json
{
  "type": "bework_import_correction_v1",
  "errors": [{ "code": "VERSION_CONFLICT", "path": "origin.base_version", "message": "…" }],
  "instructions_for_chatgpt": [
    "Reproduis le même patch avec origin.base_version = 12",
    "Ne change pas patch_id",
    "Ne touche pas aux opérations hors TAKEOFF"
  ]
}
```

(Alias logique ; peut être du texte structuré si on évite un nouveau format « métier ».)

---

## 6. Source unique d’instructions

Aujourd’hui dispersé :

- `docs/BEWORK_CHATGPT_MASTER_PROMPT_V1.md`  
- `docs/preparation/CHATGPT-INSTRUCTIONS-PREP-BUNDLE.md`  
- `patch-contract.ts` / `QUOTE_CREATE_INSTRUCTIONS` / `schedule build-context` / skills  

**Cible** :

```
src/lib/bework-context/permanent-rules.ts     ← Niveau 1 (code)
src/lib/bework-context/missions/*.ts          ← Niveau 4
src/lib/bework-patch/patch-contract.ts        ← inchangé, consommé
docs/…                                        ← miroir généré ou lien, plus source primaire UI
```

Une seule fonction : `buildAutonomousClipboard({ projectId, missionId, organizationId })`.

---

## 7. Compatible API future

Le même `buildAutonomousClipboard` / `routeImport` pourra :

1. Clipboard (aujourd’hui)  
2. Plus tard : `POST /api/ai/propose` (serveur → modèle) sans changer les schémas payload  

Pas d’abonnement API requis pour Phase 8.

---

## 8. Estimation taille des contextes

| Assemblage | Ordre de grandeur | Note |
|---|---|---|
| Niveau 1 court | 2–6 Ko | Toujours |
| Niveau 2 summary | 5–20 Ko | Sans catalogue complet |
| Niveau 3 scoped (1 study &lt; 200 lignes) | 30–150 Ko | JSON pretty |
| Niveau 3 full chantier lourd | 0,5–3 Mo | À éviter ; budget mission |
| Niveau 4 + contrat patch | 10–40 Ko | |
| **Clipboard mission typique** | **50–250 Ko** | Objectif produit |
| Clipboard chiffrage anticipé | 150–500 Ko | Acceptable si scoped |
| Au-delà de ~1 Mo | Découper / refs | Risque échec collage ChatGPT |

---

## 9. Données confidentielles — exclusion par défaut

| Exclure | Inclure seulement si mission l’exige + flag |
|---|---|
| Mots de passe, tokens, clés API | — |
| Cookies / sessions | — |
| IBAN / RIB / moyens de paiement | — |
| Pièces d’identité / KBIS scannés | Réf. documentaire id seul |
| Emails / téléphones personnels | Contacts chantier si mission visite |
| Coordonnées GPS précises | Adresse chantier textuelle |
| Contenu binaire photos / PDF | Références id + titre |
| Prix d’achat fournisseurs confidentiels | Si mission supply + droit org |
| Données autres organisations | Jamais |
| Secrets Railway / Supabase | Jamais |

---

## 10. Exemple complet — contexte autonome (extrait)

```json
{
  "type": "bework_chatgpt_context_v1",
  "schema_version": 1,
  "protocol": { "name": "bework_chatgpt_exchange", "revision": 1, "context_revision": "ctx_demo_001" },
  "interaction_mode": "CREATE",
  "section": "QUOTE",
  "mission": {
    "id": "chiffrage_anticipe",
    "title": "Devis + planning prévisionnel + besoins matériaux (avant acceptation)",
    "modules": ["QUOTE", "PLANNING", "SUPPLY"]
  },
  "organization": { "id": "org_demo_vrd", "name": "Demo VRD SAS" },
  "project": { "id": "prj_demo_pins", "title": "Lotissement Les Pins — VRD" },
  "state_summary": {
    "completed": ["VISIT", "TAKEOFF"],
    "in_progress": [],
    "missing": ["QUOTE", "PLANNING", "SUPPLY"],
    "validated": ["TAKEOFF#study_pins_01@v3"]
  },
  "permanent_rules": [
    "Tu proposes ; le professionnel BeWork valide.",
    "Ne jamais inventer une cote comme certitude.",
    "Produis une enveloppe bework_exchange_response_v1 avec payloads typés.",
    "Planning et appro sont des brouillons non contractuels."
  ],
  "organization_memory": {
    "trades": ["VRD", "terrassement"],
    "default_vat_hint": "à confirmer",
    "library_refs": ["VRD-TERR-01", "VRD-CANA-12"]
  },
  "data": {
    "takeoff_summary": { "study_id": "study_pins_01", "version": 3, "line_count": 24 },
    "project_identity_guard": {
      "type": "bework_project_identity_v1",
      "project_id": "prj_demo_pins",
      "note": "Identité en lecture seule"
    }
  },
  "expected_output": "bework_exchange_response_v1",
  "allowed_output_formats": [
    "bework_exchange_response_v1",
    "bework_quote_bundle_v1",
    "bework_schedule_ai_v2",
    "bework_patch_v1"
  ]
}
```

*(Les lignes métré détaillées seraient dans `data.takeoff` scoped — omises ici pour lisibilité.)*

---

## 11. Exemple complet — réponse compatible (extrait)

```json
{
  "type": "bework_exchange_response_v1",
  "schema_version": 1,
  "organization_id": "org_demo_vrd",
  "project_id": "prj_demo_pins",
  "context_revision": "ctx_demo_001",
  "mission_id": "chiffrage_anticipe",
  "proposal_id": "prop_pins_2026_12_14_a",
  "payloads": [
    {
      "format": "bework_quote_bundle_v1",
      "role": "CREATE_QUOTE_DRAFT",
      "apply": "preview_required",
      "body": {
        "format": "bework_quote_bundle_v1",
        "client": { "company": "SCI Les Pins", "fullName": null },
        "site": { "name": "Lotissement Les Pins — VRD" },
        "lines": [
          {
            "designation": "Terrassement plateforme voirie",
            "quantity": 850,
            "unit": "m3",
            "unitPriceHt": 12.5,
            "source_prep_line_code": "TERR-01",
            "priceProvenance": "AI_PROPOSAL"
          }
        ]
      }
    },
    {
      "format": "bework_schedule_ai_v2",
      "role": "CREATE_PLANNING_DRAFT",
      "apply": "preview_required",
      "body": {
        "format": "bework_schedule_ai_v2",
        "activities": [
          { "code": "A-01", "name": "Installation chantier", "kind": "WORK", "duration_days": 2 },
          { "code": "A-02", "name": "Terrassement", "kind": "WORK", "duration_days": 10, "preds": [{ "code": "A-01", "type": "FS" }] }
        ]
      }
    },
    {
      "format": "bework_patch_v1",
      "role": "SUPPLY_NEEDS_DRAFT",
      "apply": "preview_required",
      "body": {
        "type": "bework_patch_v1",
        "schema_version": 1,
        "patch_id": "patch_supply_pins_a",
        "change_intent": "ADMINISTRATIVE_UPDATE",
        "origin": {
          "section": "SUPPLY",
          "project_id": "prj_demo_pins",
          "entity_id": "prj_demo_pins",
          "base_version": 1
        },
        "operations": [
          {
            "op": "add_supply_need",
            "target": { "entity_type": "SUPPLY_WORKSPACE", "project_id": "prj_demo_pins" },
            "need": { "label": "Grave 0/31,5", "quantity": 120, "unit": "t", "hypothesis": true }
          }
        ]
      }
    }
  ],
  "notes_for_professional": [
    "Devis DRAFT — non accepté.",
    "Planning et appro à valider séparément après preview."
  ]
}
```

---

## 12. Mécanismes à conserver vs remplacer

### Conserver

- Pipeline `bework_patch_v1` (parse → validate → impact → preview → commit)  
- `buildProjectContext`  
- `buildChatgptContextSkeleton` + `patch-contract`  
- Protections ACCEPTED / mismatch / duplicate / fingerprint  
- Bundles CREATE spécialisés  
- Adapters legacy convert prep  
- Gate legacy patch writes  
- Soft limits lignes  

### Remplacer / unifier (progressivement)

- Copie manuelle des markdown prompts  
- Multiplicité d’UI « apprendre le format » sans hub  
- `bework_metre_chatgpt_context_v1` (basculer vers universel)  
- Exposition UI des legacy patch comme chemin principal  
- Planning triple sans routeur clair (garder v2 comme CREATE principal)  

### Ne pas casser

- Imports `prep_bundle` / `quote_bundle` / `schedule_ai_v2` déjà en production  
- Journals `BeworkUniversalPatch`  
- Identité Phase 5/7 dans les contextes  
