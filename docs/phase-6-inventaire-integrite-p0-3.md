# BeWork | Phase 6 — Inventaire d’intégrité P0.3

**Date** : 14 décembre 2026  
**Statut** : inventaire **livré** (lecture seule) — **aucune** écriture, migration, rattachement ni validation Phase 5  
**Méthode** : Supabase MCP SQL readonly sur projet `jaxgjtryrnlyelniisrf` (`ACTIVE_HEALTHY`)  
**Prisma local** : AUTH_FAILED (voir diagnostic connexion § ci-dessous et synthèse Vague 0) — **non bloquant** pour cet inventaire

Références : `docs/plan-correction-parcours-chantier.md` (P0.3), `docs/audit-global-bework-apres-phase-5.md`, `docs/phase-5-identite-chantier.md`.

---

## 1. Diagnostic connexion PostgreSQL (Vague 0)

### Configuration Prisma

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}
```

- `DATABASE_URL` : attendu = Transaction pooler Supabase **6543** + `pgbouncer=true` + `sslmode=require`  
- `DIRECT_URL` : attendu = hôte `db.<ref>.supabase.co` **5432** + `sslmode=require`

### Fichiers d’environnement

| Fichier | Rôle | DB keys |
|---|---|---|
| `.env` | Prisma CLI + base | `DATABASE_URL`, `DIRECT_URL` (+ NEXTAUTH minimal) |
| `.env.local` | **Override Next.js** (prioritaire runtime app) | Idem + clés Supabase JS |
| `.env.example` | Modèle | Placeholders |
| `.env.railway` | Token CLI Railway seulement | **Pas** de DATABASE_URL |

### Conflits détectés (sans secrets)

| Contrôle | Résultat |
|---|---|
| Projet cible | Ref `jaxgjtryrnlyelniisrf` — **correspond** au projet MCP / DIRECT host |
| Forme pooler | `postgres.<ref>@aws-…pooler…:6543` — **correcte** |
| Forme direct | `postgres@db.<ref>.supabase.co:5432` — **correcte** |
| Encodage mot de passe | Aucun caractère spécial non encodé ; pas de double-encodage |
| Paramètres pooler | `pgbouncer=true`, `sslmode=require` présents |
| **Conflit `.env` vs `.env.local`** | `DATABASE_URL` : **mots de passe différents** (même hôte/port) |
| Alignement DIRECT | Identique entre `.env` et `.env.local` |
| Cohérence dans `.env` | `DATABASE_URL` et `DIRECT_URL` partagent le même mot de passe |
| Cohérence dans `.env.local` | `DATABASE_URL` ≠ `DIRECT_URL` (mots de passe) |
| Probe Prisma | **AUTH_FAILED** (pooler et direct) |
| MCP SQL | **OK** (autre canal d’auth Management API) |
| Ancienneté fichiers | `.env*` datés **7 nov. 2026** — antérieurs à Phase 5 |

**Cause probable** : mot(s) de passe DB locaux **obsolètes** / désalignés après rotation côté Supabase, **plus** conflit d’override Next (`.env.local` écrase `.env` pour l’app).

**Ce n’est pas** : mauvais projet, mauvais port, mauvais encoding, pause projet (projet healthy).

### Intervention manuelle requise (aucune action agent)

1. Dashboard Supabase → Project Settings → Database → **Database password** / connection strings.  
2. Copier l’URI **Transaction pooler (6543)** et l’URI **Direct (5432)**.  
3. Mettre **la même** paire à jour dans `.env` **et** `.env.local` (éliminer le conflit de mots de passe).  
4. **Ne pas** coller les URI dans le chat.  
5. **Ne pas** modifier Railway dans cette vague (prod peut déjà avoir d’autres secrets valides).  
6. Vérifier localement `SELECT 1` via Prisma.

Tant que Prisma local échoue, continuer les audits via **MCP** comme ici.

---

## 2. Vérification déploiement (Vague 0)

| Contrôle | Résultat |
|---|---|
| Commit local | `b2180493` |
| `origin/main` | `b2180493` (identique) |
| Fichiers Phase 5 dans le commit | `ProjectIdentityPanel.tsx`, `allowed-targets.ts`, APIs identity / orphan-visits — **présents** |
| Railway déploiement actif | **Impossible à vérifier** (CLI : tunnel / unauthorized) |
| Erreurs build / mémoire Railway | **Non vérifiables** |
| TypeScript suites Phase 4/5 | Relancées précédemment : 15/15 + 19/19 PASS |
| Redéploiement | **Non effectué** (consigne) |

---

## 3. Inventaire volumétrique (lecture seule)

| Entité | Total | Notes |
|---|---:|---|
| Organizations | 6 | |
| Users | 42 | |
| Projects (tous / actifs) | 19 / 19 | Aucun archivé |
| ExternalOrganization | 26 | CLIENT_EXT 14 · SUPPLIER 12 |
| CommercialLead | 0 | |
| SiteVisit | 13 | **8 orphelines** · 5 liées |
| PrepStudy | 5 | Toutes avec `projectId` |
| CommercialQuote | 20 | **7 sans projet** · 13 liés |
| CommercialInvoice | 5 | 2 sans `projectId` |
| PrepSchedulePlan | 15 | Toutes avec projet |
| PrepScheduleTask | 266 | |
| Task (app) | 26 | |
| PurchaseOrder | 6 | Toutes avec projet |
| SupplierInvoice | 4 | |
| FollowUpSheet | 15 | 3 sans projet |
| SiteDocument | 2 | |
| ChantierFile | 34 | |
| ProjectAccess | 22 | |
| OrganizationMember | 21 | |

### Répartition orphelins par organisation (IDs techniques)

| Org | Visites orphelines | Devis sans projet |
|---|---:|---:|
| `cmbeworkdemo001org` | 3 | 1 |
| `cmt2nx23j00021k6btoov39gr` | 4 | 3 |
| `cmu6p99c60003a6kgtuhpdv4g` | 1 | 3 |

---

## 4. Contrôles d’intégrité FK / isolation

| Contrôle | Résultat | Interprétation |
|---|---:|---|
| Visite → Project manquant | 0 | Pas de FK cassée |
| Devis → Project manquant | 0 | Idem |
| Study / Plan sans projet | 0 | OK |
| Cross-org visite/devis/study vs project | 0 | Isolation org respectée sur liens existants |
| Facture → devis manquant | 0 | OK |
| Devis avec client ExternalOrg | 15 | Source commerciale souvent présente |
| Devis sans client ExternalOrg | 5 | Surtout imports / smoke |
| Visites avec client ExternalOrg | **1** | Texte `clientName` dominant |
| Visites sans client ExternalOrg | 12 | Normal historique + lacune identité |
| Titres chantier dupliqués / org | 0 | |
| `assignedToId` null | 14 | Responsable souvent manquant |
| Leads | 0 | Pas de pipeline prospect en base |

### Situations normales vs anomalies

| Situation | Classe |
|---|---|
| `SiteVisit.projectId` null | **Souvent légitime** (visite avant chantier) — Phase 4/5 l’autorisent |
| `CommercialQuote.projectId` null | **Souvent historique / commercial avant dossier** — à traiter au cas par cas |
| `Project.clientId` → User INTERNAL | **Anomalie sémantique systémique** (18/19) — voir architecture identité |
| Follow-up / facture sans projet | **À préciser** (3 + 2) — pas forcément bloquant |
| Orphelines démo `demoKey` SETRIM-* | **Probablement seed démo** — conserver ou rattacher manuellement en org démo |

---

## 5. Cartographie des relations (synthèse)

```
Organization
  ├── User / OrganizationMember / ProjectAccess
  ├── ExternalOrganization (CLIENT_EXT | SUPPLIER)
  ├── Project
  │     ├── clientId → User   ← aujourd’hui souvent INTERNAL (portail/owner historique)
  │     ├── assignedToId → User?
  │     ├── SiteVisit?
  │     ├── PrepStudy → PrepTakeoffLine / PrepSchedulePlan
  │     ├── CommercialQuote? → Invoice / Budget
  │     ├── MaterialRequirement / PurchaseOrder
  │     └── FollowUpSheet / ChantierFile / SiteDocument
  ├── SiteVisit (projectId optionnel) → clientExternalOrgId? · commercialQuoteId?
  └── CommercialQuote (projectId optionnel) → clientExternalOrgId? · sourcePrepStudyId?
