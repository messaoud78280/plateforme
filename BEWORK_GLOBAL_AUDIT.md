# BEWORK — AUDIT GLOBAL / CARTOGRAPHIE COMPLÈTE

> **Nature** : photographie lecture seule de l’état actuel.  
> **Date de capture** : 2026-10-03  
> **Interdit dans cet audit** : modification code, DB, migration, seed, backfill, déploiement, commit.  
> **Périmètre** : dépôt `plateforme` (app Next.js + Prisma + Supabase + Railway).

---

## 1. Architecture générale

### Stack constatée

| Couche | Technologie | Version / note |
|--------|-------------|----------------|
| Framework | Next.js App Router | **16.1.6** |
| UI | React | **19.2.3** |
| Langage | TypeScript | présent dans tout `src/` |
| ORM | Prisma Client | **^5.22.0** |
| Base | PostgreSQL via Supabase (pooler) | schéma Prisma 169 modèles |
| Auth | NextAuth (Credentials) | **^4.24.13** + `@next-auth/prisma-adapter` |
| Stockage fichiers | Supabase Storage | `@supabase/supabase-js` **^2.95.3** |
| Email | Brevo API (via `src/lib/email.ts`) + nodemailer en dépendance | `BREVO_API_KEY` / `EMAIL_FROM` |
| PDF | jspdf, pdf-parse, helpers maison | devis / factures / CR / notice |
| Hébergement | Railway (prod app) + Vercel (status GitHub aussi) | scripts `deploy-railway.sh` |
| Node | `>=20` | packageManager npm@11.6.2 |

### Architecture Next.js

- **App Router** sous `src/app/`
- Routes marketing publiques nombreuses (SEO / formation / pain pages)
- Espace applicatif sous `/dashboard/**`
- API REST sous `/api/**` (Route Handlers)
- Auth NextAuth : `/api/auth/[...nextauth]`
- Composants React sous `src/components/`
- Domaine métier sous `src/lib/` (~150 dossiers/modules)

### Domaines métier principaux

1. **Chantier / dossier projet** (`Project`, `ProjectScope`, workspace)
2. **Visites & métrés** (`SiteVisit`, `PrepStudy`, moteur formules)
3. **Devis & facturation** (`CommercialQuote*`, invoices, situations)
4. **Planning** (`PrepSchedulePlan` / tasks / Gantt)
5. **Suivi chantier** (`FollowUpSheet`, attention, à traiter)
6. **Documents / GED** (`ChantierFile`, `SiteDocument`, Document hub)
7. **IA / ChatGPT** (`bework_chatgpt_context_v1` → `bework_patch_v1`)
8. **Commercial annexe** : bibliothèque ouvrages, ressources chantier, commandes, fournisseurs
9. **Pilotage travaux** (module parallèle `WorksitePilotage*`)
10. **Agenda / messagerie / équipe / admin plateforme**

### Arbre simplifié

```
plateforme/
├── prisma/
│   ├── schema.prisma          # 169 modèles
│   └── migrations/            # 117 entrées
├── src/
│   ├── app/
│   │   ├── (marketing pages…)
│   │   ├── dashboard/         # app métier
│   │   ├── formation/
│   │   ├── api/               # 288 route handlers
│   │   └── connexion|inscription|…
│   ├── components/            # 621 fichiers ts/tsx
│   │   ├── chantier/
│   │   ├── commercial/
│   │   ├── preparation/
│   │   ├── bework-patch/
│   │   ├── follow-up/
│   │   ├── ged/
│   │   └── dashboard/
│   └── lib/                   # ~150 modules
│       ├── bework-patch/      # pipeline universel ChatGPT
│       ├── bework-context/    # snapshot chantier + adapters
│       ├── preparation/       # métré + planning engine
│       ├── commercial/        # devis / PDF / sync
│       ├── chantier/          # workspace / portfolio / états
│       ├── site-visits/
│       ├── site-documents/
│       ├── ged/
│       ├── auth*.ts
│       └── storage/
├── scripts/                   # smokes / seeds / tests prod
└── public/
```

### Auth / organisations / utilisateurs

- **NextAuth Credentials** (`src/lib/auth.ts`) — sessions JWT/DB via adapter Prisma
- Modèles : `User`, `Organization`, `OrganizationMember`, `Invitation`, `Account`, `Session`
- Accès chantier : `ProjectAccess`, contrôles API (`requirePrepApiContext`, `authz.ts`)
- Admin plateforme : console `/admin/**` + audit `PlatformAdminAuditEvent`
- Isolation multi-tenant : filtre systématique `organizationId` côté Prisma (pas de RLS Postgres applicatif documenté comme source de vérité — Supabase RLS existe potentiellement pour Storage ; l’app s’appuie sur le service role + filtres org)

### Stockage / emails / déploiement

- **Storage** : `src/lib/storage/*`, `src/lib/supabase.ts` (browser / server / service_role)
- **Emails** : Brevo (`src/lib/email.ts`), invitations équipe, contact, relances
- **Railway** : service `plateforme`, token `.env.railway`, deploy GitHub → Railway status

---

## 2. Cartographie des pages

> **Légende ÉTAT** : `actif` · `partiel` · `legacy` · `probablement inutilisé`

### Accueil & marketing

