# 10 — Tests et performances

## Exécutés

| Contrôle | Résultat |
| --- | --- |
| `npx tsx src/lib/vitrine/vitrine-public.test.ts` | Succès |
| `npm run test:seo-public` | Succès — 30 URL, 20 pages offre, IndexNow 13 |
| `npm run typecheck` | Succès, code 0 |
| ESLint ciblé vitrine, header, footer, pages légales, SEO | 0 erreur. 2 warnings d’imports formation inutilisés, ensuite retirés, puis ESLint du fichier relancé sans erreur |
| Pages publiques listées | 200 |
| Redirections contrôlées | 308 ou 301 selon la règle |
| Offres retirées contrôlées | 410 |
| `/dashboard` | 307 vers la connexion |
| Header desktop 1280 | hauteur 215,95 px, logo 74,40 px |
| Header mobile 390 | hauteur 83,59 px, logo 56,80 px, pas de débordement |
| Comparateur | `aria-valuenow` passé de 60 à 56 après flèche gauche |
| Zoom | capture CSS 200 % réalisée ; contrôle 640 px sans débordement |

## Non exécutés

- `npm run lint` complet : non relancé dans cette passe. Une exécution antérieure avait signalé des problèmes hors vitrine, dans des modules privés, scripts et `tmp`.
- Build de production : non lancé, machine 8 Go, consigne d’éviter les processus lourds.
- Lighthouse et Core Web Vitals : non mesurés. Aucune valeur n’est inventée.
- Safari iOS réel, Chrome Android réel, lecteur d’écran : non disponibles dans cette session.
- Soumission réelle du formulaire.

## Erreurs de développement observées

Le serveur local a déjà journalisé `Unexpected end of JSON input` et, plus tôt, `BTP_NAV_ITEMS is not defined`. Ce dernier a été corrigé. Les JSON parse sont apparus pendant des recompilations. Les requêtes de contrôle ultérieures ont répondu 200.

## Captures après

Voir `captures/apres/` : accueil 1280, 768, 390, 320, menu, missions, comparateur d’offres, avant/après, plateforme, carte, formulaire, page maîtrise d’œuvre, mentions, footer, zoom 200 %.
