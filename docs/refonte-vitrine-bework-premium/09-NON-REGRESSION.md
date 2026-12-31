# 09 — Non-régression

## Préservé

- `/dashboard` répond 307 vers `/connexion?callbackUrl=%2Fdashboard`.
- `/connexion` répond 200.
- Aucune modification de Prisma, des buckets, des secrets ou des variables d’environnement.
- Aucune suppression de données.
- Les modules métier privés n’ont pas été réécrits.
- Le header conserve sa structure, sa hauteur desktop et la taille du logo.

## Points de vigilance

- Le header et le footer marketing sont partagés par la vitrine. Leurs intitulés publics ont changé.
- `src/lib/bework-btp-services.ts` contient encore d’anciens textes. Les pages qui les affichaient sont redirigées ou en 410. Ces fichiers n’ont pas été purgés, pour ne pas élargir le périmètre au-delà du nécessaire.
- Les mentions légales conservent la mention Qualiopi déjà présente. Ce n’est pas une offre commerciale de formation.
- Un overlay Next.js de développement a affiché une erreur d’hydratation pendant le contrôle local. Les pages répondaient 200. La cause exacte n’a pas été isolée. Cela n’apparaît pas comme un défaut de production mesuré.

## Second chantier fictif

Le test `vitrine-public.test.ts` valide deux demandes distinctes : une estimation à Guyancourt et une maîtrise d’œuvre à Versailles.