| ROUTE | COMPOSANT PRINCIPAL | OBJECTIF | DONNÉES | API | ÉTAT |
|-------|---------------------|----------|---------|-----|------|
| `/` | `src/app/page.tsx` + composants Home* | Landing BeWork | contenu statique / CMS léger | contact | actif |
| `/formation` | pages formation | Offre formation | contenu | — | actif |
| `/tarifs`, `/faq`, `/contact`, `/essayer` | pages marketing | Conversion | leads éventuels | `/api/contact` | actif |
| `/ressources/**`, `/blog/**`, pain pages SEO | pages contenu | SEO / guides | MD/contenu | — | actif |
| `/demonstrations/**` | démos produit | Showcases | fixtures / démo | — | partiel |

### Auth / compte

| ROUTE | COMPOSANT | OBJECTIF | DONNÉES | API | ÉTAT |
|-------|-----------|----------|---------|-----|------|
| `/connexion/**` | auth UI | Login clients/agents/démo | User/Org | NextAuth | actif |
| `/inscription/**` | signup | Onboarding SaaS | User/Org | `/api/auth/*` | actif |
| `/invitation/**` | accept invitation | Équipe | Invitation | `/api/auth/accept-invitation` | actif |
| `/admin/**` | console plateforme | Ops BeWork | orgs, essais | admin APIs | actif |

### Dashboard cœur chantier

| ROUTE | COMPOSANT | OBJECTIF | DONNÉES | API | ÉTAT |
|-------|-----------|----------|---------|-----|------|
| `/dashboard` | AccueilOps / PersonaHome | Cockpit | attention, KPIs | `/api/a-traiter`, alerts | actif |
| `/dashboard/projets` | portfolio chantiers | Liste chantiers | Project | chantier APIs | actif |
| `/dashboard/projets/[id]` | fiche chantier / workspace | Dossier chantier | Project + scopes + cards | `getProjectWorkspace` (server) | actif |
| `/dashboard/projets/[id]/preparation/[scopeId]` | page lot | Cartes métré/devis/planning | ProjectScope + refs | workspace | actif |
| `/dashboard/projets/[id]/suivi-planning` | suivi planning | Vue planning liée | PrepSchedulePlan | planning APIs | actif |
| `/dashboard/projets/[id]/documents-chantier/**` | GED chantier | Documents | ChantierFile / SiteDocument | `/api/chantier/files/*` | actif |
| `/dashboard/projets/[id]/plan-source` | plan source | Visualisation plan | PrepStudy sources | prep plan-source | actif |
| `/dashboard/visites-metres` | hub visites | Liste visites | SiteVisit | site-visits APIs | actif |
| `/dashboard/visites-metres/[id]` | fiche visite | Relevés / photos | SiteVisit* | site-visits APIs | actif |
| `/dashboard/visites-metres/etudes/[id]` | PrepStudyWorkspace | Métré / quantitatif | PrepStudy/params/lines | prep-studies APIs | actif |
| `/dashboard/visites-metres/etudes/[id]/planning/[planId]` | PrepSchedulePlanView | Planning Gantt | PrepSchedulePlan/tasks | prep schedule APIs | actif |

### Devis / facturation

| ROUTE | COMPOSANT | OBJECTIF | DONNÉES | API | ÉTAT |
|-------|-----------|----------|---------|-----|------|
| `/dashboard/devis-facturation/**` | CommercialWorkspace | Hub commercial | Quote/Invoice/… | `/api/commercial/**` | actif |
| `/dashboard/devis-facturation/devis/[id]` | fiche devis | Édition / envoi | CommercialQuoteVersion | quotes APIs + PDF | actif |
| `/dashboard/devis-facturation/factures/**` | factures | Facturation | CommercialInvoice | invoices APIs | actif |
| `/dashboard/devis/**` (hors facturation) | bibliothèque / DPGF / dico / ressources | Référentiel & outils devis | WorkItem, Dpgf*, SiteResource | library APIs | partiel / actif selon sous-module |
| `/dashboard/facturation` | à facturer | Relances / situations | invoices / progress | commercial | actif |

### Planning / suivi / documents

| ROUTE | COMPOSANT | OBJECTIF | DONNÉES | API | ÉTAT |
|-------|-----------|----------|---------|-----|------|
| `/dashboard/planning` | board planning | Vue transversale | plans / tâches | planning-board | partiel |
| `/dashboard/fiches-suivi/**` | FollowUpWorkspace | Suivi chantier | FollowUpSheet | follow-up APIs | actif |
| `/dashboard/documents` | GED hub | Documents multi-origines | Document / ChantierFile | `/api/documents/**` | actif |
| `/dashboard/a-traiter` | board attention | File d’actions | FollowUp alerts | a-traiter APIs | actif |

### Autres modules dashboard

| ROUTE | OBJECTIF | ÉTAT |
|-------|----------|------|
| `/dashboard/agenda` | Agenda | actif |
| `/dashboard/messagerie`, `/dashboard/messages` | Messagerie chantier | actif |
| `/dashboard/equipe` | Membres / invitations | actif |
| `/dashboard/clients`, `/dashboard/fournisseurs`, `/dashboard/commandes` | CRM / achats | actif / partiel |
| `/dashboard/contrats-annuels` | Contrats de service | actif |
| `/dashboard/pilotage-travaux/**` | Pilotage (autre modèle `WorksitePilotage`) | partiel — parallèle au dossier chantier Prep |
| `/dashboard/skills/cctp`, `/ppsps` | Skills IA documentaires | partiel |
| `/dashboard/assistant-ia/**` | Assistant IA générique | partiel |
| `/dashboard/parametres/**` | Paramètres org | actif |
| `/dashboard/design-system` | DS interne | probablement inutilisé en prod métier |
| `/dashboard/simulation`, `/dashboard/rentabilite` | Outils économiques | partiel |

