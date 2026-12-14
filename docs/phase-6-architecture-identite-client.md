# BeWork | Phase 6 — Architecture d’identité client

**Date** : 14 décembre 2026  
**Nature** : analyse et recommandations — **aucune** table créée, **aucune** migration, **aucune** modification applicative  
**Sources** : schéma Prisma, `POST /api/projets`, `party-labels.ts`, Phase 5 (`project-identity*`), `docs/diagnostic-identite-chantier.md`, inventaire SQL P0.3

---

## 1. Constat SQL actualisé

| Indicateur | Valeur |
|---|---:|
| Projets actifs | 19 |
| `clientId` → User `INTERNAL` | **18** |
| `clientId` → `CLIENT_EXT` | **0** |
| `personType` null | 1 |
| ExternalOrganization CLIENT_EXT | 14 |
| Projets ayant au moins un devis avec `clientExternalOrgId` | 10 |
| Projets sans aucun devis client ExternalOrg | 9 |
| Visites avec `clientExternalOrgId` | 1 / 13 |

Le libellé UI « À définir » n’est donc **pas** un bug d’affichage isolé : `buildProjectPresentation` / `resolveChantierHeaderParties` **refuse** d’afficher un user INTERNAL comme client commercial. Les noms présents dans `Project.title` ne sont **jamais** utilisés comme source d’identité (règle Phase 4/5 — à conserver).

---

## 2. Pourquoi `clientId` pointe vers un utilisateur interne

### Modèle actuel

```prisma
model Project {
  clientId     String   // FK obligatoire → User
  client       User     @relation("ClientProjects", ...)
  organizationId String?
  assignedToId String?
  internalManager String?
  siteAddress / siteCity ...
}
```

Historiquement, `clientId` désigne le **titulaire / owner du dossier dans le SaaS** (espace client plateforme), pas le donneur d’ordre BTP.

### Flux de création (`src/app/api/projets/route.ts`)

1. Utilisateur **non staff** : `clientId = session.user.id` (via `resolveClientTenant`) — si le compte entreprise est `INTERNAL` / gérant, le « client » Prisma = **créateur**.  
2. Utilisateur **staff BeWork** : doit fournir `body.clientId` d’un `User` avec `role: "CLIENT"` — sinon erreur.  
3. Aucune étape obligatoire ne crée / lie une `ExternalOrganization` CLIENT_EXT au `Project`.  
4. Le client commercial apparaît surtout plus tard via **devis** (`clientExternalOrgId` + `clientSnapshotJson`) ou texte visite (`clientName`).

### Conséquence métier

| Intention conducteur | Ce que stocke BeWork aujourd’hui |
|---|---|
| « Client = MOREL » | Souvent seulement dans le **titre** + éventuellement devis ExternalOrg |
| `Project.clientId` | Compte **entreprise / créateur** INTERNAL |
| Affichage Signature | « À définir » (filtre anti-interne) — **comportement voulu** |

Ce n’est pas une corruption SQL : c’est un **choix de modèle legacy** (owner User) collé au libellé « client ».

---

## 3. Définition claire des rôles

| Rôle | Définition BeWork | Porteur possible aujourd’hui | Statut modèle |
|---|---|---|---|
| **Entreprise utilisatrice** | Tenant BeWork qui pilote les dossiers | `Organization` | **Présent** |
| **Créateur du chantier** | User ayant appelé `POST /projets` | `createdAt` implicite / session ; souvent = `clientId` actuel | Présent (indirect) |
| **Responsable du chantier** | Conducteur / chargé d’affaires opérationnel | `assignedToId`, `internalManager` | **Présent** (souvent vide) |
| **Client commercial** | Donneur d’ordre / société facturée au sens marché | `ExternalOrganization` type CLIENT_EXT sur devis/visite | **Présent mais non lié au Project** |
| **Maître d’ouvrage** | Entité pour qui les travaux sont réalisés | Souvent = client commercial ; parfois distinct | **Non modélisé** à part |
| **Propriétaire** | Propriétaire du bien | — | **Absent** (Phase 5 : MISSING) |
| **Payeur** | Qui règle | — | **Absent** |
| **Destinataire facture / devis** | Snapshot à l’émission | `clientSnapshotJson` devis/facture | **Présent historique** |
| **Contact sur chantier** | Accès / présentiel | `SiteVisit.contactName` / phone | **Présent partiel** |
| **Adresse des travaux** | Site d’intervention | `Project.siteAddress/City`, visite, snapshot devis | **Présent** (multi-sources) |
| **Adresse de facturation** | Administrative | — | **Absente** |

