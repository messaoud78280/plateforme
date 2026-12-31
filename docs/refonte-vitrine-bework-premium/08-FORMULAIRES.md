# 08 — Formulaires

## Parcours

`/demande-de-devis` utilise `QualificationForm`. Six étapes :

1. Profil
2. Projet
3. Accompagnement
4. Présentation du bien
5. Budget et calendrier
6. Coordonnées et consentement

Les boutons peuvent présélectionner le besoin via `?besoin=`. Le brouillon est conservé dans `sessionStorage`. Un honeypot `vt-hp` est présent.

## Besoins acceptés

- `estimation_travaux`
- `etude_faisabilite`
- `consultation_entreprises`
- `analyse_devis`
- `suivi_chantier`
- `maitrise_oeuvre`
- `conseil`
- `etude_avant_achat`

Les anciens identifiants (`conducteur_travaux`, `equipe_tp_vrd`, etc.) sont refusés sur ce formulaire. Les anciennes lignes `ContactRequest` ne sont pas réécrites.

## Serveur

`POST /api/contact` conserve le limiteur, le honeypot et l’écriture `ContactRequest`. Aucune migration de schéma. Le `formKind` / `source` de la nouvelle vitrine est `vitrine_qualification`.

## Tests réalisés

- Validation unitaire de deux demandes fictives distinctes.
- Rejet d’un ancien besoin `conducteur_travaux`.
- Affichage du formulaire et présélection visuelle déjà contrôlés plus tôt.

## Tests non réalisés

Le formulaire n’a pas été soumis jusqu’à l’enregistrement, afin de ne pas écrire de donnée et de ne pas envoyer d’e-mail réel.

## Pièces jointes

Aucune nouvelle infrastructure d’upload n’a été ajoutée. Les pièces ne sont pas proposées tant qu’un dépôt sécurisé dédié n’est pas validé.