---

## 3. Modèle de données (schema.prisma)

**169 modèles Prisma · 117 migrations**

### CHANTIER
| Modèle | Rôle | Relations clés | Version / statut | Risques |
|--------|------|----------------|------------------|---------|
| `Project` | Chantier | org, scopes, studies, quotes, plans | `status` / chantierStatus | titre/adresse parfois dupliqués ailleurs |
| `ProjectScope` | Lot / périmètre | refs study/quote/plan | `reference*Id` | **références stale** possibles |
| `ProjectAccess` | ACL chantier | user ↔ project | — | à croiser avec OrganizationMember |
| `ProjectChannel` | Messagerie projet | participants | — | — |

### VISITE
| Modèle | Rôle | Notes |
|--------|------|-------|
| `SiteVisit` | Visite terrain | mesures, médias, missing info |
| `SiteVisitMeasurement` | Relevés | quantités / dimensions |
| `SiteVisitMedia` | Photos | Storage |
| `SiteVisitMissingInfo` | Points manquants | — |

Version ChatGPT = **empreinte dérivée** (pas de colonne version).

### MÉTRÉ
| Modèle | Rôle | Versioning |
|--------|------|------------|
| `PrepStudy` | Étude métré | `version` int + `archivedAt` |
| `PrepParameter` | Paramètres | `provenance`, `hypothesisId`, `sourceRef` |
| `PrepTakeoffLine` | Postes | `validatedQuantity` / `computedQuantity` / `declaredQuantity` |
| `PrepImport` | Journal imports | fingerprint |
| `PrepStudyEvent` | Events | — |
| `PrepChatgptPatch` | Journal legacy patch métré | versionBefore/After |

### DEVIS
| Modèle | Rôle | Versioning |
|--------|------|------------|
| `CommercialQuote` | En-tête devis | `currentVersionId`, `acceptedVersionId`, status |
| `CommercialQuoteVersion` | Version | `versionNumber`, `lockState` |
| `CommercialQuoteLine` / `Section` | Contenu | liés à versionId |
| `CommercialQuoteSnapshot` | Snapshot PDF accepté | figé |
| `PrepQuoteLink` / `PrepQuoteTransfer` | Pont métré↔devis | `studyVersion`, qtyAtTransfer |
| `CommercialQuoteChatgptPatch` | Journal patch devis | — |

### PLANNING
| Modèle | Rôle | Versioning |
|--------|------|------------|
| `PrepSchedulePlan` | Plan | `status` CURRENT/INITIAL/ARCHIVED, `revisionNumber`, `revisionKind`, `studyVersionAtGeneration` |
| `PrepScheduleTask` | Tâches | dépendances JSON, duration, qty snapshot |
| `PrepScheduleTakeoffLink` / `QuoteLink` / `Dependency` / `Event` | Liens & journal | — |

### SUIVI
| Modèle | Rôle |
|--------|------|
| `FollowUpSheet` | Fiche suivi (lien optionnel `prepSchedulePlanId`) |
| `FollowUpTimelineEvent` / `FollowUpAlertSettings` | Timeline / alertes |

### DOCUMENTS / NOTICE / CR
| Modèle | Rôle |
|--------|------|
| `SiteDocument` | CR / NOTICE / autres kinds | `versionNumber` (souvent non bumpé), status DRAFT/FINALIZED/ARCHIVED |
| `SiteDocumentMedia` / `SiteDocumentChatgptImport` | Médias / imports IA |
| `ChantierFile` / `ChantierFolder` / `Document` | GED multi-origine |

### FACTURATION
`CommercialInvoice*`, `CommercialPayment`, `CommercialProgressStatement*`, `CommercialAmendment*`, `CommercialRetentionGuarantee`, `SupplierInvoice`, `Invoice` (legacy possible)

### UTILISATEURS / ORGS
`User`, `Organization`, `OrganizationMember`, `Invitation`, `Subscription`, `AccessAuditLog`, `PlatformAdmin*`

### IA / PATCH
`BeworkUniversalPatch` (journal universel) · `PrepChatgptPatch` · `CommercialQuoteChatgptPatch` · `SiteDocumentChatgptImport`

### AUTRES domaines volumineux
Pilotage (`WorksitePilotage*`), bibliothèque (`CommercialWorkItem*`, `SiteResource*`), agenda, messagerie, commandes, contrats annuels, skills CCTP/PPSPS, DPGF, leads…

---

## 4. Dossier chantier — workflow actuel

```
Projet
  → Visite (optionnelle)
  → Métré (PrepStudy)
  → Devis (CommercialQuote + Version)
  → Planning (PrepSchedulePlan)
  → Suivi (FollowUpSheet)
  → Notice / Compte rendu (SiteDocument)
  → Facturation (Invoice / situations)
```

