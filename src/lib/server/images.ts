import type { SupabaseClient } from '@supabase/supabase-js';
import { IMAGE_WIDTHS, IMAGES_BUCKET, variantPath } from '#lib/images.ts';

// The bucket is private, so every image is served through a short-lived signed URL.
// Signing goes through Storage RLS: a visitor only gets URLs for photos of entries they can see.
const SIGNED_URL_SECONDS = 60 * 60;

// A signed URL is reused while it still has at least this long to live. A fresh signature on
// every visit changes the URL, so neither the browser nor the CDN could cache the photo.
// The margin is longer than any page cache (s-maxage + stale-while-revalidate), so a cached
// page never points at an expired URL.
const MIN_REMAINING_MS = 20 * 60 * 1000;
const MAX_CACHED = 5000;

/** Nominal width given to the original in a `srcset`: uploads are at most 2000 px wide. */
const ORIGINAL_WIDTH = 2000;
/** Width used for `src`, the fallback for browsers that ignore `srcset`. */
const DEFAULT_WIDTH = 960;

interface CachedUrl {
	url: string | null;
	expiresAt: number;
}

// Per server instance. Shared between visitors on purpose: it is only ever asked for paths that
// came out of an RLS-filtered query for the current visitor, and a signed URL works for anyone
// who has it anyway.
const cache = new Map<string, CachedUrl>();

/** Test hook: forget every cached signature. */
export function clearSignedUrlCache() {
	cache.clear();
}

async function signPaths(
	supabase: SupabaseClient,
	paths: string[],
	now = Date.now()
): Promise<Record<string, string>> {
	const missing = [...new Set(paths)].filter((path) => {
		const hit = cache.get(path);
		return !hit || hit.expiresAt - now < MIN_REMAINING_MS;
	});

	if (missing.length > 0) {
		const { data, error } = await supabase.storage
			.from(IMAGES_BUCKET)
			.createSignedUrls(missing, SIGNED_URL_SECONDS);

		if (error) {
			console.error('[images] signing failed', error.message);
		} else {
			if (cache.size + missing.length > MAX_CACHED) {
				for (const [key, value] of cache)
					if (value.expiresAt - now < MIN_REMAINING_MS) cache.delete(key);
				if (cache.size + missing.length > MAX_CACHED) cache.clear();
			}
			const expiresAt = now + SIGNED_URL_SECONDS * 1000;
			for (const item of data) {
				// Files that don't exist (photos uploaded before the smaller copies) are remembered too,
				// so they aren't asked for again on every visit. A path never comes back to life:
				// each upload gets a new UUID.
				if (item.path) cache.set(item.path, { url: item.signedUrl || null, expiresAt });
			}
		}
	}

	const urls: Record<string, string> = {};
	for (const path of paths) {
		const url = cache.get(path)?.url;
		if (url) urls[path] = url;
	}
	return urls;
}

export interface ResponsiveImage {
	/** The full-size original, for links that open the photo. */
	url: string;
	/** A medium copy (or the original when there are no copies) for browsers without `srcset`. */
	src: string;
	/** Every available size, for the `srcset` attribute; empty when there are no copies. */
	srcset: string;
}

/** Puts the signed URLs of a photo and its copies together; null if the original can't be signed. */
export function responsiveImage(
	path: string,
	urls: Record<string, string>
): ResponsiveImage | null {
	const url = urls[path];
	if (!url) return null;

	const variants: { width: number; url: string }[] = [];
	for (const width of IMAGE_WIDTHS) {
		const variantUrl = urls[variantPath(path, width)];
		if (variantUrl) variants.push({ width, url: variantUrl });
	}
	if (variants.length === 0) return { url, src: url, srcset: '' };

	const src = (variants.find((variant) => variant.width >= DEFAULT_WIDTH) ?? variants.at(-1)!).url;
	const srcset = [...variants, { width: ORIGINAL_WIDTH, url }]
		.map((variant) => `${variant.url} ${variant.width}w`)
		.join(', ');
	return { url, src, srcset };
}

/** Signs each photo with its smaller copies, in a single request. Keyed by the photo's path. */
export async function signResponsiveImages(
	supabase: SupabaseClient,
	paths: string[]
): Promise<Record<string, ResponsiveImage>> {
	if (paths.length === 0) return {};

	const urls = await signPaths(
		supabase,
		paths.flatMap((path) => [path, ...IMAGE_WIDTHS.map((width) => variantPath(path, width))])
	);

	const images: Record<string, ResponsiveImage> = {};
	for (const path of paths) {
		const image = responsiveImage(path, urls);
		if (image) images[path] = image;
	}
	return images;
}
