#!/usr/bin/env bash
# Backs up the production Supabase project into backups/<date>/ (or the folder given as $1):
#   roles.sql   custom roles
#   schema.sql  full schema, including RLS policies as they really are in production
#   data.sql    data of every schema, auth.users and storage.objects included
#   policies.json  RLS policies of public and storage, to audit them (schema.sql leaves out storage)
#   storage/    files of every Storage bucket (only when SUPABASE_URL and SUPABASE_SECRET_KEY are set)
#
# Credentials come from the environment or from .env.backup (never committed): see .env.backup.example.
# Needs Docker running: the Supabase CLI runs pg_dump in a container that matches the server version.
set -euo pipefail

cd "$(dirname "$0")/../.."
export PATH="$PWD/node_modules/.bin:$PATH"
export DO_NOT_TRACK=1

if [[ -f .env.backup ]]; then
	set -a
	# shellcheck disable=SC1091
	source .env.backup
	set +a
fi

if [[ -z "${SUPABASE_DB_URL:-}" ]]; then
	echo "Falta SUPABASE_DB_URL: la cadena de conexión de producción (Connect → Session pooler)." >&2
	echo "Ponla en .env.backup (copia .env.backup.example) o expórtala en la terminal." >&2
	exit 1
fi

out="${1:-backups/$(date -u +%Y%m%dT%H%M%SZ)}"
mkdir -p "$out"
echo "Respaldo de producción en $out"

supabase db dump --remote="$SUPABASE_DB_URL" --role-only -f "$out/roles.sql"
supabase db dump --remote="$SUPABASE_DB_URL" -f "$out/schema.sql"
supabase db dump --remote="$SUPABASE_DB_URL" --data-only --use-copy -f "$out/data.sql"
supabase db query --remote="$SUPABASE_DB_URL" --read-only --output-format json \
	"select schemaname, tablename, policyname, cmd, roles, qual, with_check from pg_policies
	 where schemaname in ('public', 'storage') order by 1, 2, 3" >"$out/policies.json"

if [[ -n "${SUPABASE_URL:-}" && -n "${SUPABASE_SECRET_KEY:-}" ]]; then
	bun scripts/supabase/storage.ts download "$out/storage"
else
	echo "Aviso: sin SUPABASE_URL y SUPABASE_SECRET_KEY no se descargan las fotos de Storage." >&2
fi

echo "Respaldo terminado: $out"