| Transition | Lien DB | Source de vérité | Version | Propagation auto | Stale | Multi-docs | CURRENT |
|------------|---------|------------------|---------|------------------|-------|------------|---------|
| Projet → Scope | `ProjectScope.projectId` | Scope ACTIVE | — | non | — | N scopes | refs `reference*` |
| Visite → Projet | `SiteVisit.projectId` | Visite | empreinte CTX-07 | non | fingerprint patch | N visites | N/A |
| Visite → Métré | lien faible / manuel | PrepStudy | `PrepStudy.version` | non auto | — | N studies | study non archivée |
| Métré → Devis | `PrepQuoteTransfer` + `PrepQuoteLink` + `sourcePrepStudyId` | Lignes devis (version courante) ; qty métré via liens | `studyVersion` transfer vs study.version | **non** (revalider) | `evaluateQuoteStudySyncState` | N devis / lot | `currentVersionId` |
| Métré → Planning | `PrepSchedulePlan.studyId` + takeoff links | Plan CURRENT | `studyVersionAtGeneration` | **non** (régénérer) | CTX-04 planning-sync | N plans (risque multi-CURRENT) | `resolveCurrentSchedulePlan` |
| Devis → Planning | `quoteId` optionnel + quote links | Plan | — | non | — | — | — |
| Planning → Suivi | `FollowUpSheet.prepSchedulePlanId` | Fiche suivi | empreinte FOLLOW_UP | non | fingerprint | N fiches | status ≠ ARCHIVE |
| Projet → Notice/CR | `SiteDocument.projectId` + kind | Document | empreinte contenu (≠ versionNumber) | non | fingerprint | N docs | non ARCHIVED |
| Devis → Facture | progress statements / invoices | Invoice | — | workflows dédiés | — | N | — |

### Ambiguïtés signalées

1. **Scope vs global** : études/plans avec `scopeId` null vs scopés ; workspace utilise fallbacks globaux.
2. **`referenceSchedulePlanId` stale** : peut pointer ARCHIVED alors qu’un CURRENT existe (corrigé en résolution lecture ; pointeur DB peut rester stale).
3. **Multi-CURRENT planning** : régénérations répétées ont pu laisser plusieurs `status=CURRENT` (résolution par revisionNumber/createdAt).
4. **Deux « mondes » pilotage** : dossier Prep (`Project`/`Prep*`) vs module `WorksitePilotage*`.
5. **Devis accepté vs current** : rentabilité peut lire `acceptedVersionId` plutôt que `currentVersionId`.

---

## 5. Versioning — audit

### Synthèse des modèles « version courante »

| Domaine | Champ(s) | Nouvelle version | CURRENT | Archive | Stale | Anciennes modifiables ? |
|---------|----------|------------------|---------|---------|-------|-------------------------|
| Visite | empreinte SHA (pas en DB) | recalcul lecture | N/A (1 ligne) | statut métier | fingerprint patch | oui in-place |
| Métré | `PrepStudy.version` | +1 à chaque save/import/patch | ligne `archivedAt=null` | soft archive | expectedVersion / undo | oui sur current |
| Devis | `currentVersionId` + `versionNumber` | `newVersion()` copie | FK explicite | anciennes conservées | lockState + sync métré | seulement DRAFT |
| Planning | status + revisionNumber + revisionKind | replace → ARCHIVED + nouveau CURRENT | `resolveCurrentSchedulePlan` | status ARCHIVED | studyVersionAtGeneration | CURRENT oui ; ARCHIVED non navigation défaut |
| Suivi | empreinte (title/status/notes/planId) | recalcul | status ≠ ARCHIVE | ARCHIVE | fingerprint | oui |
| Notice/CR | empreinte contenu ; `versionNumber` DB | update **ne bump pas** toujours | doc par id | ARCHIVED | fingerprint | DRAFT oui |
| Patch universel | `previewFingerprint` + versionsBefore/After | journal post-commit | N/A | — | PREVIEW_STALE | — |

### Implémentations divergentes trouvées

- `find` / `findFirst` + `orderBy createdAt` (subgraph planning patch)
- `orderBy revisionNumber desc` (context builders)
- `resolveCurrentSchedulePlan` (workspace — canonique UI)
- FK `currentVersionId` (devis)
- Empreintes dérivées (visite / suivi / CR / notice)
- `referenceSchedulePlanId` / `referenceStudyId` / `referenceQuoteId` (baselines scope)

### Champs recherchés (présents)

`version`, `versionNumber`, `revisionNumber`, `revisionKind`, `CURRENT`, `INITIAL`, `ARCHIVED`, `studyVersionAtGeneration`, `referenceSchedulePlanId`, `base_version`, `previewFingerprint`, `currentVersionId`

---

## 6. Système ChatGPT

### Pipeline universel

```
bework_chatgpt_context_v1
  → (copié dans ChatGPT)
  → bework_patch_v1 collé
  → POST /api/bework-patch/analyze  (parse + impact + fingerprint + eligibility)
  → confirmation UI
  → POST /api/bework-patch/commit   (re-analyze + fingerprint + TX atomique)
```

Fichiers centraux : `bework-patch/{build-context,parse,analyze,operations-catalog,commit/*}`, `bework-context/*`, UI `components/bework-patch/*`.

### Distinction PARSER / PREVIEW / COMMIT

| Couche | Rôle |
|--------|------|
| **PARSER** | Valide JSON/schema/ops catalogue — **aucune DB** |
| **PREVIEW** | Impact Engine simulation — **aucune écriture** |
| **COMMIT** | Sous-ensemble d’ops réellement appliquées + journal `BeworkUniversalPatch` |

> Une op dans `supported_operations` / catalogue **n’est pas** forcément commitable.

### Matrice par section

