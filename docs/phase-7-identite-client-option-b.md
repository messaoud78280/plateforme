# BeWork — Phase 7 — Identité client et fiabilité des rattachements (Option B)

**Date** : 14 décembre 2026  
**Statut** : livrée en local — **à valider avant production**  
**Interdits respectés** : aucune écriture prod, aucune migration appliquée, aucun backfill, aucun rattachement A/B, aucun commit / push / déploiement, aucun secret modifié.

---

## 1. Diagnostic des anomalies production (lecture seule)

Sources : recette UI authentifiée (assistant) + constats déjà croisés inventaire Phase 6 / MCP (session antérieure). **Requête SQL live non rejouée** dans cette livraison (MCP Supabase non authentifié au moment du rapport).

### Chantier 1 — `cmu9n5t3h000913zs15n2qzjc`  
Rénovation électrique appartement T3 — MOREL (Guyancourt)

| Anomalie | Origine exacte | Catégorie |
|---|---|---|
| Client affiché « URBAN AMÉNAGEMENTS » | `Project.clientId` pointe vers un **User INTERNAL** dont `company` = org utilisatrice ; `buildProjectIdentityCard` / portfolio utilisaient `client.company` comme client commercial | **Erreur de résolution des identités** (+ affichage) |
| Alerte « Client non renseigné » en parallèle | Cohérence Phase 5 testait l’absence de client **commercial** explicite, tandis que l’UI montrait encore la company interne | **Erreur d’affichage** (désalignement règles) |
| Destinataire devis MARTIN CAMILLE | Snapshot / destinataire du devis — **légitime** d’être ≠ client chantier | Pas un bug ; manque de distinction UI claire avant Phase 7 |
| Montant 9 728 € HT | Donnée devis / signé du dossier | Donnée métier (à vérifier métier, pas un bug code) |
| Fiche suivi « Construction maison R+1… » (`cmulo7uc8007712tj69fhit7c`) | Fiche bien liée par **`projectId` = chantier T3** ; intitulé historique incohérent (maison vs appartement). **Pas** de requête par titre | **Erreur de rattachement historique** (données) — affichage par ID correct |
| Suggestion visite MARTIN CAMILLE autre adresse | Ancien scoring trop faible (tokens métier / sujet) | **Erreur de scoring des suggestions** |

### Chantier 2 — `cmu9rnpb3002u13zsky5vm5uw`  
Construction maison R+1 120 m² (Montigny-le-Bretonneux)

| Anomalie | Origine exacte | Catégorie |
|---|---|---|
| Même pattern URBAN + alerte client manquant | Même cause identité / portail INTERNAL | **Résolution identités** + **affichage** |
| Destinataire Marc MOREL | Snapshot devis distinct | OK métier |
| Suggestion visite appartement T3 Guyancourt | Scoring croisé faible | **Scoring suggestions** |
| Même n° contact sur place | Données visite / contacts partagés ou copiés | **Données / rattachement historique** (pas extraction titre) |

### Synthèse catégories

| Catégorie | Présent ? |
|---|---|
| Anciennes données de démonstration | Possible sur org démo — **non confirmé** comme seule cause des deux dossiers MOREL |
| Erreurs de rattachement historiques | Oui — fiche suivi mal intitulée sur bon `projectId` ; contacts / sujets croisés |
| Erreurs de requêtes | Non pour la fiche suivi (filtre `projectId`) |
| Erreurs d’affichage | Oui — client = company interne vs alerte « non renseigné » |
| Erreurs de résolution des identités | Oui — absence de FK commerciale ; confusion portail / org hôte |
| Erreurs de scoring des suggestions | Oui — métier seul / typologie contradictoire acceptés trop facilement |

**Aucune donnée production n’a été modifiée.**

---

## 2. Architecture Option B (préparée, non appliquée)

```
Project.clientExternalOrgId  →  ExternalOrganization  (nullable)
Project.clientId             →  User                  (compte / accès portail — inchangé)
```

Évolution ultérieure prévue : `ProjectParty` — **non implémentée**.

### Fichiers schéma / migration

| Fichier | Rôle |
|---|---|
| `prisma/schema.prisma` | Relation `ProjectCommercialClient`, index org+FK |
| `prisma/migrations/add-project-client-external-org-v1.sql` | SQL pour **revue** uniquement |

**Ne pas appliquer** en production sans validation explicite. **Aucun backfill.**

Contrôles applicatifs : `assertCommercialClientOrg` (host org + type CLIENT / CLIENT_EXT).

---

## 3. Source commune d’identité commerciale

Module : `src/lib/chantier/commercial-client.ts` (`resolveCommercialClient`).

Règles appliquées (liste, signature, identité, cohérence) :

- Pas d’entreprise interne / org hôte comme client auto  
- Créateur, responsable, compte portail, destinataire devis, payeur = rôles distincts  
- Plusieurs chantiers → même `clientExternalOrgId` OK  
- Sans FK → libellé **« Client à renseigner »** + alerte `CLIENT_MISSING` alignée  
- Devis / visite → **suggestions** avec provenance, jamais auto-lien  
- Jamais d’extraction depuis le titre  

