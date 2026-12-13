# BeWork | Parcours commun proposé

> Référentiel métier durable. Complété par `.cursor/rules/bework-chantier.mdc` (application permanente) et `docs/suivi-evolutions-chantier.md` (journal des phases de correction).

## Ce que le conducteur doit voir en ouvrant le dossier

Afficher le client, le site, le responsable, le périmètre actif, la phase, l’état commercial, les dates prévues et réelles, puis une action prioritaire. Priorité aux conflits de rattachement, puis aux blocages de la phase, aux retards réels et aux pièces manquantes applicables. Expliquer chaque alerte et ouvrir sa source. Un dossier incomplet reste consultable et modifiable. Bloquer uniquement l’action qui dépend de la donnée manquante.

## Déroulement

| Étape | Données réutilisées et décision | Résultat attendu |
|---|---|---|
| Visite | Client, site, accès, contraintes, zones, photos et relevés. Distinguer contact sur place et donneur d’ordre. | Signaler les données à confirmer. Passer au métré sans ressaisie. |
| Métré | Pour chaque poste, conserver zone, lot, dimensions, formule, unité, quantité et origine. | Valider une version. Comparer les ajouts, suppressions et écarts avant un nouveau chiffrage. |
| Devis | Relier chaque ligne aux postes sources. Autoriser regroupements, forfaits, options et exclusions justifiés. | Distinguer brouillon, prêt à envoyer, envoyé, accepté, refusé et expiré. Présenter HT, taxes et TTC séparément. |
| Préparation | Préparer le planning et les besoins en parallèle, même avant accord. Identifier la base retenue et le responsable. | Distinguer simulation et planning confirmé. Vérifier l’accord ou l’autorisation documentée avant engagement. |
| Approvisionnement | Déduire les fournitures des postes concernés, avec coefficients, pertes, conditionnement, stock affecté et commandes en cours. | Afficher quantité nette, fournisseur, date de besoin, délai, date limite de commande et réception partielle. Recalculer les alertes si la tâche bouge. |
| Exécution | Relier tâches, équipe et suivi au planning retenu. Relever dates, quantités, heures, photos, incidents et écarts réels. | Avancement par poste avec pondération explicite. Un retard prévisionnel ne prouve aucun démarrage. |
| Documents | Produire la notice à la phase pertinente. Distinguer compte rendu de visite, réunion et suivi d’exécution. | Préremplir à partir des faits datés. Indiquer brouillon, validé, diffusé ou non applicable. Plusieurs comptes rendus possibles. |
| Réception | Réception par lot ou globale, procès-verbal, réserves, responsable, échéance et preuve de levée. | Distinguer réception avec réserves, levée et clôture technique. Une réception partielle laisse les autres lots ouverts. |
| Gestion financière | Suivre en parallèle marché accepté et avenants, acomptes, situations, avoirs, solde et règlements affectés. | Séparer reste à facturer et reste à encaisser sur une même base. Éviter la double déduction des acomptes. |
| Clôture | Vérifier les pièces applicables, réserves et écarts financiers. | Séparer fin technique, clôture financière et archivage explicite avec historique. Prévoir annulation, suspension et reprise. |

## Tests à automatiser sur une base isolée

1. Créer deux dossiers de même client, sites et métiers différents. Modifier le titre du premier. Le second reste vierge. Vérifier liste, recherche, alertes, liens directs, documents et exports.
2. Transformer deux fois la même visite, puis simuler deux requêtes simultanées. Vérifier l’absence de doublons et la possibilité d’une nouvelle version volontaire.
3. Passer un poste de 10 à 12 m². Le devis accepté reste à 10. Les dépendances signalent l’écart de 2 m². Seule une révision autorisée propage la différence.
4. Filtrer un lot parmi trois. Le sous-total et les quantités du lot changent, le total global reste identifié. Aucun mélange de devis ou de versions.
5. Avec un planning prévisionnel passé et aucun début réel, proposer de replanifier ou renseigner le réalisé. Avec une livraison partielle, afficher le reliquat. Vérifier que le décalage d’une tâche ne réémet aucune commande.
6. Sur un besoin de 20 unités, 3 en stock affecté et 5 commandées non reçues, proposer 12 unités avant arrondi. Réceptionner 2 des 5, vérifier que le besoin net reste 12.
7. Réceptionner avec une réserve, la lever puis solder. Pour un marché de 10 000 € TTC, 6 000 € facturés nets et 4 000 € encaissés, vérifier 4 000 € à facturer et 2 000 € à encaisser sur factures émises.
8. Tester le refus du devis et une notice non applicable. Aucun suivi fictif, aucune commande, aucun blocage artificiel de la préparation.

## Cas supplémentaires tirés de la revue de démonstration

9. Simuler une visite de terrassement et un devis électrique pour un autre site. Conserver le brouillon, afficher les divergences et empêcher un envoi non résolu. Vérifier aussi un payeur tiers justifié.
10. Créer deux révisions avec le même nombre de tâches et une ancienne relance. Renommer le chantier. Les accès depuis le lot, la fiche et le dossier distinguent historique et actif sans perdre les rappels pertinents.
11. Faire expirer un devis validé techniquement mais non accepté avec un échéancier vide et des conditions 30/70. Attendre une validité commerciale échue, aucun budget engagé et une suggestion de rapprochement.
12. Avec 8 tâches prêtes sur 32, 13 besoins sans date et zéro réalisation, vérifier après rechargement les mêmes compteurs sur toutes les vues et la distinction entre simulation et commande possible.
13. Créer une opération vierge dans un autre métier sans Cursor ni IA. Vérifier le déroulement depuis l’interface, la reprise après interruption, les contrôles côté serveur et l’absence de valeurs de démonstration.
