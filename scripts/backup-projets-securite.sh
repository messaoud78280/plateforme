#!/usr/bin/env bash
# Sauvegarde locale BeWork + TRV IMMO.
# N’affiche jamais les secrets. Ne restaure rien. Ne supprime aucune donnée source.
set -euo pipefail

PG_BIN="${PG_BIN:-/opt/homebrew/opt/postgresql@17/bin}"
export PATH="$PG_BIN:$PATH"

BEWORK_ROOT="/Users/djebailialiabtp/Desktop/plateforme"
TRV_ROOT="/Users/djebailialiabtp/Desktop/trvimmo"
BACKUP_ROOT="${BACKUP_ROOT:-$HOME/Documents/SAUVEGARDES-PROJETS}"
STAMP="$(date +%Y-%m-%d_%H%M%S)"
BEWORK_DEST="$BACKUP_ROOT/bework/$STAMP"
TRV_DEST="$BACKUP_ROOT/trv-immo/$STAMP"
KEYS_DIR="$BACKUP_ROOT/CLES-DECHIFFREMENT"
LOG_DIR="$BACKUP_ROOT/journaux"
LOG_FILE="$LOG_DIR/backup-$STAMP.log"

mkdir -p "$BEWORK_DEST" "$TRV_DEST" "$KEYS_DIR" "$LOG_DIR"
chmod 700 "$BACKUP_ROOT" "$BEWORK_DEST" "$TRV_DEST" "$KEYS_DIR" "$LOG_DIR"

exec > >(tee -a "$LOG_FILE") 2>&1

echo "=== Sauvegarde locale $STAMP ==="
echo "Destination BeWork : $BEWORK_DEST"
echo "Destination TRV IMMO : $TRV_DEST"

need_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Commande absente : $1" >&2
    exit 1
  fi
}

need_cmd pg_dump
need_cmd pg_restore
need_cmd psql
need_cmd openssl
need_cmd git
need_cmd rsync
need_cmd shasum
need_cmd python3

echo "pg_dump : $(pg_dump --version)"

# Charge les variables sans les afficher.
load_env_file() {
  local file="$1"
  if [[ -f "$file" ]]; then
    set -a
    # shellcheck disable=SC1090
    source "$file"
    set +a
  fi
}

load_env_file "$BEWORK_ROOT/.env"
load_env_file "$BEWORK_ROOT/.env.local"

# Construit une URL acceptée par libpq, sans l’afficher.
# DIRECT_URL local peut être périmé : on teste, puis on retombe sur l’hôte direct
# avec le mot de passe encore valide, puis sur le pooler session 5432.
DUMP_URL="$(
  python3 - <<'PY'
import os, subprocess
from urllib.parse import urlparse, urlunparse, parse_qsl, urlencode

def strip_pgbouncer(raw: str) -> str:
    u = urlparse(raw)
    q = [(k, v) for k, v in parse_qsl(u.query, keep_blank_values=True) if k.lower() != "pgbouncer"]
    return urlunparse((u.scheme, u.netloc, u.path, u.params, urlencode(q), u.fragment))

def works(url: str) -> bool:
    r = subprocess.run(
        ["psql", url, "-Atc", "select 1"],
        capture_output=True, text=True
    )
    return r.returncode == 0

candidates = []
direct = os.environ.get("DIRECT_URL", "").strip()
database = os.environ.get("DATABASE_URL", "").strip()
if direct:
    candidates.append(strip_pgbouncer(direct))
if direct and database:
    d = urlparse(direct)
    a = urlparse(database)
    if d.hostname and a.password:
        user = d.username or "postgres"
        netloc = f"{user}:{a.password}@{d.hostname}:{d.port or 5432}"
        rebuilt = urlunparse((d.scheme or "postgresql", netloc, d.path or "/postgres", "", d.query or "sslmode=require", ""))
        candidates.append(strip_pgbouncer(rebuilt))
if database:
    u = urlparse(database)
    q = dict(parse_qsl(u.query, keep_blank_values=True))
    q.pop("pgbouncer", None)
    q.setdefault("sslmode", "require")
    session = urlunparse((u.scheme, u.netloc.replace(":6543", ":5432") if u.netloc else u.netloc, u.path, "", urlencode(q), ""))
    # force session port on pooler
    host = u.hostname or ""
    userinfo = ""
    if u.username:
        userinfo = u.username
        if u.password:
            userinfo += f":{u.password}"
        userinfo += "@"
    session = urlunparse((u.scheme, f"{userinfo}{host}:5432", u.path, "", urlencode(q), ""))
    candidates.append(session)

seen = set()
for url in candidates:
    if not url or url in seen:
        continue
    seen.add(url)
    if works(url):
        print(url)
        raise SystemExit(0)
raise SystemExit(1)
PY
)"

if [[ -z "${DUMP_URL:-}" ]]; then
  echo "Aucune connexion PostgreSQL utilisable pour le dump." >&2
  exit 1