---

## 4. Interface de gestion client

- Création chantier : `ProjectCommercialClientField` + API `POST /api/projets` (`clientExternalOrgId` optionnel)  
- Réutilise `/api/commercial/clients` (recherche `?q=`, création) — **pas** de 2ᵉ bibliothèque  
- Panneau Identité : liaison / retrait avec confirmation ; suggestions devis/visite ; lien fiche client  
- `PATCH /api/projets/[id]` accepte `clientExternalOrgId` (staff opérationnel)  
- Snapshots devis / factures **non** réécrits  

Compte portail (`clientId`) reste requis côté staff pour l’ownership org historique.

---

## 5. Suggestions orphelines

Module : `src/lib/chantier/orphan-visit-matching.ts` + `suggestOrphanVisitsForProject`.

- Adresse (n° / voie / CP), commune, org, client, typologie  
- Métier seul **insuffisant**  
- Appartement vs maison → contradiction bloquante  
- CP différent → non suggestable  
- UI : raisons + contradictions + confirmation humaine  

---

## 6. Fiches de suivi

- Affichage toujours par `projectId` (pas de match titre)  
- Alerte `FOLLOW_UP_TITLE_TYPOLOGY_MISMATCH` si intitulé contradictoire  
- **Aucune** fiche déplacée ni supprimée  

---

## 7. Tests

| Suite | Résultat |
|---|---|
| `test:phase4-integrity-p0` | **15/15 PASS** |
| `test:phase5-identity-p0` | **19/19 PASS** |
| `test:phase7-commercial-client-p0` | **15/15 PASS** (nouveaux) |
| `party-labels.test.ts` | OK |

**Total non-régression conservée : 34/34** + 15 Phase 7.

### Contrôles **non** réalisés / impossibles

- Application migration sur une base réelle  
- Prisma local contre prod (AUTH_FAILED / DNS historiques)  
- Recette UI production après déploiement  
- Backfill / rattachement manuel des dossiers MOREL  
- Requête SQL live rejouée le 14/12 (MCP non auth)  

---

## 8. Fichiers modifiés / ajoutés (principaux)

**Ajoutés**  
- `src/lib/chantier/commercial-client.ts`  
- `src/lib/chantier/orphan-visit-matching.ts`  
- `src/lib/chantier/assert-commercial-client-org.ts`  
- `src/lib/chantier/phase7-commercial-client-p0.test.ts`  
- `src/components/chantier/ProjectCommercialClientField.tsx`  
- `prisma/migrations/add-project-client-external-org-v1.sql`  
- `docs/phase-7-identite-client-option-b.md` (ce fichier)  

**Modifiés**  
- `prisma/schema.prisma`  
- `src/lib/chantier/party-labels.ts`, `project-identity.ts`, `project-identity-coherence.ts`  
- `src/lib/chantier/load-project-identity.ts`, `preparation-inputs.ts`, `portfolio.ts`  
- `src/lib/site-visits/create-project-from-visit.ts`  
- `src/app/api/projets/route.ts`, `[id]/route.ts`  
- `src/app/api/commercial/clients/route.ts`  
- `src/components/chantier/CreateChantierForm.tsx`, `ProjectIdentityPanel.tsx`  
- `ProjectSignature.tsx`, `ProjectSignatureCompact.tsx`  
- `package.json`  

---

## 9. Risques

| Risque | Mitigation |
|---|---|
| Migration non appliquée → runtime Prisma si client génère client sans colonne | Ne déployer le code FK qu’**avec** la migration revue |
| Chantiers historiques tous « Client à renseigner » | Attendu ; suggestions + UI de lien ; pas de backfill auto |
| Staff confond compte portail et client commercial | Libellés UI séparés |
| Trop d’alertes typologie sur titres ambigus | Sévérité `A_VERIFIER` ; pas de blocage écriture |

---

## 10. Protocole de recette (après validation + migration)

1. Appliquer la migration SQL sur **environnement de staging** uniquement.  
2. Ouvrir les deux chantiers MOREL : client = « Client à renseigner », **plus** d’affichage URBAN comme client.  
3. Alerte `CLIENT_MISSING` cohérente avec l’affichage.  
4. Lier manuellement un ExternalOrganization MOREL → libellé unique liste / fiche / identité.  
5. Vérifier que les suggestions croisées T3 ↔ maison **n’apparaissent plus**.  
6. Fiche `cmulo7uc…` toujours visible sur T3 + alerte typologie.  
7. Créer un chantier sans client commercial → OK.  
8. Confirmer qu’un devis accepté conserve son snapshot destinataire.  
9. Relancer `npm run test:phase4-integrity-p0 && npm run test:phase5-identity-p0 && npm run test:phase7-commercial-client-p0`.  

**Attendre validation explicite avant mise en production.**
