#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -f .env.railway ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env.railway
  set +a
fi
BIN=".tmp/railway-cli/railway"
if [[ ! -x "$BIN" ]]; then
  echo "Railway binary missing at $BIN" >&2
  exit 1
fi
"$BIN" deployment list --service plateforme --environment production --limit 5 --json
