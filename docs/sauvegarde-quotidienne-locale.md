# Sauvegarde quotidienne locale — BeWork et TRV IMMO

Document de préparation. Aucun transfert hors machine n’est autorisé sans validation.

## Emplacement

`~/Documents/SAUVEGARDES-PROJETS/`

- `bework/AAAA-MM-JJ_HHMMSS/`
- `trv-immo/AAAA-MM-JJ_HHMMSS/`
- `CLES-DECHIFFREMENT/` — clés locales, droits 600
- `journaux/`

Les secrets sont chiffrés à part (`secrets-*.tar.gz.enc`). Les clés ne doivent pas être copiées dans un dépôt Git.

## Exécution manuelle

```bash
bash scripts/backup-quotidien.sh
```

Le script :

1. refuse de démarrer s’il reste moins de 5 Go ;
2. relance la sauvegarde complète ;
3. contrôle les manifestes SHA-256 ;
4. écrit un journal ;
5. ne supprime aucune ancienne sauvegarde ;
6. ne copie rien vers iCloud, Google Drive, OneDrive ou Dropbox.

## Planification proposée, non activée

Le fichier `scripts/com.bework.backup-quotidien.plist` prévoit une exécution à 02:15.

Ne pas charger ce service tant que la copie hors machine n’est pas validée. Une sauvegarde uniquement sur ce Mac ne protège pas contre une panne disque.

## Rotation proposée, non appliquée

Conserver toutes les sauvegardes actuelles. Plus tard, après validation :

- 7 quotidiennes
- 4 hebdomadaires
- 6 mensuelles

Aucune suppression n’est faite dans cette phase.

## Stockage distant constaté le 29 décembre 2026

Aucun dossier iCloud Drive, Google Drive, OneDrive ou Dropbox n’est présent sur ce Mac. Aucune application correspondante n’est installée. Aucune capacité distante n’est donc disponible ici, et aucun coût n’a été engagé.

## Restauration

Ne jamais restaurer sur la production. Utiliser un PostgreSQL isolé, par exemple le port local 55432.