```

**Relations manquantes structurellement** (pas des FK cassées) :

- Pas de `Project` → `ExternalOrganization` client commercial dédié.  
- Pas de `ProjectParty` / payeur / propriétaire / adresse facturation.  
- `PrepStudy` sans FK directe `siteVisitId` (lien via résolution runtime / scopes).  
- `CommercialLead` vide — rupture Prospect → Client.

---

## 6. Données historiques antérieures Phases 4–5

- Orphelines et `clientId` INTERNAL datent surtout d’**août–octobre 2026** (avant durcissement ID-only).  
- Aucune preuve SQL de **corruption cross-org**.  
- Les liens ID existants (études, plans, devis rattchés) sont **cohérents**.  
- **Conserver en l’état** tout ce qui est déjà lié par ID tant qu’un rattachement manuel n’est pas validé.

---

## 7. Livrables connexes

- Plan de rapprochement orphelins : `docs/phase-6-plan-rattachement-historique.md`  
- Architecture identité client : `docs/phase-6-architecture-identite-client.md`  
- Recette Phase 5 : `docs/phase-5-recette-fonctionnelle.md`

---

## 8. Conclusion P0.3

L’inventaire SQL **est réalisable et réalisé** via MCP malgré AUTH_FAILED Prisma.

**Anomalies confirmées** : orphelines visite/devis (chiffres stables 8 / 7), identité client INTERNAL systémique, conflit credentials locaux, responsables souvent absents.

**Non anomalies** : FK pointant vers des IDs inexistants ; fuites cross-org sur relations liées ; études/plannings orphelins.

**Prochaine étape data** : validation humaine du plan de rattachement — **aucune écriture automatique**.
