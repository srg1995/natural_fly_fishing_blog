import { error } from '@sveltejs/kit';
import { CARD_COLUMNS, withCoverUrls, type CardRow } from '#lib/server/entry-cards.ts';
import { liveFilter } from '#lib/scheduling.ts';

// More than enough for a personal blog; past this, the tag page would need the home page's pagination.
const MAX_ENTRIES = 100;

export const load = async ({ params, locals }) => {
	// RLS only shows a tag if some entry the visitor can read carries it.
	const { data: tag, error: tagError } = await locals.supabase
		.from('tags')
		.select('id, slug, name')
		.eq('slug', params.tag)
		.maybeSingle();
	if (tagError) error(500, tagError.message);
	if (!tag) error(404, 'Etiqueta no encontrada');

	let query = locals.supabase
		.from('entries')
		.select(`${CARD_COLUMNS}, entry_tags!inner(tag_id)`)
		.eq('entry_tags.tag_id', tag.id)
		.eq('status', 'published')
		// Scheduled entries stay hidden until their date (RLS does it too, except for superadmins).
		.or(liveFilter());
	// Defense in depth, as on the home page: RLS already hides private entries without a session.
	if (!locals.user) query = query.eq('visibility', 'public');

	const { data: rows, error: err } = await query
		.order('published_at', { ascending: false })
		.order('position', { referencedTable: 'entry_images' })
		.limit(1, { referencedTable: 'entry_images' })
		.limit(MAX_ENTRIES)
		.overrideTypes<(CardRow & { entry_tags: unknown })[], { merge: false }>();
	if (err) error(500, err.message);
	// A superadmin can see tags whose only entries are drafts: same answer as for anyone else.
	if (rows.length === 0) error(404, 'Etiqueta no encontrada');

	return {
		tag: { slug: tag.slug as string, name: tag.name as string },
		// Indexable only if every listed entry is public: then the page is the same for everyone.
		indexable: rows.every((row) => row.visibility === 'public'),
		entries: await withCoverUrls(locals.supabase, rows)
	};
};
