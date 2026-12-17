import { error } from '@sveltejs/kit';
import type { EntryType } from '#lib/entries.ts';
import { IMAGES_BUCKET } from '#lib/images.ts';
import { photoDataUrl, renderOgImage } from '#lib/server/og-image.ts';

interface OgEntry {
	title: string;
	type: EntryType;
	entry_images: { path: string }[];
}

// Share image of a public entry. Social networks fetch it without a session, and it is the same
// for everyone, so it is filtered explicitly (not only through RLS: a signed-in visitor would
// also reach private entries) and cached in the CDN. The page links it with ?v=<updated_at>,
// so an edited title gets a new URL.
export const GET = async ({ params, locals, fetch }) => {
	const { data: entry, error: err } = await locals.supabase
		.from('entries')
		.select('title, type, entry_images(path)')
		.eq('slug', params.slug)
		.eq('status', 'published')
		.eq('visibility', 'public')
		.order('position', { referencedTable: 'entry_images' })
		.limit(1, { referencedTable: 'entry_images' })
		.maybeSingle<OgEntry>();

	if (err) error(500, err.message);
	if (!entry) error(404, 'Entrada no encontrada');

	let photo: string | null = null;
	const cover = entry.entry_images[0]?.path;
	if (cover) {
		const { data } = await locals.supabase.storage.from(IMAGES_BUCKET).createSignedUrl(cover, 60);
		if (data?.signedUrl) photo = await photoDataUrl(data.signedUrl, fetch);
	}

	const png = await renderOgImage({ title: entry.title, type: entry.type, photo });
	return new Response(png as BodyInit, {
		headers: {
			'content-type': 'image/png',
			// The photo is embedded, not linked, so the image never expires on its own.
			'cache-control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
		}
	});
};
