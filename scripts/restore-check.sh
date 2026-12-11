#!/usr/bin/env bash
# B2: restores an encrypted copy into a THROWAWAY database and checks it.
#   BACKUP_PASSPHRASE=... RESTORE_URL=postgresql://.../pfm_restore [SOURCE_URL=...] scripts/restore-check.sh <file>
# With SOURCE_URL, the row counts of the main tables must match the source.
# With PFM_DATA_KEY, the copy must be readable with that key (docs/CHIFFREMENT-SANTE.md, step 5).
# Never point RESTORE_URL at the production database: the restore runs with --clean.
# Hub, step 7: with RECORD_URL (the application's database), the result is written
# to backup_run and shown in Hub › Santé.
set -euo pipefail
record() {
  if [ -n "${RECORD_URL:-}" ]; then
    psql "$RECORD_URL" -qc "INSERT INTO backup_run(kind,ok) VALUES('restore_check',$1)" >/dev/null || echo "backup_run not written" >&2
  fi
}
trap 'record false' ERR
file="${1:?usage: restore-check.sh <file.dump.enc>}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE is required}"
: "${RESTORE_URL:?RESTORE_URL (a throwaway database) is required}"
if [ -f "$file.sha256" ]; then sha256sum --check --status "$file.sha256"; fi
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE -in "$file" \
  | pg_restore --no-owner --no-privileges --clean --if-exists --exit-on-error --dbname "$RESTORE_URL"
tables="organization \"user\" club_person team calendar_event mail_job document_version task contact schema_migrations"
status=0
for t in $tables; do
  restored=$(psql "$RESTORE_URL" -Atc "SELECT count(*) FROM $t" 2>/dev/null || echo "missing")
  if [ -n "${SOURCE_URL:-}" ]; then
    source=$(psql "$SOURCE_URL" -Atc "SELECT count(*) FROM $t" 2>/dev/null || echo "missing")
    if [ "$restored" != "$source" ]; then echo "MISMATCH $t: source=$source restored=$restored" >&2; status=1; else echo "ok $t $restored"; fi
  else
    echo "$t $restored"
  fi
done
# Chiffrement, étape 5 : la copie restaurée doit se lire avec la clé des données posée
# (empreintes comparées par key:check). Une sauvegarde lisible sans sa clé ne sert à rien.
if [ -n "${PFM_DATA_KEY:-}" ]; then
  if DATABASE_URL="$RESTORE_URL" npx tsx scripts/data-key.ts check; then echo "ok data key"; else echo "MISMATCH data key: the restored copy has values sealed with a key that is not set" >&2; status=1; fi
else
  echo "PFM_DATA_KEY not set: the data key of the copy was not checked" >&2
fi
trap - ERR
if [ "$status" -eq 0 ]; then record true; else record false; fi
exit $status
