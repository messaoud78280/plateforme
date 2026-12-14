# Phase 8.1 — Contexte autonome ChatGPT

> Développement local livré. Aucun commit / push / migration / build Next / déploiement.  
> Critère d’acceptation : conversation ChatGPT vierge + contexte BeWork → réponse JSON compatible.

---

## 1. Fonctionnalités réalisées

| Élément | Statut |
|---|---|
| `permanent-rules.ts` (Niveau 1 versionné `8.1.0`) | Fait |
| Catalogue 7 missions | Fait |
| `buildAutonomousClipboard` (source commune) | Fait |
| Contrats de réponse dérivés des validateurs réels | Fait |
| Exemples minimaux validés par `parseBeworkQuoteBundle` / `parseBeworkPatch` | Fait |
| Mémoire chantier détaillée (lignes métré, pas un simple compteur) | Fait (builders + fixtures) |
| Point d’intégration Niveau 2 entreprise (stub, pas de nouvelle table) | Fait |
| Niveaux de détail essential / standard / detailed | Fait |
| Mesure taille + estimation tokens | Fait |
| Scrub confidentialité | Fait |
| Branchement APIs / boutons existants | Fait |
| Toast mission · chantier · date · taille | Fait (toolbar + modal devis) |
| Tests 2 chantiers fictifs distincts | Fait |
| Exemple complet VRD `create_quote_from_takeoff` | Fait (fichier JSON) |

---

## 2. Boutons / APIs réellement connectés

| Entrée UI / API | Mission | Autonomie |
|---|---|---|
| `POST /api/bework-patch/context` (Copier le contexte / Modifier) | `modify_section` · `supply_research` · `planning_only` | Oui |
| `POST /api/projets/[id]/quote-create/context` | `create_quote_from_takeoff` | Oui |
| `POST /api/projets/[id]/takeoff-create/context` | `create_takeoff_from_visit` ou enrich MODIFY | Oui |
| `POST /api/projets/[id]/planning-v2/context` | `create_planning_v2` | Oui |
| `POST /api/site-visits/[id]/chatgpt-fill/context` | `fill_visit` | Oui |
| Imports JSON existants (preview/commit) | inchangés | Conservés |
| Planning CREATE V1 (`schedule_bundle_v1`) | non prioritaire | Non branché 8.1 (V2 = principal) |

---

## 3. Fichiers créés / modifiés

### Créés

- `src/lib/bework-context/autonomy/permanent-rules.ts`
- `src/lib/bework-context/autonomy/missions.ts`
- `src/lib/bework-context/autonomy/detail-levels.ts`
- `src/lib/bework-context/autonomy/confidentiality.ts`
- `src/lib/bework-context/autonomy/measure-size.ts`
- `src/lib/bework-context/autonomy/organization-memory.ts`
- `src/lib/bework-context/autonomy/response-contracts.ts`
- `src/lib/bework-context/autonomy/enrich-autonomy.ts`
- `src/lib/bework-context/autonomy/build-autonomous-clipboard.ts`
- `src/lib/bework-context/autonomy/fixtures-phase81.ts`
- `src/lib/bework-context/autonomy/autonomy.test.ts`
- `src/lib/bework-context/autonomy/index.ts`
- `scripts/emit-phase81-vrd-context.ts`
- `docs/phase-8-1-exemple-contexte-vrd-create-quote.json`
- `docs/phase-8-1-contexte-autonome.md` (ce fichier)

### Modifiés

- `src/lib/bework-context/index.ts`
- `src/app/api/bework-patch/context/route.ts`
- `src/app/api/projets/[id]/quote-create/context/route.ts`
- `src/app/api/projets/[id]/takeoff-create/context/route.ts`
- `src/app/api/projets/[id]/planning-v2/context/route.ts`
- `src/app/api/site-visits/[id]/chatgpt-fill/context/route.ts`
- `src/components/bework-patch/BeworkPatchToolbar.tsx`
- `src/components/chantier/QuoteCreateFromChatgptModal.tsx`

---

## 4. Tests

Commande :

```bash
node --import tsx src/lib/bework-context/autonomy/autonomy.test.ts
```

