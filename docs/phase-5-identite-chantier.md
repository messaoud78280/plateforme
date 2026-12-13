# BeWork | Phase 5 — Identité chantier & finalisation P0

Date : 13 décembre 2026  
Statut : **livrée en local — en attente de validation client**  
Périmètre : finalisation P0.1/P0.4 · diagnostic Postgres · P0.2 carte d’identité · cohérence · rattachement orphelines · préparation contextes ChatGPT.

---

## 1. Corrections complémentaires Phase 4

| Sujet | Réalisation |
|---|---|
| `allowedTargetIds` | Calculé **côté serveur** depuis `loadImpactSubgraph` (`collectAllowedTargetIdsFromSubgraph`) — jamais fourni par le navigateur |
| Preview | Branché dans `POST /api/bework-patch/analyze` + `sessionOrganizationId` |
| Commit | Revérification du périmètre dans `commitUniversalPatch` si le sous-graphe a des entités |
| `commercialQuoteId` orphelin | Accepté seulement si le devis appartient au chantier cible (`resolveProjectVisit` + `assertOrphanVisitQuoteForProject`) |
| Tests Phase 4 | **15/15 PASS** conservés |

---

## 2. Diagnostic PostgreSQL

Analyse **sans exposition de secrets** :

| Élément | Constat |
|---|---|
| `DATABASE_URL` | Présent — hôte pooler Supabase, port **6543**, `pgbouncer=true`, `sslmode=require` |
| `DIRECT_URL` | Présent — hôte direct, port **5432** |
| Connectivité Prisma | **Échec AUTH_FAILED** (identifiants pooler invalides / expirés) |

### Intervention manuelle requise (sans coller de secrets dans le chat)

1. Ouvrir le dashboard Supabase (ou Railway) du projet.  
2. Régénérer / recopier l’URI **Transaction pooler** (6543) vers `DATABASE_URL`.  
3. Copier l’URI **direct** (5432) vers `DIRECT_URL` (migrations / outils).  
4. Vérifier que le projet DB n’est pas en pause.  
5. Relancer un `SELECT 1` local — **ne pas** coller les URI dans le chat.

**P0.3 inventaire SQL** : non exécuté (connexion indisponible). Les autres travaux Phase 5 n’ont pas été bloqués.

---

## 3. Carte d’identité chantier

Vue métier commune **sans nouveau stockage Prisma** :

- Construction : `buildProjectIdentityCard` (`src/lib/chantier/project-identity.ts`)
- Chargement : `loadProjectIdentityCard` (org + `projectId` vérifiés)
- API : `GET /api/projets/[id]/identity`
- UI : bouton **Identité du chantier** sur `ProjectSignature` → `Drawer` (`ProjectIdentityPanel`)

Rubriques : générales · client/intervenants · adresses · équipe · travaux · documents · cohérence · suggestions orphelines.

Rôles distingués : `CLIENT_REF`, `PORTAL_USER` (accès ≠ client commercial), `SITE_CONTACT`, `QUOTE_RECIPIENT` (historique si devis émis/accepté).  
`PAYER` / `OWNER` / adresse de facturation : **absents du schéma** → statut `MISSING`, pas d’invention.

---

## 4. Sources de référence retenues

| Information | Source actuelle | Référence recommandée | Validation |
|---|---|---|---|
| Intitulé / adresse intervention | `Project` | `Project` | Confirmé si renseigné |
| Client commercial | `ExternalOrganization` channel CLIENT, sinon User/`company` | ExternalOrg + snapshot devis à l’émission | Conflit si divergences |
| Accès portail | `Project.clientId` → User | Distinct du client commercial | Ne pas fusionner |
| Destinataire devis | `clientSnapshotJson` | Figé à l’émission / acceptation | `HISTORICAL` si SENT/ACCEPTED |
| Responsable | `assignedTo` puis `internalManager` | User assigné | À compléter si vide |
| Visite / métré / devis / planning | IDs explicites + références de lot | `resolve*` ID-only | Ambigu → null + alerte |
| Facturation / payeur / propriétaire | Non modélisé | Proposition Prisma séparée | — |

En cas de contradiction : **signaler**, ne pas choisir automatiquement. Devis accepté : pas d’écrasement des coordonnées.

---

## 5. Contrôles de cohérence

`diagnoseProjectIdentityCoherence` — sévérités :

- `INFORMATION` · `A_COMPLETER` · `A_VERIFIER` · `BLOQUANT` (pour l’action concernée uniquement)

Exemples : client manquant, responsable manquant, visite non rattachée, devis ambigu/expiré, divergence client visite/devis, suivi sur planning obsolète, document d’un autre chantier.

La consultation du dossier n’est jamais bloquée globalement (`blocksAction !== view_project`).

---

## 6. Rattachement manuel des orphelines

- Suggestions : `suggestOrphanVisitsForProject` via `GET .../orphan-visits`
- Écriture : `POST .../orphan-visits` avec `{ visitId, confirm: true }`
- Serveur : org, accès chantier, visite orpheline ou déjà sur ce chantier, devis lié non ambigu
- Refus si déjà rattachée à un **autre** chantier

---

## 7. Contextes ChatGPT

- Garde `project_identity_guard` injectée dans tous les skeletons (`buildChatgptContextSkeleton`)
- Payload détaillé : `toChatgptIdentityPayload(card)` (confirmed / missing / hypotheses / conflicts / references)
- Interdiction explicite de modifier l’identité via patch

---

## 8. Fichiers principaux

**Créés** : `allowed-targets.ts`, `project-identity.ts`, `project-identity-coherence.ts`, `load-project-identity.ts`, `ProjectIdentityPanel.tsx`, APIs `identity` / `orphan-visits`, `phase5-identity-p0.test.ts`, ce document.

**Modifiés** : analyze/commit patch, `preparation-inputs`, `project-binding`, `context.ts`, `ProjectSignature`, page projet, `package.json`, docs journal/plan.

---

## 9. Tests

| Suite | Résultat |
|---|---|
| `test:phase4-integrity-p0` | **15/15 PASS** |
| `test:phase5-identity-p0` | **19/19 PASS** |
| Inventaire SQL P0.3 | **Non exécuté** (AUTH_FAILED) |
| Vérification visuelle navigateur | Non réalisée dans cette session |

---

## 10. Limitations & proposition Prisma (séparée)

Sans migration dans cette phase. Besoins documentés pour une vague ultérieure :

1. Table `ProjectParty` (rôles CLIENT_REF, ORDERER, PAYER, OWNER, SITE_CONTACT…) avec snapshots.  
2. Adresse de facturation distincte (FK ou snapshot).  
3. Rôles internes structurés (commercial, chargé d’étude, conducteur, chef de chantier) au-delà de `assignedTo` / `internalManager`.  
4. Flag `billingSameAsSite`.  

Toute évolution devra être **réversible**, sans mutation automatique des historiques MOREL.

---

## 11. Retour arrière

Code uniquement (pas de migration). Revenir aux fichiers listés §8. Les données production n’ont pas été modifiées.
