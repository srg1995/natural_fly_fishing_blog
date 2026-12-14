import { buildRss } from '#lib/server/feeds.ts';
import { listPublicEntries } from '#lib/server/public-entries.ts';

export const GET = async ({ locals, url }) => {
	const entries = await listPublicEntries(locals.supabase, 50);
	return new Response(buildRss(url.origin, entries), {
		headers: {
			'Content-Type': 'application/rss+xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600'
		}
	});
};