| Test | Résultat |
|---|---|
| Règles permanentes versionnées | OK |
| 7 missions | OK |
| Exemple devis → `parseBeworkQuoteBundle` | OK |
| Scrub secrets | OK |
| Chantier A create_quote autonome + lignes détaillées | OK |
| Isolation chantier B (pas de mélange A) | OK |
| Toutes missions A/B + exemples patch validés | OK |
| Mesure taille / tokens | OK |
| Infos manquantes signalées | OK |

**Non exécuté** : build Next.js (interdit) · test manuel ChatGPT réel (à faire par vous — procédure ci-dessous).

---

## 5. Tailles de contextes (mesures réelles)

| Contexte | Octets UTF-8 | Chars | Tokens estimés |
|---|---|---|---|
| Fixture VRD `create_quote_from_takeoff` (standard) | **16 768** | 16 530 | **~4 133** |

Méthode tokens : `approx_chars_div_4_utf16` — heuristique 1 token ≈ 4 caractères (indicatif, non exact).

Seuils d’alerte code : soft 400 Ko · hard 800 Ko.  
Le contexte devis VRD fictif est **bien sous** ces seuils.

---

## 6. Exemple complet demandé (VRD — créer un devis depuis métré)

Fichier généré par le code d’enrichissement autonome (même structure que l’app) :

**[`docs/phase-8-1-exemple-contexte-vrd-create-quote.json`](./phase-8-1-exemple-contexte-vrd-create-quote.json)**

Contient notamment :

- `permanent_rules` (Niveau 1)
- `organization_memory` (Niveau 2 stub)
- Identité chantier / client / adresse
- **6 lignes de métré détaillées** (TERR, BORD, ASSA, FORM, PAV + indicateur)
- Paramètres, hypothèses, infos manquantes
- `response_contract` avec structure, enums, règles, **exemple minimal validé**
- `expected_output`: `bework_quote_bundle_v1` uniquement

Régénérer :

```bash
node --import tsx scripts/emit-phase81-vrd-context.ts
```

### Test manuel recommandé (conversation ChatGPT vierge)

1. Ouvrir une **nouvelle** conversation ChatGPT (sans historique).  
2. Coller **intégralement** le JSON du fichier ci-dessus.  
3. Ajouter uniquement :  
   `Propose le devis DRAFT pour ce chantier VRD en respectant les quantités du métré.`  
4. Copier la réponse JSON.  
5. Valider **sans écriture prod** :  

```bash
node --import tsx -e 'import { parseBeworkQuoteBundle } from "./src/lib/commercial/chatgpt-bundle/parse.ts"; const fs=await import("fs"); const raw=fs.readFileSync("/chemin/vers/reponse.json","utf8"); console.log(parseBeworkQuoteBundle(raw));'
```

Ou coller dans l’UI BeWork « Créer devis / preview » sur un chantier de test local.

---

## 7. Incompatibilités restantes

- Planning CREATE V1 (`bework_schedule_bundle_v1`) non enveloppe autonomie.  
- Legacy quote/prep patch UI toujours gated (hors 8.1).  
- `bework_metre_chatgpt_context_v1` non basculé.  
- Niveau 2 : pas encore de bibliothèque / rendements / coûts (point d’extension prêt).  
- Mission multi-modules (`chiffrage_anticipe`) → Phase 8.4.  
- Routeur d’import unifié + correction loop → Phase 8.2.  
- Hub UI « Travailler avec ChatGPT » → Phase 8.3.

---

## 8. Limites rencontrées

- Fixtures utilisées pour l’exemple complet (pas de seed DB) afin d’éviter écritures et builds.  
- Sur chantier réel, le même enrichissement s’applique via les APIs branchées.  
- Estimation tokens approximative uniquement.  
- Catalogue `WorkItem` non multi-tenant direct → library_refs org laissée vide en live (stub).

---

## 9. Suite — Phase 8.2 (non démarrée)

Attente validation fonctionnelle :

1. Routeur d’import multi-formats  
2. Boucle de correction `instructions_to_copy_back`  
3. Durcissement org/project sur CREATE bundles  
4. Idempotence proposal_id  

---

## 10. Contraintes respectées

- Pas de build Next · pas de réinstall deps · pas de duplication projet  
- Pas de migration / Supabase prod · pas d’API payante  
- Pas de commit / push / déploiement  
- Phase 7 locale préservée  
