#!/usr/bin/env bash
# Sauvegarde quotidienne locale chiffrée.
# Ne supprime aucune ancienne sauvegarde. Ne transfère rien hors machine.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_ROOT="${BACKUP_ROOT:-$HOME/Documents/SAUVEGARDES-PROJETS}"
LOG_DIR="$BACKUP_ROOT/journaux"
STAMP="$(date +%Y-%m-%d_%H%M%S)"
LOG_FILE="$LOG_DIR/quotidien-$STAMP.log"

mkdir -p "$LOG_DIR"
chmod 700 "$BACKUP_ROOT" "$LOG_DIR"

exec > >(tee -a "$LOG_FILE") 2>&1

echo "=== Sauvegarde quotidienne $STAMP ==="

AVAIL_KB="$(df -k "$HOME" | awk 'NR==2 {print $4}')"
if [[ "${AVAIL_KB:-0}" -lt 5242880 ]]; then
  echo "Espace disque insuffisant (< 5 Go). Sauvegarde annulée."
  exit 1
fi

"$ROOT/scripts/backup-projets-securite.sh"

LATEST_BEWORK="$(ls -1d "$BACKUP_ROOT"/bework/20* 2>/dev/null | sort | tail -n 1 || true)"
LATEST_TRV="$(ls -1d "$BACKUP_ROOT"/trv-immo/20* 2>/dev/null | sort | tail -n 1 || true)"

if [[ -n "$LATEST_BEWORK" && -f "$LATEST_BEWORK/MANIFEST.sha256" ]]; then
  ( cd "$LATEST_BEWORK" && shasum -a 256 -c MANIFEST.sha256 >/dev/null )
  echo "Contrôle BeWork OK : $LATEST_BEWORK"
fi
if [[ -n "$LATEST_TRV" && -f "$LATEST_TRV/MANIFEST.sha256" ]]; then
  ( cd "$LATEST_TRV" && shasum -a 256 -c MANIFEST.sha256 >/dev/null )
  echo "Contrôle TRV IMMO OK : $LATEST_TRV"
fi

echo "Rotation : aucune suppression pendant cette phase."
echo "Copie hors machine : non effectuée, validation requise."
echo "Journal : $LOG_FILE"
