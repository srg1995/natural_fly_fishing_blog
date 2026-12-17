// Compares the RLS policies of the last production backup (policies.json, from `bun run db:backup`)
// with those of the local database, to catch policies created, changed or dropped from the
// Supabase dashboard instead of with a migration.
//
//   bun run db:policies [backup-dir]     (defaults to the newest folder in backups/)
//
// The local database must be built from the migrations alone: start a fresh stack with
// `bun run db:start`, or run `bunx supabase db reset` (wipes local data). After `bun run db:restore`
// the local policies ARE production's, and the comparison would always come out clean.
// Exits with 1 when there are differences.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const QUERY = `select schemaname, tablename, policyname, cmd, roles, qual, with_check from pg_policies
	 where schemaname in ('public', 'storage') order by 1, 2, 3`;

interface Policy {
	schemaname: string;
	tablename: string;
	policyname: string;
	cmd: string;
	roles: string | string[];
	qual: string | null;
	with_check: string | null;
}

const backupDir = process.argv[2] ?? (await newestBackup());
const production = parse(await readFile(join(backupDir, 'policies.json'), 'utf8'), 'policies.json');
const local = parse(await localPolicies(), 'la base local');

const differences = compare(production, local);
if (differences.length === 0) {
	console.log(
		`Sin diferencias: las ${local.size} políticas de producción coinciden con las migraciones.`
	);
	console.log(`(respaldo: ${backupDir})`);
} else {
	console.log(`Diferencias entre producción (${backupDir}) y las migraciones:\n`);
	for (const line of differences) console.log(line);
	console.log('\nCrea una migración que deje las políticas como deben estar, o revisa el panel.');
	process.exit(1);
}

async function newestBackup() {
	const dirs = (await readdir('backups', { withFileTypes: true }).catch(() => []))
		.filter((d) => d.isDirectory())
		.map((d) => d.name)
		.sort();
	if (dirs.length === 0) fail('No hay respaldos en backups/: ejecuta antes `bun run db:backup`.');
	return join('backups', dirs.at(-1)!);
}

async function localPolicies() {
	const proc = Bun.spawn(['supabase', 'db', 'query', '--output-format', 'json', QUERY], {
		env: { ...process.env, DO_NOT_TRACK: '1' },
		stdout: 'pipe',
		stderr: 'inherit'
	});
	const output = await new Response(proc.stdout).text();
	if ((await proc.exited) !== 0)
		fail('No se pudo leer la base local: ¿está arrancada (`bun run db:start`)?');
	return output;
}

// `supabase db query --output-format json` prints { rows: [...] }; accept a bare array too.
function parse(json: string, source: string) {
	let data: unknown;
	try {
		data = JSON.parse(json);
	} catch {
		fail(`${source} no es JSON válido.`);
	}
	const rows = Array.isArray(data) ? data : (data as { rows?: unknown })?.rows;
	if (!Array.isArray(rows)) fail(`${source} no tiene el formato esperado.`);

	const policies = new Map<string, Policy>();
	for (const row of rows as Policy[]) {
		policies.set(`${row.schemaname}.${row.tablename} · "${row.policyname}"`, row);
	}
	return policies;
}

// Postgres prints expressions with its own line breaks; only the tokens matter.
function normalize(value: string | null) {
	return (value ?? '').replace(/\s+/g, ' ').trim();
}

function normalizeRoles(roles: string | string[]) {
	const list = Array.isArray(roles) ? roles : roles.replace(/^\{|\}$/g, '').split(',');
	return list
		.map((r) => r.trim())
		.filter(Boolean)
		.sort()
		.join(', ');
}

function compare(prod: Map<string, Policy>, migrations: Map<string, Policy>) {
	const lines: string[] = [];

	for (const [key, p] of prod) {
		const m = migrations.get(key);
		if (!m) {
			lines.push(`+ Solo en producción: ${key} (${p.cmd}, ${normalizeRoles(p.roles)})`);
			continue;
		}
		const fields: [string, string, string][] = [
			['cmd', p.cmd, m.cmd],
			['roles', normalizeRoles(p.roles), normalizeRoles(m.roles)],
			['using', normalize(p.qual), normalize(m.qual)],
			['with check', normalize(p.with_check), normalize(m.with_check)]
		];
		for (const [name, inProd, inMigrations] of fields) {
			if (inProd !== inMigrations) {
				lines.push(
					`~ ${key} · ${name}\n    producción:  ${inProd || '—'}\n    migraciones: ${inMigrations || '—'}`
				);
			}
		}
	}
	for (const [key, m] of migrations) {
		if (!prod.has(key))
			lines.push(`- Falta en producción: ${key} (${m.cmd}, ${normalizeRoles(m.roles)})`);
	}
	return lines;
}

function fail(message: string): never {
	console.error(message);
	process.exit(2);
}
