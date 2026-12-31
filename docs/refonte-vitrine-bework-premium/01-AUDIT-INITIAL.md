# 01 — Audit initial

Date : 31 décembre 2026  
Branche : `refonte-vitrine-bework-maitrise-oeuvre-premium`  
Périmètre : vitrine publique et traitements strictement nécessaires aux formulaires commerciaux.

## Constats de départ

Aucun fichier `AGENTS.md` n’était présent à la racine. L’application est un projet Next.js 16 App Router, React, TypeScript et Prisma.

La vitrine commercialisait encore :

- la conduite de travaux externalisée ;
- les équipes opérationnelles TP/VRD ;
- la formation professionnelle ;
- l’assistance aux marchés et appels d’offres.

Ces propositions étaient visibles dans le hero, le header, le footer, les métadonnées, le sitemap, `llms.txt` et plusieurs pages publiques.

## Architecture observée

- Routes publiques historiques : `/conduite-de-travaux`, `/equipes-tp-vrd`, `/formation-*`, `/tarifs`, `/faq`, `/plateforme-ia`, pages locales `assistant-travaux-*`.
- Routes privées : `/dashboard`, `/admin`, `/connexion`, `/api/`.
- Header : `src/components/layout/MarketingSiteHeader.tsx` et son CSS module, panneau flottant à deux étages.
- Footer : `src/components/layout/MarketingSiteFooter.tsx`.
- Formulaire : `/demande-de-devis` et `POST /api/contact`, table `ContactRequest`.
- SEO : `layout.tsx`, `sitemap.ts`, `robots.ts`, `seo-keywords.ts`, JSON-LD, `llms.txt`, `feed.xml`.
- Proxy Next 16 : `src/proxy.ts`.
- Styles globaux : `src/app/globals.css`. La vitrine privée n’a pas été restylée.

## Mesures du header avant intervention

Le header existant a été conservé comme base. Mesures de référence relevées ensuite sur la vitrine locale :

| Largeur | Hauteur header | Hauteur logo |
| --- | --- | --- |
| 1280 px | 215,95 px | 74,40 px (4,65 rem) |
| 1024 px | 108,38 px | 74,40 px |
| 768 px | 106,78 px | 68 px (4,25 rem) |
| 390 px | 83,59 px | 56,80 px (3,55 rem) |
| 320 px | 80,38 px | 53,59 px (3,35 rem) |

## Risques de régression identifiés

- Composants partagés header / footer / logo.
- Formulaire contact encore capable de recevoir d’anciens besoins.
- Pages historiques encore présentes sur disque.
- Données clients et modules métier hors périmètre.

## Captures avant

- `captures/avant/accueil-viewport.png`
- `captures/avant/accueil-full.png`

La capture avant montre le positionnement « Conduite de travaux externalisée et équipes opérationnelles BTP en régie ».

## Hors périmètre respecté

Aucune migration, aucun reset Prisma, aucune écriture de données clients, aucun déploiement, aucun envoi réel d’e-mail pendant les tests.
