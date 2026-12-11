// Copies every Storage bucket between a Supabase project and a local folder.
//
//   bun scripts/supabase/storage.ts download <dir>   project → <dir>/<bucket>/<path>
//   bun scripts/supabase/storage.ts upload <dir>     <dir>/<bucket>/<path> → project (overwrites)
//
// Needs SUPABASE_URL and SUPABASE_SECRET_KEY (secret or legacy service_role key): Storage RLS
// would hide drafts and private entries from any other key.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';

const PAGE = 1000;

const [mode, dir] = process.argv.slice(2);
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

if ((mode !== 'download' && mode !== 'upload') || !dir) {
	fail('Uso: bun scripts/supabase/storage.ts <download|upload> <carpeta>');
}
if (!url || !key) fail('Faltan SUPABASE_URL o SUPABASE_SECRET_KEY.');

const supabase = createClient(url, key, { auth: { persistSession: false } });

if (mode === 'download') await download(supabase, dir);
else await upload(supabase, dir);

async function download(client: SupabaseClient, root: string) {
	const { data: buckets, error } = await client.storage.listBuckets();
	if (error) fail(`No se pudieron listar los buckets: ${error.message}`);

	await mkdir(root, { recursive: true });
	// Bucket settings, so an upload can recreate a missing bucket with the same options
	await writeFile(join(root, 'buckets.json'), JSON.stringify(buckets, null, '\t') + '\n');

	let total = 0;
	for (const bucket of buckets) {
		const paths = await listFiles(client, bucket.id, '');
		for (const path of paths) {
			const { data, error } = await client.storage.from(bucket.id).download(path);
			if (error) fail(`No se pudo descargar ${bucket.id}/${path}: ${error.message}`);
			const target = join(root, bucket.id, ...path.split('/'));
			await mkdir(dirname(target), { recursive: true });
			await writeFile(target, new Uint8Array(await data.arrayBuffer()));
		}
		console.log(`  ${bucket.id}: ${paths.length} archivos`);
		total += paths.length;
	}
	console.log(`Storage: ${total} archivos descargados en ${root}`);
}

async function upload(client: SupabaseClient, root: string) {
	const saved: {
		id: string;
		public: boolean;
		file_size_limit: number | null;
		allowed_mime_types: string[] | null;
	}[] = JSON.parse(await readFile(join(root, 'buckets.json'), 'utf8'));
	const { data: existing, error } = await client.storage.listBuckets();
	if (error) fail(`No se pudieron listar los buckets: ${error.message}`);

	let total = 0;
	for (const bucket of saved) {
		if (!existing.some((b) => b.id === bucket.id)) {
			const { error } = await client.storage.createBucket(bucket.id, {
				public: bucket.public,
				fileSizeLimit: bucket.file_size_limit ?? undefined,
				allowedMimeTypes: bucket.allowed_mime_types ?? undefined
			});
			if (error) fail(`No se pudo crear el bucket ${bucket.id}: ${error.message}`);
		}

		const bucketDir = join(root, bucket.id);
		const files = await walk(bucketDir);
		for (const file of files) {
			const path = relative(bucketDir, file).split(sep).join('/');
			const { error } = await client.storage
				.from(bucket.id)
				.upload(path, await readFile(file), { upsert: true, contentType: contentType(path) });
			if (error) fail(`No se pudo subir ${bucket.id}/${path}: ${error.message}`);
		}
		console.log(`  ${bucket.id}: ${files.length} archivos`);
		total += files.length;
	}
	console.log(`Storage: ${total} archivos subidos a ${url}`);
}

// Storage lists one level at a time: entries without an id are folders
async function listFiles(
	client: SupabaseClient,
	bucket: string,
	prefix: string
): Promise<string[]> {
	const files: string[] = [];
	for (let offset = 0; ; offset += PAGE) {
		const { data, error } = await client.storage
			.from(bucket)
			.list(prefix, { limit: PAGE, offset, sortBy: { column: 'name', order: 'asc' } });
		if (error) fail(`No se pudo listar ${bucket}/${prefix}: ${error.message}`);
		for (const item of data) {
			const path = prefix ? `${prefix}/${item.name}` : item.name;
			if (item.id === null) files.push(...(await listFiles(client, bucket, path)));
			else files.push(path);
		}
		if (data.length < PAGE) return files;
	}
}

async function walk(path: string): Promise<string[]> {
	const entries = await readdir(path, { withFileTypes: true }).catch(() => []);
	const files: string[] = [];
	for (const entry of entries) {
		const full = join(path, entry.name);
		if (entry.isDirectory()) files.push(...(await walk(full)));
		else if (entry.isFile()) files.push(full);
	}
	return files;
}

function contentType(path: string) {
	const ext = path.split('.').pop()?.toLowerCase();
	if (ext === 'png') return 'image/png';
	if (ext === 'webp') return 'image/webp';
	return 'image/jpeg';
}

function fail(message: string): never {
	console.error(message);
	process.exit(1);
}
