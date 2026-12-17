import { resolve } from '$app/paths';
import { ENTRY_TYPE_KEYS } from '#lib/entries.ts';
import { buildSitemap } from '#lib/server/feeds.ts';
import { listPublicEntries } from '#lib/server/public-entries.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
	const entries = await listPublicEntries(locals.supabase);

	// Fixed pages we want indexed: the home page and each type filter (no login, admin…)
	const pages = [resolve('/'), ...ENTRY_TYPE_KEYS.map((key) => resolve(`/?tipo=${key}`))];

	const xml = buildSitemap(
		url.origin,
		pages,
		entries.map((entry) => ({
			path: resolve('/entradas/[slug]', { slug: entry.slug }),
			updated_at: entry.updated_at
		}))
	);

	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600'
		}
	});
};
