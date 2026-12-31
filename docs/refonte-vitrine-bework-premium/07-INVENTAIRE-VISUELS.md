# 07 — Inventaire visuels

## Génération

Le générateur d’images Cursor a été appelé, y compris pendant la finition. Chaque appel a échoué avec une erreur générique. Aucune image de cette mission n’a été générée. Il ne faut pas présenter les visuels publiés comme une campagne photographique originale BeWork.

## Fichiers présents dans `public/vitrine`

23 fichiers JPEG, environ 8,7 Mo au total selon `ls -lh`. Ce sont des photographies d’illustration issues de ressources existantes ou de banques, pas des chantiers BeWork.

| Fichier | Usage public actuel |
| --- | --- |
| `01-hero.jpg` | Hero d’accueil |
| `01b-architecture.jpg` | Réception / intérieur |
| `02-bureau.jpg` | Bureau d’études, consultation, technologie |
| `03-visite.jpg` | Visite / relevés |
| `04-estimation.jpg` | Estimation |
| `05-consultation.jpg` | Doublon disque de `04`, non mappé |
| `06-reunion.jpg` | Réunion |
| `07-suivi.jpg` | Suivi |
| `08-finitions.jpg` | Finitions / détail |
| `09-renovation.jpg` | Architecture, surélévation, énergie |
| `10-appartement.jpg` | Appartement |
| `11-extension.jpg` | Fichier présent, mapping public actuel vers `14-exterieur.jpg` |
| `12-surelevation.jpg` | Maison, avant achat |
| `13-energie.jpg` | Fichier présent, mapping public actuel vers `09-renovation.jpg` |
| `14-exterieur.jpg` | Extérieur / extension |
| `15-vrd.jpg` | VRD |
| `16-copro.jpg` | Copropriété |
| `17-avant-achat.jpg` | Écarté du mapping public |
| `18-reception.jpg` | Doublon disque du hero |
| `19-avant.jpg` | Doublon disque de `12` |
| `20-apres.jpg` | Doublon disque du hero |
| `21-detail.jpg` | Doublon disque de `08` |
| `22-tech.jpg` | Écarté : ancien visuel hors brief |

Les `alt` indiquent qu’il s’agit d’illustrations.

## Illustrations réalisées

- Dessins de missions dans `VitrineIllustrations.tsx`
- Comparateur avant/après SVG, même géométrie de maison
- Carte d’orientation Yvelines, schéma non cadastral
- Planning, estimation et dossier fictifs dans la démonstration

## Limites

- Pas de paire photographique avant/après du même bâtiment.
- Plusieurs images ne montrent pas clairement une maison française en travaux.
- Une campagne originale reste à produire si un générateur ou un photographe est disponible.

## Licences

Les fichiers ont été intégrés localement, sans hotlinking. La provenance exacte de chaque banque n’a pas été reconstituée image par image dans cette passe. Avant publication, le dirigeant doit confirmer les droits d’usage commercial de chaque photographie.