fi
echo "Connexion dump : OK (URL non affichée)"

echo "→ Git BeWork"
git -C "$BEWORK_ROOT" bundle create "$BEWORK_DEST/bework-git.bundle" --all
git -C "$BEWORK_ROOT" rev-parse HEAD > "$BEWORK_DEST/git-HEAD.txt"
git -C "$BEWORK_ROOT" status --porcelain > "$BEWORK_DEST/git-status-porcelain.txt"
git -C "$BEWORK_ROOT" diff > "$BEWORK_DEST/git-diff-unstaged.patch" || true
git -C "$BEWORK_ROOT" diff --cached > "$BEWORK_DEST/git-diff-staged.patch" || true

echo "→ Copie code BeWork hors dépendances régénérables"
mkdir -p "$BEWORK_DEST/code"
rsync -a \
  --exclude node_modules \
  --exclude .next \
  --exclude .turbo \
  --exclude coverage \
  --exclude .cache \
  --exclude tmp \
  --exclude .env \
  --exclude .env.local \
  --exclude .env.railway \
  --exclude '.env*.local' \
  "$BEWORK_ROOT/" "$BEWORK_DEST/code/"

echo "→ Prisma BeWork"
mkdir -p "$BEWORK_DEST/prisma"
cp "$BEWORK_ROOT/prisma/schema.prisma" "$BEWORK_DEST/prisma/schema.prisma"
rsync -a "$BEWORK_ROOT/prisma/migrations/" "$BEWORK_DEST/prisma/migrations/"

echo "→ Schémas accessibles"
psql "$DUMP_URL" -v ON_ERROR_STOP=1 -Atc \
  "SELECT nspname FROM pg_namespace WHERE nspname NOT LIKE 'pg_%' AND nspname <> 'information_schema' ORDER BY 1;" \
  > "$BEWORK_DEST/schemas.txt"

echo "→ Dump PostgreSQL public (données + schéma)"
pg_dump --format=custom --verbose --schema=public --file="$BEWORK_DEST/postgres-public.dump" "$DUMP_URL" \
  > "$BEWORK_DEST/pg_dump-public.log" 2>&1

echo "→ Dump schéma des autres schémas accessibles, sans données auth sensibles si refus"
: > "$BEWORK_DEST/schemas-non-public.txt"
while IFS= read -r schema; do
  [[ -z "$schema" || "$schema" == "public" ]] && continue
  echo "$schema" >> "$BEWORK_DEST/schemas-non-public.txt"
  if pg_dump --format=custom --schema="$schema" --schema-only --file="$BEWORK_DEST/schema-${schema}.dump" "$DUMP_URL" \
    > "$BEWORK_DEST/pg_dump-schema-${schema}.log" 2>&1; then
    echo "schéma $schema : OK"
  else
    echo "schéma $schema : NON SAUVEGARDÉ (droits insuffisants ou erreur)"
    rm -f "$BEWORK_DEST/schema-${schema}.dump"
  fi
done < "$BEWORK_DEST/schemas.txt"

echo "→ Rôles et droits"
if pg_dumpall --roles-only --no-role-passwords --database="$DUMP_URL" > "$BEWORK_DEST/roles.sql" 2> "$BEWORK_DEST/roles.err"; then
  echo "roles.sql : OK"
else
  echo "pg_dumpall rôles impossible — export SQL de lecture des droits"
  rm -f "$BEWORK_DEST/roles.sql"
  psql "$DUMP_URL" -v ON_ERROR_STOP=1 -c "\du" > "$BEWORK_DEST/roles-list.txt" || true
  psql "$DUMP_URL" -v ON_ERROR_STOP=1 -Atc \
    "SELECT grantee, table_schema, table_name, privilege_type FROM information_schema.role_table_grants WHERE table_schema = 'public' ORDER BY 1,2,3,4;" \
    > "$BEWORK_DEST/public-table-grants.txt" || true
fi

echo "→ Contrôle dump"
pg_restore --list "$BEWORK_DEST/postgres-public.dump" > "$BEWORK_DEST/postgres-public.list"
echo "objets listés : $(wc -l < "$BEWORK_DEST/postgres-public.list" | tr -d ' ')"

echo "→ Storage BeWork"
mkdir -p "$BEWORK_DEST/storage"
(
  cd "$BEWORK_ROOT"
  node --import tsx "$BEWORK_ROOT/scripts/backup-bework-storage.ts" "$BEWORK_DEST/storage"
)

echo "→ Documentation et scripts BeWork"
mkdir -p "$BEWORK_DEST/docs" "$BEWORK_DEST/scripts"
rsync -a "$BEWORK_ROOT/docs/" "$BEWORK_DEST/docs/"
rsync -a "$BEWORK_ROOT/scripts/" "$BEWORK_DEST/scripts/"

