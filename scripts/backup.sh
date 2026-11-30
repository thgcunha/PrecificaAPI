#!/usr/bin/env sh
set -eu

destino=${1:-backups}
mkdir -p "$destino"
temporario="$(mktemp "$destino/.precifica.XXXXXX")"
arquivo="$destino/precifica-$(date -u +%Y%m%dT%H%M%SZ)-${temporario##*.}.dump"
trap 'rm -f "$temporario"' EXIT HUP INT TERM

if [ -n "${BACKUP_DATABASE_URL:-}" ]; then
  PGDATABASE="$BACKUP_DATABASE_URL" pg_dump --format=custom --no-owner --no-acl > "$temporario"
else
  docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-acl' > "$temporario"
fi

test -s "$temporario"
mv "$temporario" "$arquivo"
printf '%s\n' "$arquivo"
