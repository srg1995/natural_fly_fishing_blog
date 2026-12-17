import type { SupabaseClient } from '@supabase/supabase-js';
import { IMAGE_ALT_MAX, cleanImageText } from '#lib/image-text.ts';

export const IMAGES_BUCKET = 'entry-images';

// Photos are shrunk in the browser before upload: keeps Storage (1 GB on the free plan) and egress small.
const MAX_SIDE = 2000;
const JPEG_QUALITY = 0.82;
const VARIANT_QUALITY = 0.78;

/**
 * Widths of the smaller copies stored next to each photo, so pages can offer a `srcset` instead of
 * always sending the 2000 px original. Generated at upload time because Supabase's own image
 * transformations need the Pro plan.
 */
export const IMAGE_WIDTHS = [480, 960, 1600] as const;

/**
 * Path of a photo's copy at `width`: `<entry_id>/<uuid>.jpg` → `<entry_id>/<uuid>_w480`.
 * No extension on purpose: it is WebP where the browser can encode it (not every Safari can)
 * and JPEG otherwise, and Storage serves it with the Content-Type it was uploaded with.
 */
export function variantPath(path: string, width: number): string {
	return `${path.replace(/\.[^./]+$/, '')}_w${width}`;
}

/** The photo plus the copies that may exist for it: everything to delete along with it. */
export function imageFilePaths(path: string): string[] {
	return [path, ...IMAGE_WIDTHS.map((width) => variantPath(path, width))];
}

export interface EntryImage {
	id: string;
	path: string;
	position: number;
	alt: string | null;
	caption: string | null;
}

/** A photo picked in the browser, with the description typed for it (empty means none). */
export interface PhotoUpload {
	file: File;
	alt?: string;
}

function encode(bitmap: ImageBitmap, width: number, type: string, quality: number): Promise<Blob> {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = Math.round((bitmap.height * width) / bitmap.width);
	const context = canvas.getContext('2d')!;
	context.imageSmoothingQuality = 'high';
	context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error('No se pudo convertir la imagen'))),
			type,
			quality
		)
	);
}

/**
 * Re-encodes a photo (which also drops EXIF/GPS data): a JPEG of at most MAX_SIDE px on the
 * longest side, plus a smaller copy for each IMAGE_WIDTHS narrower than it.
 */
async function resizeImage(file: File): Promise<{ original: Blob; variants: [number, Blob][] }> {
	const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
	try {
		const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
		const width = Math.round(bitmap.width * scale);
		const original = await encode(bitmap, width, 'image/jpeg', JPEG_QUALITY);

		const variants: [number, Blob][] = [];
		for (const variantWidth of IMAGE_WIDTHS.filter((w) => w < width)) {
			let blob = await encode(bitmap, variantWidth, 'image/webp', VARIANT_QUALITY);
			// Browsers that can't encode WebP silently return PNG, which would be larger than JPEG.
			if (blob.type !== 'image/webp') {
				blob = await encode(bitmap, variantWidth, 'image/jpeg', JPEG_QUALITY);
			}
			variants.push([variantWidth, blob]);
		}
		return { original, variants };
	} finally {
		bitmap.close();
	}
}

/**
 * Uploads photos for an entry straight to Storage and records them in entry_images, after `startPosition`.
 * Stops at the first failure and removes what it had already uploaded. RLS restricts all of it to superadmins.
 */
export async function uploadEntryImages(
	supabase: SupabaseClient,
	entryId: string,
	selected: PhotoUpload[],
	startPosition: number,
	onProgress?: (done: number, total: number) => void
): Promise<{ error: string | null }> {
	// Every file written (photos and their copies), to clean up on failure; `photos` are the originals.
	const uploaded: string[] = [];
	const photos: string[] = [];

	const undo = async () => {
		if (uploaded.length) await supabase.storage.from(IMAGES_BUCKET).remove(uploaded);
	};

	for (const [i, { file }] of selected.entries()) {
		onProgress?.(i, selected.length);

		let resized: Awaited<ReturnType<typeof resizeImage>>;
		try {
			resized = await resizeImage(file);
		} catch {
			await undo();
			return {
				error: `No se pudo leer «${file.name}». Usa JPG, PNG o WebP (HEIC solo funciona en Safari).`
			};
		}

		const path = `${entryId}/${crypto.randomUUID()}.jpg`;
		const toUpload: [string, Blob][] = [
			[path, resized.original],
			...resized.variants.map(([width, blob]): [string, Blob] => [variantPath(path, width), blob])
		];
		for (const [filePath, blob] of toUpload) {
			const { error } = await supabase.storage
				.from(IMAGES_BUCKET)
				.upload(filePath, blob, { contentType: blob.type, cacheControl: '31536000' });

			if (error) {
				await undo();
				return { error: `Error subiendo «${file.name}»: ${error.message}` };
			}
			uploaded.push(filePath);
		}
		photos.push(path);
	}

	const { error } = await supabase.from('entry_images').insert(
		photos.map((path, i) => ({
			entry_id: entryId,
			path,
			position: startPosition + i,
			alt: cleanImageText(selected[i].alt)?.slice(0, IMAGE_ALT_MAX) ?? null
		}))
	);
	if (error) {
		await undo();
		return { error: `Error guardando las fotos: ${error.message}` };
	}

	onProgress?.(selected.length, selected.length);
	return { error: null };
}
