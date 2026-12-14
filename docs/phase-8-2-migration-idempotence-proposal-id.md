# Phase 8.2 — Migration préparée (NON APPLIQUÉE)

## Objectif

Persister les empreintes / `proposal_id` d’imports ChatGPT pour une idempotence durable multi-sessions (au-delà du hint runtime `appliedContentFingerprints`).

## Proposition (à valider avant application)

Table éventuelle `BeworkImportReceipt` (nom indicatif) :

| Colonne | Type | Rôle |
|---|---|---|
| id | cuid | PK |
| organizationId | string | Isolation tenant |
| projectId | string? | Chantier si connu |
| contentFingerprint | string | SHA-256 canonique |
| proposalId | string? | Si fourni par enveloppe |
| patchId | string? | Si patch |
| format | string | Format détecté |
| appliedAt | datetime | Horodatage |
| appliedByUserId | string? | Traçabilité |

Index unique suggéré : `(organizationId, contentFingerprint)`  
Index : `(organizationId, proposalId)` où non null.

## État actuel Phase 8.2

- Idempotence **runtime** via hints (`appliedContentFingerprints`, `appliedPatchIds`, `appliedProposalIds`).
- Aucune migration appliquée.
- Aucune écriture production.

## Prochaine étape

Après validation métier : rédiger le SQL Prisma / Supabase, tester sur environnement isolé, puis appliquer.
