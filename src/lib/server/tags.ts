import type { SupabaseClient } from '@supabase/supabase-js';
import type { EntryType } from '#lib/entries.ts';
import type { Tag } from '#lib/tags.ts';
import { CARD_COLUMNS, withCoverUrls, type CardRow } from './entry-cards.ts';
import { liveFilter } from '#lib/scheduling.ts';

/**
 * Makes `tags` the entry's exact set of tags: creates the ones that don't exist yet (by slug, keeping
 * the existing spelling), links the new ones and unlinks the rest. Tags left without entries stay in
 * `tags`; nobody but a superadmin can see them (RLS). Returns an error message or null.
 */
export async function saveEntryTags(
	supabase: SupabaseClient,
	entryId: string,
	tags: Tag[]
): Promise<string | null> {
	let tagIds: string[] = [];

	if (tags.length > 0) {
		const { error: upsertError } = await supabase
			.from('tags')
			.upsert(tags, { onConflict: 'slug', ignoreDuplicates: true });
		if (upsertError) return upsertError.message;

		const { data: rows, error: readError } = await supabase
			.from('tags')
			.select('id')
			.in(
				'slug',
				tags.map((tag) => tag.slug)
			);
		if (readError) return readError.message;
		// RLS hides rows without an error: if any is missing, the user can't manage tags.
		if (rows.length !== tags.length) return 'No tienes permiso para guardar las etiquetas';
		tagIds = rows.map((row) => row.id as string);
	}

	let unlink = supabase.from('entry_tags').delete().eq('entry_id', entryId);
	if (tagIds.length > 0) unlink = unlink.not('tag_id', 'in', `(${tagIds.join(',')})`);
	const { error: unlinkError } = await unlink;
	if (unlinkError) return unlinkError.message;

	if (tagIds.length > 0) {
		const { error: linkError } = await supabase.from('entry_tags').upsert(
			tagIds.map((tagId) => ({ entry_id: entryId, tag_id: tagId })),
			{ onConflict: 'entry_id,tag_id', ignoreDuplicates: true }
		);
		if (linkError) return linkError.message;
	}

	return null;
}

export interface RelatedCandidate {
	id: string;
	published_at: string | null;
	/** Tags it shares with the entry being read. */
	shared: number;
}

/** Entries sharing more tags first, then the most recent. */
export function rankRelated<T extends RelatedCandidate>(candidates: T[], limit = 3): T[] {
	return [...candidates]
		.sort(
			(a, b) => b.shared - a.shared || (b.published_at ?? '').localeCompare(a.published_at ?? '')
		)
		.slice(0, limit);
}

export const RELATED_COUNT = 3;

/**
 * "Te puede interesar": published entries sharing the most tags with this one, filled up with the
 * latest of the same type when there aren't enough. RLS decides what each visitor can get; without a
 * session public entries are also filtered explicitly, as on the home page.
 */
export async function listRelatedEntries(
	supabase: SupabaseClient,
	entry: { id: string; type: EntryType },
	tagIds: string[],
	signedIn: boolean
) {
	let related: CardRow[] = [];

	if (tagIds.length > 0) {
		let query = supabase
			.from('entries')
			// !inner + the filter on entry_tags: only entries with one of the tags, embedding just the shared ones.
			.select(`${CARD_COLUMNS}, entry_tags!inner(tag_id)`)
			.in('entry_tags.tag_id', tagIds)
			.neq('id', entry.id)
			.eq('status', 'published')
			// Scheduled entries stay hidden until their date (RLS does it too, except for superadmins).
			.or(liveFilter());
		if (!signedIn) query = query.eq('visibility', 'public');
		const { data, error } = await query
			.order('published_at', { ascending: false })
			.order('position', { referencedTable: 'entry_images' })
			.limit(1, { referencedTable: 'entry_images' })
			.limit(50)
			.overrideTypes<(CardRow & { entry_tags: unknown[] })[], { merge: false }>();
		if (error) console.error('[related]', error.message);

		related = rankRelated(
			(data ?? []).map(({ entry_tags, ...row }) => ({ ...row, shared: entry_tags.length })),
			RELATED_COUNT
		);
	}

	if (related.length < RELATED_COUNT) {
		const exclude = [entry.id, ...related.map((row) => row.id)];
		let query = supabase
			.from('entries')
			.select(CARD_COLUMNS)
			.eq('type', entry.type)
			.eq('status', 'published')
			// Scheduled entries stay hidden until their date (RLS does it too, except for superadmins).
			.or(liveFilter())
			.not('id', 'in', `(${exclude.join(',')})`);
		if (!signedIn) query = query.eq('visibility', 'public');
		const { data, error } = await query
			.order('published_at', { ascending: false })
			.order('position', { referencedTable: 'entry_images' })
			.limit(1, { referencedTable: 'entry_images' })
			.limit(RELATED_COUNT - related.length)
			.overrideTypes<CardRow[], { merge: false }>();
		if (error) console.error('[related]', error.message);
		related = [...related, ...(data ?? [])];
	}

	return withCoverUrls(supabase, related);
}
