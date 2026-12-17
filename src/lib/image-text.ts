// Alt text and captions for entry photos. Shared by the uploader (browser) and the entry page action (server).

export const IMAGE_ALT_MAX = 250;
export const IMAGE_CAPTION_MAX = 300;

/** Trims and collapses whitespace; an empty value means "no text" (null). */
export function cleanImageText(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const text = value.replace(/\s+/g, ' ').trim();
	return text || null;
}

export type ImageTextResult =
	{ ok: true; alt: string | null; caption: string | null } | { ok: false; error: string };

/** Validates the alt text and caption of one photo, as typed in a form. */
export function parseImageTexts(alt: unknown, caption: unknown): ImageTextResult {
	const cleanAlt = cleanImageText(alt);
	const cleanCaption = cleanImageText(caption);
	if (cleanAlt && cleanAlt.length > IMAGE_ALT_MAX) {
		return {
			ok: false,
			error: `El texto alternativo no puede pasar de ${IMAGE_ALT_MAX} caracteres`
		};
	}
	if (cleanCaption && cleanCaption.length > IMAGE_CAPTION_MAX) {
		return { ok: false, error: `El pie de foto no puede pasar de ${IMAGE_CAPTION_MAX} caracteres` };
	}
	return { ok: true, alt: cleanAlt, caption: cleanCaption };
}

/**
 * The alt attribute for a photo: its own description when it has one, otherwise `fallback`
 * (what the page did before photos had alt text: the entry title for the first photo, "" for the rest).
 */
export function imageAlt(image: { alt?: string | null }, fallback: string): string {
	return cleanImageText(image.alt) ?? fallback;
}
