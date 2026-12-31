#!/usr/bin/env bash
# Teste la migration d’archivage PDF sur le PostgreSQL isolé local.
# N’utilise aucune URL de production.
set -euo pipefail

export PATH="/opt/homebrew/opt/postgresql@17/bin:$PATH"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DATA_DIR="${DATA_DIR:-$HOME/Documents/SAUVEGARDES-PROJETS/restauration-isolee/2026-12-29_120140/pgdata}"
HOST=127.0.0.1
PORT=55432
DB=bework_restore

if [[ ! -d "$DATA_DIR" ]]; then
  echo "Cluster isolé absent." >&2
  exit 1
fi

pg_ctl -D "$DATA_DIR" -l /tmp/bework-restore-pg.log -o "-p $PORT -c listen_addresses=127.0.0.1 -c shared_buffers=64MB" start
cleanup() {
  pg_ctl -D "$DATA_DIR" stop -m fast >/dev/null 2>&1 || true
}
trap cleanup EXIT
sleep 1

psql -h "$HOST" -p "$PORT" -d "$DB" -v ON_ERROR_STOP=1 -f "$ROOT/prisma/migrations/add-commercial-invoice-archive.sql"
psql -h "$HOST" -p "$PORT" -d "$DB" -v ON_ERROR_STOP=1 -Atc \
  "SELECT count(*) FROM information_schema.tables WHERE table_name = 'CommercialInvoiceArchive';"
# Compatibilité : les factures existantes restent lisibles, sans archive obligatoire.
psql -h "$HOST" -p "$PORT" -d "$DB" -v ON_ERROR_STOP=1 -Atc \
  "SELECT count(*) FROM \"CommercialInvoice\";"
psql -h "$HOST" -p "$PORT" -d "$DB" -v ON_ERROR_STOP=1 -Atc \
  "SELECT count(*) FROM \"CommercialInvoiceArchive\";"

# Deuxième application : idempotente
psql -h "$HOST" -p "$PORT" -d "$DB" -v ON_ERROR_STOP=1 -f "$ROOT/prisma/migrations/add-commercial-invoice-archive.sql"

psql -h "$HOST" -p "$PORT" -d "$DB" -v ON_ERROR_STOP=1 -f "$ROOT/prisma/migrations/rollback-commercial-invoice-archive.sql"
LEFT="$(psql -h "$HOST" -p "$PORT" -d "$DB" -Atc "SELECT count(*) FROM information_schema.tables WHERE table_name = 'CommercialInvoiceArchive';")"
INVOICES="$(psql -h "$HOST" -p "$PORT" -d "$DB" -Atc "SELECT count(*) FROM \"CommercialInvoice\";")"
echo "table_after_rollback=$LEFT"
echo "invoices_after_rollback=$INVOICES"
if [[ "$LEFT" != "0" ]]; then
  echo "Rollback incomplet" >&2
  exit 1
fi
if [[ "$INVOICES" != "5" ]]; then
  echo "Les factures isolées ont changé" >&2
  exit 1
fi

# Remettre la table pour d’éventuels contrôles suivants, toujours en local.
psql -h "$HOST" -p "$PORT" -d "$DB" -v ON_ERROR_STOP=1 -f "$ROOT/prisma/migrations/add-commercial-invoice-archive.sql"
echo "migration isolée ok"
