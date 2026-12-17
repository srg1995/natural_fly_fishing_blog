import { error } from '@sveltejs/kit';
import { isEntryType } from '#lib/entries.ts';
import { pageRange, parsePage } from '#lib/home.ts';
import { CARD_COLUMNS, withCoverUrls, type CardRow } from '#lib/server/entry-cards.ts';
import { normalizeQuery, toSearchTerms } from '#lib/search.ts';
import { liveFilter } from '#lib/scheduling.ts';

export const load = async ({ locals, url }) => {
	// ?tipo=<entry type>; anything unknown just shows everything.
	const tipo = url.searchParams.get('tipo');
	const type = isEntryType(tipo) ? tipo : null;
	// ?q=<text>: full-text search, combinable with ?tipo=. It's just another filter, so RLS still applies.
	const q = normalizeQuery(url.searchParams.get('q'));
	// ?pagina=N: plain links that crawlers can follow; the "Ver más" button builds on them with JS.
	const page = parsePage(url.searchParams.get('pagina'));
	const { from, to } = pageRange(page);

	// Drafts live in /admin; the home page only lists published entries, even for superadmins.
	// RLS narrows it further: anonymous visitors only get the public ones.
	let query = locals.supabase
		.from('entries')
		.select(
			CARD_COLUMNS,
			// The total (after RLS and filters) tells whether there is a next page.
			{ count: 'exact' }
		)
		.eq('status', 'published')
		// Scheduled entries stay hidden until their date (RLS does it too, except for superadmins).
		.or(liveFilter());
	if (type) query = query.eq('type', type);
	if (q)
		query = query.textSearch('search', toSearchTerms(q), { type: 'websearch', config: 'spanish' });
	// Defense in depth: RLS already hides private entries from anonymous visitors,
	// but a misconfigured policy once leaked them in production.
	if (!locals.user) query = query.eq('visibility', 'public');

	const {
		data: entries,
		count,
		error: err
	} = await query
		.order('published_at', { ascending: false })
		// Ties broken by id so no entry repeats or goes missing between pages.
		.order('id')
		// Only the cover (lowest position) of each entry
		.order('position', { referencedTable: 'entry_images' })
		.limit(1, { referencedTable: 'entry_images' })
		.range(from, to)
		.overrideTypes<CardRow[], { merge: false }>();

	// Past the last page PostgREST answers 416 (PGRST103): that page doesn't exist.
	if (err?.code === 'PGRST103') error(404, 'Esta página no existe');
	if (err) error(500, err.message);
	if (page > 1 && entries.length === 0) error(404, 'Esta página no existe');

	return {
		type,
		q,
		page,
		total: count ?? entries.length,
		hasMore: count !== null && to + 1 < count,
		entries: await withCoverUrls(locals.supabase, entries)
	};
};
