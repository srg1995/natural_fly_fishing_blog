import type { SupabaseClient } from '@supabase/supabase-js';
import { error } from '@sveltejs/kit';
import type { FeedEntry } from './feeds.ts';
import { liveFilter } from '#lib/scheduling.ts';

/**
 * Public, published entries for the RSS feed and the sitemap, newest first.
 * Filtered explicitly (not only through RLS) because a signed-in visitor would also get
 * private entries, and these files are meant for anyone.
 */
export async function listPublicEntries(supabase: SupabaseClient, limit?: number) {
	let query = supabase
		.from('entries')
		.select('slug, title, excerpt, published_at, updated_at')
		.eq('status', 'published')
		// Scheduled entries stay hidden until their date (RLS does it too, except for superadmins).
		.or(liveFilter())
		.eq('visibility', 'public')
		.order('published_at', { ascending: false });
	if (limit) query = query.limit(limit);

	const { data, error: err } = await query.overrideTypes<FeedEntry[], { merge: false }>();
	if (err) error(500, err.message);
	return data;
}
