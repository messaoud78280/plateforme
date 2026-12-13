# BeWork | Inventaire données chantier (anonymisé)

Phase 3 — 13 décembre 2026.  
**Aucune donnée personnelle nominative** (noms, emails, adresses complètes, téléphones) n’est reproduite ici.

---

## 1. Accès base — session Phase 3

| Tentative | Résultat observable |
|---|---|
| Prisma `$queryRaw` via pooler | **Échec** : authentification invalide (`Authentication failed` / credentials postgres non valides sur `*.pooler.supabase.com`) |
| Contournement sécurité | **Non effectué** (consigne) |

Conséquence : **pas d’inventaire SQL live** du dossier de démonstration dans cette session.  
Les éléments ci-dessous combinent : schéma code, audits UI antérieurs, snapshot local de cohérence 32 postes, et constats Phase 2.

---

## 2. Objet de référence (démo — anonymisé)

| Élément | Statut inventaire |
|---|---|
| Project de référence | Identifié en revue UI comme dossier rénovation électrique T3 (démo) — **ID NON VÉRIFIÉ live** |
| Organisation | Multi-tenant `organizationId` — NON VÉRIFIÉ live |
| Scopes / lots | Présents dans architecture ; counts NON VÉRIFIÉ live |
| Visites liées | Revue UI : visite contenu terrassement rattachée au dossier électrique — **anomalie de contenu / rattachement** (A/E) |
| Études métré | Au moins une étude V5 signalée UI ; versions exactes NON VÉRIFIÉ live |
| Devis | Au moins un devis de référence + signalement « deux devis » UI ; montants vente 9 728 € HT (revue) — **pas un coût de revient** |
| Planning | Révision type R8 signalée ; 32 tâches ; readiness mixte |
| Besoins supply | 13 besoins (constat UI + sessions antérieures) ; dates souvent absentes |
| Commandes | Zéro couverture BC signalée UI |
| Follow-up | Fiche(s) avec libellés potentiellement hors périmètre actif — à vérifier en SQL |
| Budget | Absent si devis non accepté (UI) |
| Factures | NON VÉRIFIÉ post-acceptation |

---

## 3. Cohérence structurelle déjà prouvée hors SQL live

Source : `tmp/audit-morel-exhaustive-32.summary.json` (audit local antérieur, non nominatif) :

- 32 tâches planning  
- 32 liens attendus **complets**  
- 0 lien cross-project  
- 0 quantité dry-run nulle  
- PrepQuoteLink : 32/32 sections résolues  

Source kit CSV : 32 postes Q01–Q08 alignés quantités/unités/montants vente.

→ Ces preuves portent sur **la chaîne métré↔devis↔planning**, pas sur l’identité client/visite.

---

## 4. Anomalies

### Confirmées (code + revue UI, sans SQL live)

| Anomalie | Nature |
|---|---|
| Triple représentation client | Conception (User / ExternalOrganization / texte visite) |
| Résolution visite par heuristique adresse/titre | Conception (`resolveProjectVisit`) |
| Alertes supply insuffisantes sur dates/prix manquants | Fonctionnel incomplet (`summary.ts`) |
| Readiness tâche ≠ badge plan agrégé possible | Affichage / sémantique |
| Prix vente ≠ coût | Champ distincts — à préserver dans UX |

### Probables (démo recyclée — SQL requis pour confirmer)

| Anomalie | Nature pressentie |
|---|---|
| Visite terrassement sur projet électrique | Données A + absence garde E |
| Follow-up / notes renvoyant ancien planning | A/B |
| Client/responsable « à définir » vs textes visite | A + E |
| Échéancier vide | F |

### Restant à vérifier (bloqué par DB)

- FK exactes visite→project, quote→project, followUp→plan  
- Liste complète versions métré / devis / plans  
- Orphelins (projectId null, planId obsolète)  
- Doublons devis sur même scope  
- Budgets / factures / PO réels

---

## 5. Méthode dès réouverture DB (readonly)

1. Sélectionner `Project` par titre métier anonymisé (filtre org).  
2. Compter et lister IDs seulement : visits, studies, quotes, plans, needs, followups, scopes.  
3. Vérifier `SiteVisit.projectId` vs sujet/lotsJson (hash sujets, pas texte client).  
4. Vérifier `FollowUpSheet.prepSchedulePlanId` ∈ plans du projet.  
5. Vérifier `CommercialQuote.projectId` + `scopeId` + status.  
6. Fingerprint offres/besoins (déjà utilisé antérieurement) sans libellés nominatifs.  
7. Produire un addendum à ce fichier **toujours anonymisé**.

---

## 6. Conclusion inventaire

L’inventaire **live** est **incomplet** volontairement faute d’auth DB.  
L’inventaire **structurel** (liens 32 postes) reste le signal positif le plus solide à préserver.