echo "→ Secrets BeWork chiffrés à part"
SECRETS_TMP="$(mktemp -d)"
chmod 700 "$SECRETS_TMP"
mkdir -p "$SECRETS_TMP/bework"
for f in .env .env.local .env.railway; do
  if [[ -f "$BEWORK_ROOT/$f" ]]; then
    cp "$BEWORK_ROOT/$f" "$SECRETS_TMP/bework/$f"
  fi
done
# Inventaire des noms de variables uniquement
python3 - <<'PY' "$SECRETS_TMP/bework" "$BEWORK_DEST/env-variable-names.txt"
import os, sys
src, dest = sys.argv[1], sys.argv[2]
names = []
for fn in sorted(os.listdir(src)):
    path = os.path.join(src, fn)
    names.append(f"[{fn}]")
    with open(path, "r", encoding="utf-8", errors="replace") as fh:
        for line in fh:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            names.append(line.split("=", 1)[0])
    names.append("")
with open(dest, "w", encoding="utf-8") as out:
    out.write("\n".join(names) + "\n")
PY

KEY_FILE="$KEYS_DIR/bework-$STAMP.key"
if [[ ! -f "$KEY_FILE" ]]; then
  openssl rand -base64 48 > "$KEY_FILE"
  chmod 600 "$KEY_FILE"
fi
tar -C "$SECRETS_TMP" -czf - bework | openssl enc -aes-256-cbc -pbkdf2 -salt -pass "file:$KEY_FILE" -out "$BEWORK_DEST/secrets-bework.tar.gz.enc"
rm -rf "$SECRETS_TMP"
echo "Secrets BeWork chiffrés. Clé locale : $KEY_FILE"

echo "→ Git TRV IMMO"
if git -C "$TRV_ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git -C "$TRV_ROOT" bundle create "$TRV_DEST/trv-immo-git.bundle" --all
  git -C "$TRV_ROOT" rev-parse HEAD > "$TRV_DEST/git-HEAD.txt"
  git -C "$TRV_ROOT" status --porcelain > "$TRV_DEST/git-status-porcelain.txt"
  git -C "$TRV_ROOT" diff > "$TRV_DEST/git-diff-unstaged.patch" || true
  git -C "$TRV_ROOT" diff --cached > "$TRV_DEST/git-diff-staged.patch" || true
else
  echo "TRV IMMO : dépôt Git absent"
fi

echo "→ Copie TRV IMMO hors dépendances régénérables"
mkdir -p "$TRV_DEST/code"
rsync -a \
  --exclude node_modules \
  --exclude .next \
  --exclude .turbo \
  --exclude coverage \
  --exclude .cache \
  --exclude tmp \
  --exclude .env \
  --exclude .env.local \
  --exclude '.env*.local' \
  "$TRV_ROOT/" "$TRV_DEST/code/"

echo "→ Secrets TRV IMMO chiffrés à part"
SECRETS_TMP="$(mktemp -d)"
chmod 700 "$SECRETS_TMP"
mkdir -p "$SECRETS_TMP/trv-immo"
if [[ -f "$TRV_ROOT/.env" ]]; then
  cp "$TRV_ROOT/.env" "$SECRETS_TMP/trv-immo/.env"
fi
KEY_FILE_TRV="$KEYS_DIR/trv-immo-$STAMP.key"
openssl rand -base64 48 > "$KEY_FILE_TRV"
chmod 600 "$KEY_FILE_TRV"
tar -C "$SECRETS_TMP" -czf - trv-immo | openssl enc -aes-256-cbc -pbkdf2 -salt -pass "file:$KEY_FILE_TRV" -out "$TRV_DEST/secrets-trv-immo.tar.gz.enc"
rm -rf "$SECRETS_TMP"
echo "Secrets TRV IMMO chiffrés. Clé locale : $KEY_FILE_TRV"

echo "→ Manifestes"
manifest_dir() {
  local dir="$1"
  local out="$2"
  (
    cd "$dir"
    find . -type f ! -name 'MANIFEST.sha256' ! -name 'MANIFEST.txt' -print0 \
      | sort -z \
      | xargs -0 shasum -a 256
  ) > "$out"
}

manifest_dir "$BEWORK_DEST" "$BEWORK_DEST/MANIFEST.sha256"
manifest_dir "$TRV_DEST" "$TRV_DEST/MANIFEST.sha256"

{
  echo "stamp=$STAMP"
  echo "bework_dest=$BEWORK_DEST"
  echo "trv_dest=$TRV_DEST"
  echo "bework_bytes=$(du -sk "$BEWORK_DEST" | awk '{print $1 * 1024}')"
  echo "trv_bytes=$(du -sk "$TRV_DEST" | awk '{print $1 * 1024}')"
  echo "pg_dump=$(pg_dump --version)"
  date
} > "$BACKUP_ROOT/dernier-backup.txt"

echo "=== Sauvegarde terminée ==="
echo "Journal : $LOG_FILE"
