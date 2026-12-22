import { error } from '@sveltejs/kit';
import { isEntryType, type Entry } from '#lib/entries.ts';
import { signResponsiveImages } from '#lib/server/images.ts';
import { normalizeQuery, toSearchTerms } from '#lib/search.ts';

type ListedEntry = Pick<
	Entry,
	'id' | 'slug' | 'title' | 'type' | 'visibility' | 'excerpt' | 'published_at' | 'created_at'
> & { entry_images: { path: string }[] };

export const load = async ({ locals, url }) => {
	// ?tipo=<entry type>; anything unknown just shows everything.
	const tipo = url.searchParams.get('tipo');
	const type = isEntryType(tipo) ? tipo : null;
	// ?q=<text>: full-text search, combinable with ?tipo=. It's just another filter, so RLS still applies.
	const q = normalizeQuery(url.searchParams.get('q'));

	// Drafts live in /admin; the home page only lists published entries, even for superadmins.
	// RLS narrows it further: anonymous visitors only get the public ones.
	let query = locals.supabase
		.from('entries')
		.select(
			'id, slug, title, type, visibility, excerpt, published_at, created_at, entry_images(path)'
		)
		.eq('status', 'published');
	if (type) query = query.eq('type', type);
	if (q)
		query = query.textSearch('search', toSearchTerms(q), { type: 'websearch', config: 'spanish' });
	// Defense in depth: RLS already hides private entries from anonymous visitors,
	// but a misconfigured policy once leaked them in production.
	if (!locals.user) query = query.eq('visibility', 'public');

	const { data: entries, error: err } = await query
		.order('published_at', { ascending: false })
		// Only the cover (lowest position) of each entry
		.order('position', { referencedTable: 'entry_images' })
		.limit(1, { referencedTable: 'entry_images' })
		.overrideTypes<ListedEntry[], { merge: false }>();

	if (err) error(500, err.message);

	const covers = await signResponsiveImages(
		locals.supabase,
		entries.flatMap((entry) => entry.entry_images.map((image) => image.path))
	);

	return {
		type,
		q,
		entries: entries.map(({ entry_images, ...entry }) => ({
			...entry,
			cover: entry_images[0] ? (covers[entry_images[0].path] ?? null) : null
		}))
	};
};
