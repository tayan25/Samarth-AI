#!/usr/bin/env bash
# Execute on a secured Linux backup runner with PostgreSQL client tools and age.
set -euo pipefail
umask 077
: "${PGHOST:?}" "${PGUSER:?}" "${PGDATABASE:?}" "${PGPASSFILE:?}" "${PGSSLROOTCERT:?}" "${AGE_RECIPIENT:?}" "${BACKUP_DIR:?}"
export PGSSLMODE=verify-full PGCONNECT_TIMEOUT=15
[[ "$BACKUP_DIR" == /* && -d "$BACKUP_DIR" && -w "$BACKUP_DIR" ]]
target="$BACKUP_DIR/samarth-public-$(date -u +%Y%m%dT%H%M%SZ).dump.age"
temp=$(mktemp "$BACKUP_DIR/.samarth.XXXXXXXX")
trap 'rm -f -- "$temp"' EXIT
pg_dump --no-password --format=custom --schema=public --no-owner --no-acl --lock-wait-timeout=15s |
  age -r "$AGE_RECIPIENT" > "$temp"
test -s "$temp"
ln "$temp" "$target"
sha256sum "$target" > "$target.sha256"
echo "Encrypted public schema archive ready"