| Section | Contexte | Previewable (principal) | Commitable réel | Protections |
|---------|----------|-------------------------|-----------------|-------------|
| **TAKEOFF** | adaptTakeoffForChatgptContext | update_parameter (+ impacts dérivés) ; update_line partiel | **update_parameter** surtout | provenance PROTECTED_SOURCE ; devis protégés → SAFE_PARTIAL ; stale study.version |
| **QUOTE** | buildQuoteContext | update_quote_item | **update_quote_item** QUOTE_ONLY | SENT/ACCEPTED… PROTECTED_ENTITY |
| **PLANNING** | buildPlanningContext | 6 ops | update_task, update_duration, update_crew, update_productivity, update_workload, update_dependency | pas de remontée métré ; stale revisionNumber |
| **VISIT** | adaptVisit + empreinte | update_visit (texte) | **update_visit** subject/client_need/comments | fingerprint visit |
| **FOLLOW_UP** | buildFollowUpContext | update_follow_up | **update_follow_up** title/notes | fingerprint |
| **REPORT** | document COMPTE_RENDU | update_report | **update_report** champs texte sûrs | fingerprint ; kind strict |
| **NOTICE** | document NOTICE | update_notice | **update_notice** champs texte sûrs | fingerprint ; kind strict |

### Legacy encore présent (écritures gated / défaut off)

- `src/lib/preparation/chatgpt-patch/`
- `src/lib/commercial/chatgpt-patch/`
- Routes `/api/prep-studies/.../chatgpt-patch/*`
- Routes `/api/commercial/quotes/.../chatgpt-patch/*` et `chatgpt-bundle/*`
- Imports SiteDocument chatgpt
- Gate : `legacy-chatgpt-patch-gate.ts` (écritures désactivées par défaut → 410)

---

## 7. Provenance des données

### Enums / kinds

| Kind | Sens BeWork |
|------|-------------|
| MEASURE | relevé retenu (`RELEVE` / `RELEVE_A_VERIFIER`) |
| PLAN | issu d’un document identifiable |
| MANUAL | saisie utilisateur (`SAISIE_MANUELLE`) |
| CALCULATION | dérivé formule |
| HYPOTHESIS | provisoire / pédagogique (`HYPOTHESE`) |
| UNKNOWN | provenance absente |

Quantités ligne : `validated_quantity` > `computed` / engine > `declared`.

### Où c’est créé / modifié / résolu

| Lieu | Rôle |
|------|------|
| Import bundle / PrepImport | création provenance initiale |
| UI PrepStudyWorkspace | édition → souvent SAISIE_MANUELLE |
| `bework-context/provenance.ts` | mapping + **garde evaluateSourceProtection** |
| `bework-patch/impact/source-protection.ts` | garde analyze/commit |
| `resolve-planning-source.ts` | conserve HYPOTHESIS à la propagation planning |
| Quote bridge | validatedQuantity prioritaire pour qty devis |

### Risque hypothèse → valeur réelle

- **Historique** : possible via patch legacy / UI / mauvaise régénération.
- **Actuel (moteur)** : `PROTECTED_SOURCE_CONFLICT` bloque MANUAL/MEASURE/PLAN/validated écrasés par HYPOTHESIS/UNKNOWN sans `TECHNICAL_OVERRIDE`.
- **Résidu** : anciennes HYPOTHESIS documentaires restent en dossier ; ne doivent pas être « promues » silencieusement.

---

## 8. Sources de vérité

| Concept | Source canonique actuelle | Concurrents / ambiguïtés |
|---------|---------------------------|--------------------------|
| Titre chantier | `Project.title` | titres plans/devis « DÉMONSTRATION — … » |
| Client | Commercial client / visite `clientName` | plusieurs tables client |
| Lot / scope | `ProjectScope` ACTIVE | studies/plans `scopeId` null |
| Métré | `PrepStudy` non archivé (+ ref scope) | multi-studies par projet |
| Quantité métré | validated → computed/engine → declared | hypothèses documentaires |
| Prix | ligne devis version courante | bibliothèque / price-check |
| Devis de référence | `ProjectScope.referenceQuoteId` sinon heuristiques workspace | multi-devis |
| Planning courant | `resolveCurrentSchedulePlan` (status CURRENT…) | `referenceSchedulePlanId` stale |
| Statut chantier | `Project` status / chantierStatus | preparation-state dérivé |
| Documents | GED `ChantierFile` + `SiteDocument` par kind | Document legacy |
| Version courante | **dépend du domaine** (voir §5) | 3 modèles coexistent |

---

## 9. Duplications / legacy

| Élément | Classe |
|---------|--------|
| Pipeline `bework-patch` universel | **ACTIVE** |
| `preparation/chatgpt-patch` + routes prep | **LEGACY MAIS UTILISÉ (UI)** — écritures gated |
| `commercial/chatgpt-patch` + bundle | **LEGACY MAIS UTILISÉ (UI)** — écritures gated |
| Import JSON bundle métré | **ACTIVE** (création étude) |
| Module `WorksitePilotage*` vs dossier Prep | **ACTIVE en parallèle** — à clarifier produit |
| `Invoice` vs `CommercialInvoice` | **À CONFIRMER** / possible legacy |
| Helpers résolution planning (orderBy vs resolveCurrent) | **ACTIVE** — partiellement harmonisé |
| Deux hubs devis (`/dashboard/devis` vs `/devis-facturation`) | **ACTIVE** (périmètres différents) |
| `metre-chatgpt-context` hors pipeline universel | **LEGACY / À CONFIRMER** |
| Design-system dashboard page | **probablement inutilisé** métier |

