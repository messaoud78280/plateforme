# Phase 8 — Audit communication BeWork / ChatGPT

> **Priorité absolue** redéfinie : éliminer la réexplication permanente de BeWork à ChatGPT.  
> Étape : **audit + conception uniquement** (aucune modif applicative, migration, build, install, commit, push).  
> Date : 2026-12-14.

Documents liés :

- [`phase-8-inventaire-contextes.md`](./phase-8-inventaire-contextes.md)  
- [`phase-8-architecture-protocole.md`](./phase-8-architecture-protocole.md)  
- [`phase-8-parcours-utilisateur.md`](./phase-8-parcours-utilisateur.md)  
- [`phase-8-plan-implementation.md`](./phase-8-plan-implementation.md)  

---

## Verdict

BeWork possède **déjà un socle solide** (`bework_project_context_v1` → `bework_chatgpt_context_v1` → `bework_patch_v1` + bundles CREATE), avec preview, protections chantier/org/version et impact.

La douleur utilisateur vient surtout de :

1. **Contextes non autonomes** (pas de règles permanentes ni mémoire entreprise dans le clipboard)  
2. **Dispersion des formats et prompts** (23 identifiants, plusieurs CREATE planning, legacy UI)  
3. **Absence d’espace central** « Travailler avec ChatGPT »  
4. **Parcours chiffrage anticipé** (devis + planning + appro) **non unifié** alors que les briques existent séparément  

**Recommandation** : étendre l’existant, **ne pas** créer un protocole incompatible de remplacement.

---

## 1. Nombre exact de formats JSON

| Catégorie | Nombre | Détail |
|---|---|---|
| Identifiants `bework_*_vN` dans le code | **23** | Voir inventaire §2 |
| Formats d’échange ChatGPT actifs | **14** | context, patch, bundles CREATE, survey, report, ppsps, legacy patch/context |
| Formats internes | **3** | project_context, project_identity, global_metre |
| Formats legacy convertis / obsolètes | **6** | foundations, takeoff/workflow/resources bundles, prep_legacy_v0, metre_chatgpt_context |

Hors périmètre nommé `bework_*` mais connexes : paste devis bibliothèque, DPGF JSON, dico BTP, skills CCTP.

---

## 2. Versions actuellement utilisées

| Versionnage | État |
|---|---|
| Suffixe `_v1` | **Dominant** (quasi tous les formats) |
| Suffixe `_v2` | **`bework_schedule_ai_v2`** (CREATE planning principal) |
| `schema_version: 1` (nombre) | Context / patch universels |
| `schema_version: "1.0"` (string) | Technical bundle (doc / schema) |
| Coexistence planning | **3 formats CREATE** : `schedule_bundle_v1`, `schedule_ai_v1`, `schedule_ai_v2` |

→ **2 familles de versions concurrentes réellement utilisées** en production UX : **v1 générale** + **planning AI v1/v2**.

---

## 3. Incompatibilités réelles

1. Coller `bework_chatgpt_context_v1` là où un planning/patch est attendu (surtout Planning V2).  
2. `bework_quote_patch_v1` / `bework_prep_patch_v1` : UI encore présente, **écritures gated (410)**.  
3. Prompt maître docs → `technical_bundle` vs parcours chantier → `prep_bundle` / patch.  
4. `bework_metre_chatgpt_context_v1` parallèle au pipeline universel.  
5. `origin: "CHATGPT"` (erreur fréquente) vs `origin` objet obligatoire.  
6. Bundles CREATE sans le même niveau de garde org/project que le patch (à durcir).  
7. Triple CREATE planning — messages d’erreur existent, parcours encore multiple.

---

## 4. Causes des pertes de contexte

1. Clipboard **sectionnel** sans Niveau 1 (règles BeWork).  
2. Pas de Niveau 2 (entreprise : rendements, coûts, bibliothèque).  
3. Niveau 3 incomplet selon builder (ex. contraintes visite parfois absentes).  
4. Instructions dans des **markdown hors produit**.  
5. Nouvelle conversation ChatGPT = mémoire zéro.  
6. Missions multi-modules absentes → l’utilisateur reconstitue devis/planning/appro à la main.  
7. Legacy qui enseigne d’anciens contrats.

---

## 5. Mécanismes à conserver

