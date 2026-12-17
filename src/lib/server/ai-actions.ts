import { fail } from '@sveltejs/kit';
import { ANTHROPIC_API_KEY } from '$app/env/private';
import { ENTRY_TYPES, isEntryType } from '#lib/entries.ts';
import { IMAGES_BUCKET } from '#lib/images.ts';
import { assistantLimiter, suggestAltText, suggestExcerpt } from '#lib/server/ai-assistant.ts';

type ActionEvent = { request: Request; locals: App.Locals };

// Shared by the admin form and the entry page. Both only run for superadmins: /admin through the hooks,
// the entry page through superadminOnly. Checked here too, since they spend money on every call.
function guard(locals: App.Locals) {
	if (locals.role !== 'superadmin' || !locals.user) {
		return fail(403, { suggestionError: 'No tienes permiso.' });
	}
	if (!assistantLimiter.take(locals.user.id)) {
		return fail(429, {
			suggestionError: 'Has pedido muchas sugerencias seguidas. Espera unos minutos.'
		});
	}
	return null;
}

export async function suggestExcerptAction({ request, locals }: ActionEvent) {
	const blocked = guard(locals);
	if (blocked) return blocked;

	const form = await request.formData();
	const title = String(form.get('title') ?? '').trim();
	const type = String(form.get('type') ?? '');
	const body = String(form.get('body') ?? '').trim();
	if (!title && !body) {
		return fail(400, { suggestionError: 'Escribe antes el título o el cuerpo.' });
	}

	const result = await suggestExcerpt(ANTHROPIC_API_KEY, {
		title,
		type: isEntryType(type) ? ENTRY_TYPES[type].label : 'Entrada',
		body
	});
	return result.ok ? { suggestion: result.text } : fail(502, { suggestionError: result.error });
}

export async function suggestAltTextAction({ request, locals }: ActionEvent) {
	const blocked = guard(locals);
	if (blocked) return blocked;

	const imageId = String((await request.formData()).get('imageId') ?? '');
	const { data: image, error } = await locals.supabase
		.from('entry_images')
		.select('path, entries(title)')
		.eq('id', imageId)
		.maybeSingle<{ path: string; entries: { title: string } | null }>();
	if (error) return fail(500, { suggestionError: error.message });
	if (!image) return fail(404, { suggestionError: 'La foto no existe.' });

	// Photos are stored as JPEG by the uploader (see images.ts), at most 2000 px: small enough to send inline.
	const { data: blob, error: downloadError } = await locals.supabase.storage
		.from(IMAGES_BUCKET)
		.download(image.path);
	if (downloadError || !blob) {
		return fail(500, { suggestionError: 'No se ha podido leer la foto.' });
	}
	const base64 = Buffer.from(await blob.arrayBuffer()).toString('base64');
	const mediaType =
		(['image/png', 'image/webp', 'image/gif'] as const).find((t) => t === blob.type) ??
		'image/jpeg';

	const result = await suggestAltText(
		ANTHROPIC_API_KEY,
		{ base64, mediaType },
		image.entries?.title ?? ''
	);
	return result.ok ? { suggestion: result.text } : fail(502, { suggestionError: result.error });
}
