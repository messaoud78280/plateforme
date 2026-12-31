# 06 — Redirections

Tests réalisés le 31 décembre 2026 sur `http://127.0.0.1:3000`, sans suivre les redirections.

Les fichiers des anciennes pages peuvent rester sur disque. Le proxy et `next.config.ts` empêchent leur commercialisation publique.

## Redirections permanentes

| Ancienne URL | Nouvelle URL | Action | Justification | Résultat |
| --- | --- | --- | --- | --- |
| `/conduite-de-travaux` | `/maitrise-oeuvre` | 308 | Mission de pilotage la plus proche | OK |
| `/equipes-tp-vrd` | `/terrassement-vrd` | 308 | Expertise VRD d’étude et de suivi, plus de vente d’équipes | OK |
| `/ingenierie-et-marches-btp` | `/bureau-etudes-batiment` | 308 | Bureau d’études | OK |
| `/expertises-tce` | `/maitrise-oeuvre` | 308 | Expertise regroupée | OK |
| `/accompagnement-technique-chantier` | `/suivi-chantier` | 308 | Suivi | OK |
| `/tarifs` | `/demande-de-devis` | 308 | Plus de grille publique | OK |
| `/faq` | `/contact` | 308 | FAQ désormais sur l’accueil et les pages offre | OK |
| `/pour-qui` | `/a-propos` | 308 | Positionnement | OK |
| `/plateforme-ia` | `/notre-methode` | 308 | La plateforme sert la méthode | OK |
| `/assistant-travaux-paris` | `/maitre-oeuvre-yvelines` | 308 | Intention locale | OK |
| `/communication-digitale` | `/` | 308 | Plus d’offre | OK |
| `/blog` | `/maitrise-oeuvre` | 301 | Ancien silo | OK |

Autres redirections déclarées : `/pilotage-travaux`, `/services`, `/cas-clients`, `/chantier-mal-suivi`, `/situation-travaux-btp`, `/notre-facon-de-travailler`, `/assistant-travaux`, `/assistant-travaux-ia`, `/assistant-travaux-france`.

## 410 — offre retirée sans équivalent

| URL | Résultat |
| --- | --- |
| `/formation-professionnelle-btp` | 410 |
| `/formation-conducteur-de-travaux` | 410 |
| `/organisme-formation` | 410 |
| `/marches-publics-prives` | 410 |
| `/essayer` | 410 |
| `/demonstrations` | 410 |

Les autres URL de formation, de démonstration et d’assistance administrative locale sont traitées par le même mécanisme.

## Contrôles associés

- `/dashboard` : 307 vers `/connexion?callbackUrl=%2Fdashboard`
- URL inconnue : 404
- Sitemap : aucune ancienne offre
