import { fail, type Actions } from '@sveltejs/kit';

// Unsubscribe link from the new-entry emails. Works without a session: the token in the link is enough.
// The page asks for a click instead of unsubscribing on GET, so link scanners in mail servers can't do it.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const load = ({ url }) => ({
	validToken: UUID.test(url.searchParams.get('token') ?? '')
});

export const actions = {
	default: async ({ url, locals }) => {
		const token = url.searchParams.get('token') ?? '';
		if (!UUID.test(token)) return fail(400, { done: false, message: 'El enlace no es válido.' });

		const { error } = await locals.supabase.rpc('unsubscribe_new_entry_emails', { p_token: token });
		if (error) {
			console.error('[avisos/baja]', error.code, error.message);
			return fail(500, { done: false, message: 'No se ha podido completar. Inténtalo más tarde.' });
		}
		// Same answer whether or not the token existed: it doesn't reveal anything about other users.
		return { done: true, message: null };
	}
} satisfies Actions;
