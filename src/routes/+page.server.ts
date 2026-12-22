import { error } from '@sveltejs/kit';
import { isEntryType, type Entry } from '#lib/entries.ts';
import { pageCacheHeaders } from '#lib/server/cache.ts';
import { signResponsiveImages } from '#lib/server/images.ts';

type ListedEntry = Pick<
	Entry,
	'id' | 'slug' | 'title' | 'type' | 'visibility' | 'excerpt' | 'published_at' | 'created_at'
> & { entry_images: { path: string }[] };

export const load = async ({ locals, url, request, setHeaders }) => {
	// ?tipo=<entry type>; anything unknown just shows everything.
	const tipo = url.searchParams.get('tipo');
	const type = isEntryType(tipo) ? tipo : null;

	// Drafts live in /admin; the home page only lists published entries, even for superadmins.
	// RLS narrows it further: anonymous visitors only get the public ones.
	let query = locals.supabase
		.from('entries')
		.select(
			'id, slug, title, type, visibility, excerpt, published_at, created_at, entry_images(path)'
		)
		.eq('status', 'published');
	if (type) query = query.eq('type', type);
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

	// Every anonymous visitor gets the same page, so the CDN can serve it (see cache.ts).
	setHeaders(pageCacheHeaders(Boolean(locals.user), request.headers.get('cookie')));

	const covers = await signResponsiveImages(
		locals.supabase,
		entries.flatMap((entry) => entry.entry_images.map((image) => image.path))
	);

	return {
		type,
		entries: entries.map(({ entry_images, ...entry }) => ({
			...entry,
			cover: entry_images[0] ? (covers[entry_images[0].path] ?? null) : null
		}))
	};
};
