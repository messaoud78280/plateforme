# Archivage du PDF original des factures

Préparation locale uniquement. La migration n’est pas appliquée en production.

## Objectif

Conserver le PDF émis, avec chemin de stockage, empreinte SHA-256 et date d’archivage. Une consultation ultérieure relit ce fichier. Elle ne régénère pas un autre PDF.

## Compatibilité

Les factures existantes n’ont pas encore d’archive. Après application de la migration, la première consultation d’une facture déjà émise crée l’archive à partir du PDF généré à ce moment. Ensuite, ce fichier reste la référence.

Les brouillons continuent d’afficher un aperçu régénérable.

## Protection

- dépôt Storage en `upsert: false`
- une seule ligne par facture (`invoiceId` unique)
- si le statut est `ARCHIVED`, le fichier n’est pas remplacé
- si l’empreinte du fichier téléchargé diverge, le PDF n’est pas servi

## Erreurs et tentatives

Chaque essai incrémente `attemptCount` et renseigne `lastAttemptAt`. En cas d’échec, le statut passe à `FAILED` et `lastError` est conservé. Une tentative suivante est possible. L’émission de la facture n’est pas annulée si l’archivage échoue après le passage à `ISSUED`.

## Fichiers

- `prisma/schema.prisma` — modèle `CommercialInvoiceArchive`
- `prisma/migrations/add-commercial-invoice-archive.sql`
- `prisma/migrations/rollback-commercial-invoice-archive.sql`
- `src/lib/commercial/invoice-archive.ts`
- `src/app/api/commercial/invoices/[id]/pdf/route.ts`

## Retour arrière

1. Ne plus servir le code d’archivage.
2. Exécuter `rollback-commercial-invoice-archive.sql` uniquement sur une base isolée, puis en production seulement après validation.
3. Les PDF déjà déposés dans le bucket `documents` ne sont pas supprimés par le rollback SQL.

## Interdit sans validation

- appliquer la migration en production
- déployer le code
- supprimer les PDF archivés