---

## 10. Performance — 10 zones coûteuses

1. **`getProjectWorkspace`** — Vague de lectures scopes/studies/plans/quotes/transfers/links/sections (page chantier).
2. **Ouverture fiche devis** — versions + lignes + composition + price-check.
3. **Planning Gantt** — chargement tasks + computeSchedule + leveling.
4. **PrepStudyWorkspace** — paramètres + lignes + moteur computeStudy.
5. **GED / documents** — listes + signed URLs + previews PDF.
6. **Attention / à-traiter** — agrégations multi-sources + escalades.
7. **Messagerie realtime** — listeners / badges.
8. **PDF devis/facture** — génération jspdf côté serveur.
9. **Context ChatGPT TAKEOFF** — snapshot projet large (params/lines/sources).
10. **Pool Prisma / Supabase 6543** — risque saturation connexions sous N requêtes séquentielles (historique timeouts TX planning deps).

Signaux : peu de caching applicatif agressif ; `cache()` React ponctuel ; pas de SSE généralisé hors messagerie/attention.

---

## 11. UX / Navigation

### Parcours principal constaté

- Sidebar dashboard (`AppSidebar` / `DashboardNav`)
- Fiche projet → cartes modules → lots (`preparation/[scopeId]`)
- Deep-links : métré, devis, planning/[planId], suivi, documents
- Modal BeWork Patch (analyze → preview → commit)
- Retours : breadcrumbs / liens workspace ; pas toujours un historique de versions clair pour l’utilisateur

### Risques UX observés

| Situation | Risque |
|-----------|--------|
| Pointeur scope stale (avant fix résolution) | Ouvrir ancien planning |
| Multi-CURRENT planning | Confusion « lequel est le bon » |
| Message stale métré/devis/planning | Action requise mal comprise |
| Patch ChatGPT catalogue > commit | Attente non tenue (« op supportée » mais non appliquée) |
| Deux entrées devis | Navigation fragmentée |
| Pilotage travaux vs dossier Prep | Double parcours chantier |
| Documents ARCHIVED encore listables selon filtres | Version obsolète ouverte |
| Régénération planning répétée | Doublons CURRENT accumulés |

États vides / alertes : workspace cards (`À préparer`, `À jour`, `Action requise`, `À revalider`) + preparation-state.

---

## 12. Sécurité / multi-tenant

| Contrôle | État constaté |
|----------|---------------|
| Filtre `organizationId` Prisma | pattern dominant |
| `projectId` sur entités chantier | présent |
| NextAuth session | Credentials + rôles org |
| API prep | `requirePrepApiContext` |
| Storage | service_role serveur ; signed URLs |
| RLS Postgres app | **non** source de vérité principale (Storage Supabase peut avoir RLS) |
| Routes debug | `/api/_debug/*`, `/api/debug-*` — **à auditer** en prod |
| Cross-org | risques surtout si oubli de filtre org sur une query |

Aucun secret n’est reproduit dans ce document.

---

## 13. PDF / Documents

| Générateur | Zone | Helpers |
|------------|------|---------|
| Devis PDF | `be-work-devis-quote-pdf.ts`, `commercial/pdf-quote.ts` | brand PDF, guards |
| Facture PDF | `commercial/pdf-invoice.ts` | — |
| Avenant PDF | `commercial/pdf-amendment.ts` | — |
| Snapshot accepté | `commercial/accepted-snapshot.ts` | — |
| CR / Notice | `site-documents/pdf.ts` | SiteDocument |
| Visite survey export | `site-visits/survey-export.ts` | — |
| Preview chantier | `storage/chantier-pdf-preview.ts` | — |
| Extraction texte | `pdf/extract-pdf-text.ts` + pdf-parse | imports |

Mutualisation partielle via brand PDF ; plusieurs stacks PDF coexistent (jspdf + helpers).

---

## 14. Tests

### Volumes

- ~**50** fichiers `*.test.ts` sous `src/`
- ~**158** scripts `scripts/test-*.ts`
- Nombreux smokes URBAN / C-01 (lecture seule prod)

### Couverture métier notable

| Zone | Suites |
|------|--------|
| bework-patch (CTX-02A…E, CTX-09A, ui-messages, source-protection) | fort |
| bework-context / provenance | fort |
| planning sync / compute / leveling | moyen-fort |
| quote sync / revalidate | moyen |
| chantier workspace / preparation-state | moyen |
| GED / messagerie / attention | scripts dédiés |
| Auth / isolation plateforme | scripts |

### Zones importantes sans filet fort

- UX navigation scope/global end-to-end
- Cohérence multi-CURRENT planning en prod
- Pilotage travaux vs Prep
- Couverture commit TAKEOFF hors `update_parameter`
- Performance workspace (pas de budget test charge)

---

## 15. Dette technique (marqueurs)

Recherche case-insensitive `TODO|FIXME|HACK|deprecated|legacy|temporary|compat` dans `src/` :

- **~726** occurrences totales
- **~137** fichiers touchant `legacy|deprecated`
- **~19** fichiers avec `TODO|FIXME` explicites

Thèmes récurrents (sans exhaustivité) :

- gates legacy ChatGPT
- fallbacks workspace scope/global
- compat imports devis
- attention/escalation TODOs
- adapters « progressifs » bework-context

---

## 16. Matrice de maturité