- `buildProjectContext` (`bework_project_context_v1`)  
- `buildChatgptContextSkeleton` + `patch-contract`  
- Pipeline universel parse → validate → impact → preview → commit  
- Protections `PROJECT_MISMATCH`, `ORGANIZATION_MISMATCH`, `VERSION_CONFLICT`, `DUPLICATE_PATCH`, `allowedTargetIds`  
- Protection devis ACCEPTED / provenances / fingerprint  
- Bundles CREATE : prep, quote, schedule_ai_v2, site_survey, site_report  
- Conversion legacy → prep_bundle  
- Gate legacy patch writes  
- Identité `bework_project_identity_v1` (Phase 5/7)  
- Soft limits lignes  

---

## 6. Mécanismes à remplacer (progressivement)

| Remplacer / unifier | Par |
|---|---|
| Copie manuelle des prompts markdown | `permanent-rules` + missions code |
| Multiples entrées sans hub | Hub « Travailler avec ChatGPT » |
| `metre_chatgpt_context_v1` comme chemin | Adapter → universel |
| Legacy patch comme CTA principal | Redirection vers `bework_patch_v1` |
| CREATE planning triple en UX | V2 principal + adapters lecture |
| Missions séparées devis/planning/appro pour chiffrage | Enveloppe `bework_exchange_response_v1` (transport) |

---

## 7. Architecture recommandée

Voir [`phase-8-architecture-protocole.md`](./phase-8-architecture-protocole.md).

En une phrase :

> **Étendre** `bework_chatgpt_context_v1` avec niveaux 1–4 + missions ; **router** les imports vers les formats déjà connus ; introduire une **enveloppe transport** multi-payloads sans remplacer les schémas métier.

---

## 8. Exemple de contexte autonome

Voir architecture §10 (chantier fictif « Lotissement Les Pins — VRD », mission `chiffrage_anticipe`).

---

## 9. Exemple de réponse JSON compatible

Voir architecture §11 (`bework_exchange_response_v1` + payloads `quote_bundle` + `schedule_ai_v2` + `bework_patch_v1` SUPPLY).

---

## 10. Plan de développement progressif

Voir [`phase-8-plan-implementation.md`](./phase-8-plan-implementation.md) :

**8.1** builder autonome → **8.2** routeur/corrections → **8.3** hub UI → **8.4** chiffrage anticipé → **8.5** mémoire entreprise + legacy cleanup → **8.6** missions avancées.

---

## 11. Risques de régression

| Risque | Mitigation |
|---|---|
| Clipboard trop volumineux | Budgets par mission |
| Casser imports production | Champs additifs + adapters ; pas de big-bang |
| Double commit CREATE | proposal_id / hash |
| Fuite PII / secrets | Allowlist + tests |
| Confusion nouvel enveloppe | Nommer « transport », pas nouveau métier |
| Builds Next / disque Mac | Pas de build en 8.1–8.2 |

Détail : plan §5.

---

## 12. Estimation taille des contextes

| Profil | Taille cible |
|---|---|
| Mission typique (MODIFY section) | **50–250 Ko** |
| Chiffrage anticipé scoped | **150–500 Ko** |
| Au-delà de ~1 Mo | Découper / refs — risque collage ChatGPT |

---

## 13. Données confidentielles à exclure par défaut

Secrets, tokens, IBAN/RIB, pièces d’identité, binaires photos/PDF, données d’autres organisations, prix d’achat sensibles (sauf mission supply autorisée), emails/téléphones personnels hors mission visite.

Références documentaires : **id + titre** uniquement.

---

## Inventaire UI / code (rappel)

| Élément | Localisation clé |
|---|---|
| Patch universel | `src/lib/bework-patch/` |
| Snapshot chantier | `src/lib/bework-context/` |
| Toolbar / modal | `BeworkPatchToolbar`, `BeworkPatchModal` |
| CREATE takeoff/quote/planning/visit | Modals `*FromChatgpt*`, `PlanningCreateV2Modal` |
| API context/analyze/commit | `/api/bework-patch/*` |
| Legacy gate | `legacy-chatgpt-patch-gate.ts` |
| Docs protocoles existants | `docs/BEWORK_PATCH_PROTOCOL_V1.md`, `BEWORK_CHATGPT_MASTER_PROMPT_V1.md`, prep specs |

---

## Scénarios A–J

Résumés dans [`phase-8-parcours-utilisateur.md`](./phase-8-parcours-utilisateur.md) §7.  
Couverture tests prévue dans le plan §4.

---

## Contraintes respectées pour cette étape

- Aucune modification applicative  
- Aucune migration / production / suppression  
- Aucun build Next / install dépendances  
- Aucun commit / push  
- Pas de duplication de projet / fichiers temp volumineux  
- Focus exclusif communication BeWork ↔ ChatGPT  

---

## Prochaine étape

**Attente de votre validation** avant tout développement (recommandé démarrer par Phase 8.1 — builder de contexte autonome).
