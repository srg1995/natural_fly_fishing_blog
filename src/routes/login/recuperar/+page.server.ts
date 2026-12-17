import { fail, type Actions } from '@sveltejs/kit';
import { confirmUrl, normalizeEmail } from '#lib/server/auth-links.ts';

export const load = ({ url }) => ({
	// Set by /auth/confirm when a link was expired or already used.
	expiredLink: url.searchParams.get('enlace') === 'caducado'
});

export const actions = {
	default: async ({ request, locals, url }) => {
		const email = normalizeEmail((await request.formData()).get('email'));
		if (!email) return fail(400, { message: 'Escribe un email válido.' });

		const { error } = await locals.supabase.auth.resetPasswordForEmail(email, {
			redirectTo: confirmUrl(url.origin)
		});
		// Logged, never shown: the answer must be the same whether the email has an account or not.
		if (error) console.error('[recover]', error.code, error.message);

		return { sent: true };
	}
} satisfies Actions;
