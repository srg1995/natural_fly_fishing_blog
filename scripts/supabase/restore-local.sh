#!/usr/bin/env bash
# Replaces the LOCAL Supabase database (and its Storage files) with a backup made by backup-prod.sh.
#
#   bun run db:restore                       latest folder in backups/
#   bun run db:restore backups/<fecha>       a specific backup
#
# Steps: `supabase db reset` rebuilds the schema from supabase/migrations, then data.sql is loaded on
# top. If production has drifted from the migrations (a policy or column changed from the dashboard),
# the load fails and says where: compare schema.sql from the backup with the migrations.
# Only ever touches the local stack: it never connects to production.
set -euo pipefail

cd "$(dirname "$0")/../.."
export PATH="$PWD/node_modules/.bin:$PATH"
export DO_NOT_TRACK=1

dir="${1:-}"
if [[ -z "$dir" ]]; then
	dir="$(find backups -mindepth 1 -maxdepth 1 -type d 2>/dev/null | sort | tail -n 1)"
fi
if [[ -z "$dir" || ! -f "$dir/data.sql" ]]; then
	echo "No hay respaldo que restaurar: ejecuta antes 'bun run db:backup' o indica la carpeta." >&2
	exit 1
fi

if ! status="$(supabase status --agent no -o env 2>/dev/null)"; then
	echo "Supabase local no está arrancado: ejecuta 'bun run db:start'." >&2
	exit 1
fi
api_url="$(sed -n 's/^API_URL="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' <<<"$status")"
secret_key="$(sed -n 's/^SECRET_KEY="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p' <<<"$status")"
project_id="$(sed -n 's/^[[:space:]]*"project_id":[[:space:]]*"\([^"]*\)".*/\1/p' supabase/config.jsonc)"
if [[ -z "$project_id" ]]; then
	echo "No se encontró project_id en supabase/config.jsonc." >&2
	exit 1
fi
db_container="supabase_db_${project_id}"

if [[ "${CONFIRM:-}" != "si" ]]; then
	read -r -p "Se borrará la base de datos LOCAL y se cargará $dir. ¿Seguir? [s/N] " answer
	[[ "$answer" == "s" || "$answer" == "S" ]] || exit 1
fi

echo "1/3 Recreando el esquema local desde supabase/migrations..."
supabase db reset --no-seed

echo "2/3 Cargando los datos de $dir/data.sql..."
# supabase_admin (the local superuser) can write the internal auth/storage tables that postgres
# cannot. The migrations already create the entry-images bucket: drop it so the backup's row loads.
# session_replication_role = replica skips triggers (storage's delete guard, the profile trigger
# on auth.users), as the dump expects.
{
	echo "SET session_replication_role = replica;"
	echo "DELETE FROM storage.buckets;"
	cat "$dir/data.sql"
} | docker exec -i "$db_container" psql -q -U supabase_admin -d postgres -v ON_ERROR_STOP=1 --single-transaction >/dev/null

if [[ -d "$dir/storage" ]]; then
	echo "3/3 Subiendo las fotos a Storage local..."
	SUPABASE_URL="$api_url" SUPABASE_SECRET_KEY="$secret_key" bun scripts/supabase/storage.ts upload "$dir/storage"
else
	echo "3/3 El respaldo no tiene fotos de Storage: se omite."
fi

echo "Listo. Los usuarios tienen las mismas contraseñas que en producción."
