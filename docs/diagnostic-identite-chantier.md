# BeWork | Diagnostic et architecture d’identité chantier

Phase 3 — 13 décembre 2026. Analyse seule — aucune migration proposée en code.

---

## 1. Problème

Un conducteur doit distinguer clairement :

| Rôle | Description |
|---|---|
| Client de référence | Partie principale du dossier |
| Donneur d’ordre | Qui commande les travaux |
| Destinataire du devis | Qui reçoit l’offre |
| Payeur | Qui règle (peut différer) |
| Propriétaire | Si distinct |
| Contact sur place | Accès chantier |
| Adresse de facturation | Administrative |
| Adresse d’intervention | Site travaux |
| Responsable commercial | Suivi offre |
| Conducteur de travaux | Pilotage |
| Chef de chantier | Exécution |

Aujourd’hui ces rôles sont **éclatés** et parfois **homonymes** dans l’UI.

---

## 2. Trois représentations actuelles du « client »

| Représentation | Modèle | Usage | Limite |
|---|---|---|---|
| User projet | `Project.clientId` → `User` | ACL / espace client historique | N’est pas une fiche entreprise commerciale |
| ExternalOrganization | `CommercialQuote.clientExternalOrgId`, `SiteVisit.clientExternalOrgId` | Devis, visite, fournisseurs | Pas toujours synchronisé avec Project |
| Texte libre | `SiteVisit.clientName`, `FollowUpSheet.clientName`, snapshots JSON | Affichage / historique | Peut diverger sans alerte |

Adresses :

- `Project.siteAddress` / `siteCity`  
- `SiteVisit.siteAddress`  
- `CommercialQuote.siteAddressSnapshot`  
- Facturation : plutôt snapshots / profil org  

Responsables :

- `Project.assignedToId` (User)  
- `Project.internalManager` (string)  
- `SiteVisit.responsibleId`  
- `CommercialQuote.responsibleId`  

---

## 3. Heuristiques dangereuses

`resolveProjectVisit` / `visitSharesSite` (`src/lib/chantier/preparation-inputs.ts`) :

- Priorité : `projectId` explicite ou devis lié.  
- Sinon : **même code postal + même n° de rue**.  
- Puis scoring de tokens titre/sujet.

Conséquences :

- Deux chantiers **même adresse** peuvent être confondus en lecture.  
- Une visite **mal liée** par `projectId` reste « officielle » même si le sujet métier est incohérent.  
- Contraire à la règle permanente : pas de rapprochement écriture par titre/adresse.

---

## 4. Architecture de référence proposée (compatible existant)

Sans casser l’historique : introduire une **carte d’identité chantier** logique (puis table dédiée en correction ultérieure).

### 4.1 Entité cible (conceptuelle)

`ProjectParty` (futur) ou JSON versionné contrôlé `projectIdentity` :

| Champ | Type | Obligatoire |
|---|---|---|
| `role` | enum (CLIENT_REF, ORDERER, QUOTE_RECIPIENT, PAYER, OWNER, SITE_CONTACT, …) | oui |
| `partyType` | PERSON \| ORGANIZATION | oui |
| `externalOrgId` | FK nullable | si org |
| `userId` | FK nullable | si user plateforme |
| `displayName` | string snapshot | oui (historique) |
| `billingAddressId` / texte snapshot | | selon rôle |
| `siteAddressId` / texte snapshot | | intervention |
| `validFrom` / `validTo` | | historique |

`Project` conserve :

- `organizationId`  
- `siteAddress` = **adresse d’intervention de référence** (ou FK adresse)  
- `clientId` User = **accès portail** éventuel (pas la vérité commerciale seule)

`CommercialQuote` :

- Continue d’utiliser `clientExternalOrgId` + snapshots à l’émission  
- Doit pointer le rôle QUOTE_RECIPIENT / PAYER explicitement

`SiteVisit` :

- `projectId` **obligatoire** avant propagation métré/devis  
- `clientExternalOrgId` + contact sur place distinct  
- `clientName` devient snapshot dérivé, plus source de vérité

### 4.2 Règles de reconciliation

1. **Lecture** : afficher conflits si Project site ≠ Visit site ≠ Quote snapshot.  
2. **Écriture** : exiger IDs ; interdire auto-link par titre/adresse.  
3. **Émission devis / OS / facture** : bloquer si conflits non résolus (sauf payeur distinct justifié).  
4. **Même client × même adresse × N chantiers** : discrimination par `Project.id` + titre + scope ; jamais fusion automatique.

### 4.3 Suppression progressive des heuristiques

| Phase | Action |
|---|---|
| Court terme | Heuristiques = diagnostic UI seulement (« visite orpheline possible ») |
| Moyen terme | Bannir heuristiques des chemins d’écriture / patch commit |
| Long terme | Migration données : créer parties depuis ExternalOrg + snapshots ; conserver textes en historique |

Compatible documents historiques : les snapshots devis/PDF restent la preuve émise ; la carte d’identité gère le **dossier vivant**.

---

## 5. Impacts ChatGPT / patches

- Contexte visite/devis doit exposer les **rôles** et IDs, pas seulement des libellés.  
- Ops modifiant client/adresse → **preview conflit** + confirmation (jamais silent).  
- Interdire qu’un patch VISIT remplace le client projet sans intent explicite + validation.

---

## 6. Premières corrections liées (P0)

- **P0.1** : écriture ID-only (visite/devis/fiche).  
- **P0.2** : carte d’identité + conflits bloquants.  
- Dépendance : P0.2 s’appuie sur inventaire SQL (P0.3) pour soigner la démo sans écraser l’historique.

---

## 7. Tests d’identité (à automatiser)

1. Même ExternalOrg, deux projets, même adresse → listes/alertes/docs séparés.  
2. Visite orpheline même CP → **non rattachée** en écriture ; diagnostic seulement.  
3. Payeur ≠ destinataire devis → autorisé si justifié ; conflit sinon.  
4. Patch tentant de changer client d’un autre projectId → `PROJECT_MISMATCH`.  
5. Après émission devis, changement d’adresse projet → alerte désync snapshot (pas réécriture PDF).
