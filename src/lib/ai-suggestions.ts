import { deserialize } from '$app/forms';

/**
 * Calls a form action that returns `{ suggestion }` or fails with `{ suggestionError }`, without going
 * through use:enhance: the page's `form` prop (and the fields the author is editing) stays untouched.
 */
export async function requestSuggestion(
	action: string,
	data: FormData
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
	try {
		const response = await fetch(action, {
			method: 'POST',
			body: data,
			headers: { 'x-sveltekit-action': 'true' }
		});
		const result = deserialize(await response.text());
		if (result.type === 'success' && typeof result.data?.suggestion === 'string') {
			return { ok: true, text: result.data.suggestion };
		}
		if (result.type === 'failure' && typeof result.data?.suggestionError === 'string') {
			return { ok: false, error: result.data.suggestionError };
		}
		return { ok: false, error: 'No se ha podido obtener la sugerencia.' };
	} catch {
		return { ok: false, error: 'No se ha podido contactar con el servidor.' };
	}
}
