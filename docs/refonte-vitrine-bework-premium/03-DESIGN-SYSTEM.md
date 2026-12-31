# 03 — Design system

Les tokens et composants publics sont isolés dans `src/components/vitrine/vitrine.css`, sous `.bw-vitrine`.

## Tokens

- Couleurs : `--vt-white`, `--vt-gray`, `--vt-alu`, `--vt-secondary`, `--vt-graphite`, `--vt-black`, `--vt-blue`, `--vt-blue-bright`.
- Largeurs : `--vt-max` 1120 px, `--vt-wide` 1280 px.
- Police : `--vt-font`.

## Composants

- Bouton principal `.vt-btn`
- Lien éditorial `.vt-link`
- Sections blanches, grises et noires
- Explorateur de missions
- Comparateur des trois accompagnements
- Comparateur avant/après SVG, souris, tactile et clavier
- Calculateur d’addition, sans estimation automatique
- Frise de méthode
- Démonstration fictive de plateforme
- Bibliothèque documentaire
- FAQ en accordéons
- Formulaire progressif
- États de focus visibles

## Responsive

Points de contrôle réalisés : 320, 390, 640, 768, 1024, 1280. Pas de débordement horizontal constaté sur ces largeurs. Le header mobile conserve le logo et le bouton menu. « Accès plateforme » reste disponible dans le menu mobile et le footer.

## Mouvement

Les animations restent discrètes. `prefers-reduced-motion` est prévu dans le CSS public. Le contenu essentiel reste visible sans animation.

## Accessibilité

Focus visible bleu. Boutons et onglets d’au moins 44 px lorsque le composant le permet. Le comparateur expose `role="slider"` et répond aux flèches gauche/droite. Un zoom CSS à 200 % a été capturé : à cette échelle simulée, le header desktop se chevauche. Le contrôle équivalent à 640 px, largeur CSS d’un 1280 px zoomé réellement, n’a pas montré de débordement et a basculé vers le header compact.