| MODULE | DONNÉES | UX | VERSIONING | CHATGPT | TESTS | PERFORMANCE | RISQUE |
|--------|---------|----|------------|---------|-------|-------------|--------|
| Projet / workspace | SOLIDE | À CONSOLIDER | PARTIEL (refs) | PARTIEL | À CONSOLIDER | À CONSOLIDER | refs stale / scope-global |
| Visite | SOLIDE | SOLIDE | PARTIEL (empreinte) | PARTIEL | À CONSOLIDER | SOLIDE | couverture empreinte |
| Métré | SOLIDE | SOLIDE | SOLIDE | À CONSOLIDER (ops commit limitées) | SOLIDE | À CONSOLIDER | formules / volumes |
| Devis | SOLIDE | SOLIDE | SOLIDE | PARTIEL | À CONSOLIDER | À CONSOLIDER | lock + sync métré |
| Planning | SOLIDE | À CONSOLIDER | À CONSOLIDER | À CONSOLIDER | SOLIDE | À CONSOLIDER | multi-CURRENT / stale métré |
| Suivi | SOLIDE | SOLIDE | PARTIEL | PARTIEL | À CONSOLIDER | PARTIEL | lien plan archivé |
| Notice / CR | SOLIDE | PARTIEL | PARTIEL | PARTIEL | PARTIEL | PARTIEL | versionNumber trompeur |
| GED | SOLIDE | À CONSOLIDER | PARTIEL | LEGACY (imports) | À CONSOLIDER | À CONSOLIDER | storage/ACL |
| Facturation | SOLIDE | SOLIDE | À CONSOLIDER | — | PARTIEL | PARTIEL | — |
| Pilotage travaux | PARTIEL | PARTIEL | À AUDITER | — | PARTIEL | À AUDITER | double parcours |
| Bibliothèque / ressources | SOLIDE | PARTIEL | — | — | PARTIEL | PARTIEL | — |
| Auth / multi-tenant | SOLIDE | SOLIDE | — | — | À CONSOLIDER | SOLIDE | routes debug |

---

## 17. Problèmes transversaux

1. **Plusieurs définitions de « CURRENT »** (FK devis vs status planning vs empreinte).
2. **Références ProjectScope** pouvant diverger du CURRENT réel.
3. **Scope vs global** (fallback cartes lot → entités chantier).
4. **Provenance** : garde récente, mais historique et legacy patch coexistent.
5. **Propagation métré → devis/planning** manuelle (stale UX) — voulu, mais cognitivement lourd.
6. **Catalogue ChatGPT ≠ commit réel** (écart parser/preview/commit).
7. **Double stack chantier** Prep vs Pilotage.
8. **Performance workspace** sous charge org (N+1 / grosses pages).
9. **Atomicité** bien tenue sur commit universel ; moins claire sur flux legacy.
10. **Permissions** : filtres org partout, mais surface API large (288 routes).

---

## 18. Fichiers clés pour ChatGPT (≤ 40)

| # | Chemin | Rôle | Pourquoi |
|---|--------|------|----------|
| 1 | `prisma/schema.prisma` | Modèle données | Source structurelle |
| 2 | `package.json` | Stack / scripts | Versions & tests |
| 3 | `src/lib/chantier/project-workspace.ts` | Agrégateur dossier chantier | Cartes, liens, sync UI |
| 4 | `src/lib/chantier/resolve-workspace-entities.ts` | Résolution study/plan CURRENT | Navigation lot |
| 5 | `src/lib/chantier/project-preparation-state.ts` | Chaîne préparation | Statuts cockpit |
| 6 | `src/lib/chantier/core-preparation-state.ts` | Triple métré/devis/planning | Labels sync |
| 7 | `src/lib/bework-context/build-project-context.ts` | Snapshot canonique | Contexte ChatGPT |
| 8 | `src/lib/bework-context/adapters.ts` | Adapters section | TAKEOFF instructions |
| 9 | `src/lib/bework-context/provenance.ts` | Politique provenance | Protection sources |
| 10 | `src/lib/bework-patch/types.ts` | Contrat patch | Schéma ops |
| 11 | `src/lib/bework-patch/operations-catalog.ts` | Catalogue ops | Parser support |
| 12 | `src/lib/bework-patch/parse.ts` | Parser | Validation |
| 13 | `src/lib/bework-patch/analyze.ts` | Analyze | Preview entry |
| 14 | `src/lib/bework-patch/build-context.ts` | Context builders | Export ChatGPT |
| 15 | `src/lib/bework-patch/impact/analyze-impact.ts` | Impact Engine | Simulation |
| 16 | `src/lib/bework-patch/impact/source-protection.ts` | Garde provenance | Commit block |
| 17 | `src/lib/bework-patch/commit/eligibility.ts` | Éligibilité | Modes sync |
| 18 | `src/lib/bework-patch/commit/commit-universal.ts` | Commit TX | Atomicité |
| 19 | `src/lib/bework-patch/commit/planning-capability.ts` | Ops planning commitables | Contrat réel |
| 20 | `src/lib/bework-patch/commit/fingerprint.ts` | Fingerprint | Stale |
| 21 | `src/lib/bework-patch/legacy-chatgpt-patch-gate.ts` | Gate legacy | Sécurité écritures |
| 22 | `src/lib/preparation/schedule/transfer.ts` | Génération/remplacement planning | CURRENT/ARCHIVED |
| 23 | `src/lib/preparation/schedule/compute.ts` | Moteur planning | Dates/durées |
| 24 | `src/lib/preparation/schedule/planning-sync-state.ts` | Stale planning | CTX-04 |
| 25 | `src/lib/preparation/schedule/resolve-planning-source.ts` | Qty + provenance planning | Propagation |
| 26 | `src/lib/preparation/engine/compute.ts` | Moteur métré | Formules |
| 27 | `src/lib/preparation/quote-bridge/transfer.ts` | Pont métré→devis | Liens qty |
| 28 | `src/lib/preparation/quote-bridge/quote-sync-state.ts` | Stale devis | CTX-03 |
| 29 | `src/lib/commercial/pdf-quote.ts` | PDF devis | Sortie client |
| 30 | `src/lib/site-visits/` (service + media) | Visites | Relevés |
| 31 | `src/lib/site-documents/` | CR / notice | Docs chantier |
| 32 | `src/lib/ged/document-hub.ts` | GED | Documents |
| 33 | `src/lib/auth.ts` | Auth | Sessions |
| 34 | `src/lib/authz.ts` | Autorisations | Multi-tenant |
| 35 | `src/lib/prisma.ts` | Client DB | Pool / URL |
| 36 | `src/lib/storage/signed-url.ts` | Fichiers | Accès storage |
| 37 | `src/components/bework-patch/BeworkPatchModal.tsx` | UI patch | Preview/commit |
| 38 | `src/components/preparation/PrepStudyWorkspace.tsx` | UI métré | Édition terrain |
| 39 | `src/components/preparation/PrepSchedulePlanView.tsx` | UI planning | Gantt |
| 40 | `src/app/api/bework-patch/{context,analyze,commit}/route.ts` | API universelles | Entrées ChatGPT |

