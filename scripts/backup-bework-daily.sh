#!/usr/bin/env bash
# Sauvegarde locale BeWork : dump PostgreSQL + liste des objets Storage.
# N’affiche jamais les URL ni les clés. Ne restaure rien. Ne supprime rien.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DEST="${1:-$HOME/Backups/bework/$STAMP}"

if [[ -f "$ROOT/.env.local" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env.local"
  set +a
elif [[ -f "$ROOT/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +a
fi

if [[ -z "${DIRECT_URL:-}" ]]; then
  echo "DIRECT_URL absent — sauvegarde base impossible." >&2
  exit 1
fi

if ! command -v pg_dump >/dev/null 2>&1; then
  echo "pg_dump introuvable — installer le client PostgreSQL avant la sauvegarde." >&2
  exit 1
fi

mkdir -p "$DEST/storage"
chmod 700 "$DEST"

echo "→ dump PostgreSQL"
pg_dump --format=custom --no-owner --no-acl --file="$DEST/postgres.dump" "$DIRECT_URL"

echo "→ inventaire Storage"
node --import tsx "$ROOT/scripts/backup-bework-storage.ts" "$DEST/storage"

(
  cd "$DEST"
  shasum -a 256 postgres.dump > SHA256SUMS
  if [[ -f storage/manifest.json ]]; then
    shasum -a 256 storage/manifest.json >> SHA256SUMS
  fi
)

echo "Sauvegarde écrite dans $DEST"
echo "Cette copie est encore sur cet ordinateur tant qu’elle n’est pas recopiée ailleurs."
