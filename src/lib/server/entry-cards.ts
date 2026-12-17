import type { SupabaseClient } from '@supabase/supabase-js';
import type { Entry } from '#lib/entries.ts';
import { signImagePaths } from './images.ts';

/** Columns an EntryCard needs, plus the cover photo (lowest position; limit it to 1 in the query). */
export const CARD_COLUMNS =
	'id, slug, title, type, visibility, excerpt, published_at, created_at, entry_images(path)';

export type CardRow = Pick<
	Entry,
	'id' | 'slug' | 'title' | 'type' | 'visibility' | 'excerpt' | 'published_at' | 'created_at'
> & { entry_images: { path: string }[] };

/** Card data with the entry_images replaced by a signed coverUrl (or null), signing them all in one call. */
export async function withCoverUrls(supabase: SupabaseClient, rows: CardRow[]) {
	const urls = await signImagePaths(
		supabase,
		rows.flatMap((row) => row.entry_images.map((image) => image.path))
	);
	// Explicit fields: rows may carry extra embeds (entry_tags, ranking data) that the page doesn't need.
	return rows.map((row) => ({
		id: row.id,
		slug: row.slug,
		title: row.title,
		type: row.type,
		visibility: row.visibility,
		excerpt: row.excerpt,
		published_at: row.published_at,
		created_at: row.created_at,
		coverUrl: row.entry_images[0] ? (urls[row.entry_images[0].path] ?? null) : null
	}));
}