---

## 19. Métriques du code (factuel)

| Métrique | Valeur |
|----------|--------|
| Pages App Router (`page.tsx`) | **278** |
| API routes (`route.ts` sous `/api`) | **288** |
| Fichiers routes app (pages+api) | **570** |
| Composants `src/components` (ts/tsx) | **621** |
| Modèles Prisma | **169** |
| Entrées `prisma/migrations` | **117** |
| Fichiers liés planning (rg PrepSchedule/schedule/planning) | **~180** |
| Fichiers zone devis (`lib/commercial` + `components/commercial` + be-work-devis*) | **~168** |
| Fichiers préparation (métré+planning UI/lib/api) | **~97** |
| Fichiers ChatGPT patch universel (`bework-patch` + `bework-context` + UI + API) | **~66** |
| Fichiers touchés chatgpt (rg large) | **~87** |
| Modules sous `src/lib` | **~150** |
| Tests unitaires `src/**/*.test.ts` | **~50** |
| Scripts `scripts/test-*.ts` | **~158** |

---

## 20. Conclusion factuelle

### A. Ce qui est réellement central dans BeWork

Le **dossier chantier** (`Project` + `ProjectScope`) et la chaîne **Visite → Métré → Devis → Planning → Suivi/Documents**, pilotée par le workspace et le pipeline **ChatGPT universel** (`bework_patch_v1`), avec moteurs de calcul métré/planning et ponts de sync explicites (pas de propagation silencieuse généralisée).

### B. Ce qui semble stable

- Schéma Prisma riche et cohérent autour Prep*/Commercial*
- Pipeline ChatGPT universel (context/analyze/commit + fingerprint)
- Protections devis contractuels
- Garde provenance récente (MANUAL/MEASURE/PLAN/validated)
- Résolution planning CURRENT côté workspace (helper canonique)
- Auth multi-tenant par `organizationId`
- Surface tests smokes URBAN/C-01 sur les CTX patch

### C. Incohérences structurelles

- Plusieurs définitions de « version courante »
- Références scope vs CURRENT réel
- Catalogue ops ChatGPT ⊃ ops réellement commitables
- Coexistence legacy chatgpt-patch / bundle
- Double parcours Pilotage vs Prep
- `SiteDocument.versionNumber` non aligné sur l’empreinte contenu
- Risque historique multi-CURRENT planning

### D. Ce qui mérite un audit approfondi ChatGPT ensuite

1. Harmonisation CURRENT (planning + refs scope + subgraph patch)
2. Matrice ops ChatGPT : documenter / réduire l’écart commit
3. Stratégie legacy patch (sunset contrôlé)
4. Unification navigation devis (`/devis` vs `/devis-facturation`)
5. Périmètre Pilotage travaux vs dossier chantier
6. Budget perf page chantier / Gantt / PDF
7. Couverture empreintes Visit/FollowUp (champs hors version)
8. Gouvernance multi-documents (quelle notice/CR est « la » référence)

### E. Ne pas modifier sans analyse supplémentaire

- `CommercialQuote.currentVersionId` / lockState / snapshots acceptés
- Règles de sync métré↔devis↔planning (stale volontaire)
- Moteur `computeStudy` / `computeSchedule` (impacts quantités & délais)
- Journal `BeworkUniversalPatch` + fingerprint
- ACL `organizationId` / accès Storage service_role
- Données démo C-01 / URBAN (pas de regen/backfill opportuniste)
- Schema Prisma large (pas de migration « cosmétique »)

---

*Document généré par audit lecture seule. Aucune modification de code, base, ni déploiement n’a été effectuée pour le produire.*

CARTOGRAPHIE GLOBALE BEWORK — TERMINÉE