Ces rôles **peuvent** être la même personne physique ou des entités distinctes — le modèle doit le permettre sans fusion forcée.

---

## 4. Solutions possibles (réutiliser l’existant)

### Option A — Canoniser sans nouvelle table (court terme, recommandé avant P1)

1. Garder `Project.clientId` = **accès portail / owner User** (renommer sémantique UI : « Compte plateforme », pas « Client »).  
2. Afficher le **client commercial** depuis, dans l’ordre :  
   - `ExternalOrganization` déjà sur devis courant / accepté ;  
   - `SiteVisit.clientExternalOrgId` de la visite résolue ;  
   - suggestions Phase 5 (conflits visibles).  
3. CTA création : « Lier un client » → fiche `ExternalOrganization` existante (`/devis-facturation/clients`) + enregistrement du lien (nécessitera **plus tard** un champ ou Party).  
4. Panneau Identité Phase 5 déjà distingue `CLIENT_REF` vs `PORTAL_USER`.

**Limite** : sans champ `Project` → ExternalOrg, le lien reste **dérivé** des devis/visites (fragile si aucun devis).

### Option B — Champ FK minimal sur Project (migration ultérieure)

Ajouter par ex. `Project.clientExternalOrgId` (nullable) + éventuellement `billingAddressJson`.

- Compatible multi-chantiers / même client (même FK ExternalOrg).  
- N’écrase pas les snapshots devis.  
- `clientId` User reste pour le portail.

### Option C — `ProjectParty` (proposition Phase 5, moyen terme)

Table rôles : `CLIENT_REF`, `ORDERER`, `PAYER`, `OWNER`, `SITE_CONTACT`, `QUOTE_RECIPIENT`, …

- Couvre payeur ≠ MOA, multi-intervenants.  
- Snapshots optionnels par rôle.  
- Plus lourd ; à faire **après** validation recette Phase 5 et P0.3 rattachements.

### Option D — Interdite

- Déduire le client depuis `Project.title`.  
- Remplacer silencieusement `clientId` INTERNAL par un ExternalOrg inventé.  
- Fusionner User et ExternalOrganization.

---

## 5. Compatibilités à garantir

| Scénario | Exigence |
|---|---|
| Plusieurs chantiers / même client commercial | Même `ExternalOrganization` ; `Project` distincts ; pas de partage de métré/devis |
| Plusieurs intervenants / chantier | Parties multiples (Option C) ou ProjectAccess + responsables |
| Devis émis / acceptés | `clientSnapshotJson` **immuable** ; divergence → alerte Phase 5, pas écrasement |
| Factures | `clientExternalOrgId` + snapshot déjà présents — aligner sur CLIENT_REF |
| Visite orpheline | `clientName` texte + éventuel ExternalOrg ; rattachement ID-only |

---

## 6. Impacts devis / factures

- Aujourd’hui le **vrai** client marché vit déjà côté commercial (`clientExternalOrgId`).  
- Le trou est l’**affichage chantier** et l’absence de lien Project → ExternalOrg.  
- Corriger l’UI/API de création chantier (exiger ou proposer un client ExternalOrg) aura plus d’effet que de « réparer » les 18 `clientId` INTERNAL (qui peuvent rester owners légitimes).

---

## 7. Recommandation d’ordre (sans exécution)

1. Valider recette Phase 5 (panneau identité / alertes).  
2. Aligner credentials locaux (Vague 0).  
3. Traiter rattachements orphelins classe A/B (plan séparé).  
4. Décision produit : Option A (sémantique + dérivation) puis B (FK) ; C si payeur/MOA distincts deviennent bloquants.  
5. Seulement ensuite vague P1 libellés / parcours.

**Aucune table n’est créée dans cette phase.**
