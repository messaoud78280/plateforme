# Phase 9 — Intégrité métier transversale

Statut : livré en local sur `phase-9-integrite-metier-transversale`.  
Phase 9.1 : consolidation, recette isolée et sécurisation.  
Aucun déploiement. Aucune réparation des données réelles. Aucune migration production.

## Objectif

Corriger les mécanismes qui ont permis de mélanger deux opérations (MOREL R+1 / MARTIN T3) tout en préservant le parcours, les formats ChatGPT et la préparation anticipée.

## Livrables code

- `src/lib/chantier/business-integrity.ts` — contrôle central Cohérent / Incomplet / À vérifier / Incompatible / Obsolète
- Incompatibilité majeure (`IMPORT_MAJOR_INCOMPATIBILITY`) : adresse+nature, adresse+client, client+nature, ou autre organisation. Une confirmation générique ne rattache plus le scénario MOREL/MARTIN.
- Divergence justifiable : un seul champ (ex. client seul) reste confirmable avec justification.
- Multilots, même client / même adresse, et adresse de facturation distincte : non bloquants.
- `src/lib/commercial/chatgpt-bundle/import-binding.ts` — plus de réutilisation silencieuse par titre+ville
- Intention d’import : `CREATE_NEW_PROJECT` crée un chantier ; `MODIFY_*` / `ADD_LOT` sans `projectId` → `PROJECT_ID_REQUIRED`
- Idempotence : empreinte `chatgptBundleHash`, verrou advisory, `forceDuplicate: false`
- `src/lib/chatgpt-hub/module-commit-body.ts` — le hub transmet l’empreinte de prévisualisation au commit
- `src/lib/commercial/quote-create-prefill.ts` — Nouveau devis depuis `?projectId=`
- `src/lib/site-visits/billing-from-client.ts` — à la création de visite, une adresse de facturation distincte est recopiée sans écraser le site
- `src/lib/chantier/documentary-impact.ts` — documents impactés, snapshots préservés
- Planning : CURRENT synchronisé ≠ prêt pour exécution
- Hypothèses `{ items: [] }` lisibles ; compteur provenance `HYPOTHESE`
- Approvisionnements : compteurs identifiés / quantifiés / sans prix / commandés / reçus
- Journal `Activity` des imports et rattachements sensibles
- Scripts : `scripts/repair-morel-martin-dry-run.ts` (DRY-RUN par défaut ; APPLY / UNDO / `--simulate-error` uniquement si `BEWORK_REPAIR_ISOLATED=1` et base locale), `scripts/audit-org-integrity-readonly.ts`, `scripts/test-phase91-idempotence-isolated.ts`

## Décision métier (non appliquée en production)

- Dossier `cmu9n5t3h000913zs15n2qzjc` = MOREL R+1, DEV-2026-0151
- T3 MARTIN = nouveau dossier, DEV-2026-0153
- Identités commerciales historiques : proposition seulement, aucune écriture production de `Project.clientExternalOrgId`
- Métré V5 mixte, planning R1/R8, 13 approvisionnements et fiche de suivi : conservés sur le dossier d’origine jusqu’à confirmation humaine

## Tests

`npm run test:phase9-business-integrity`  
`npm run test:phase91-hub-fingerprint`  
`npm run test:phase91-quote-prefill`  
`npm run test:phase91-quote-decimal`  
`npm run test:phase91-visit-billing`  
Non-régression phases 4, 5, 7 et cœur préparation.  
Écritures uniquement sur base isolée `127.0.0.1:55432`.
