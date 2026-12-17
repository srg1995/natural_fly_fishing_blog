import { fail, redirect, type Actions } from '@sveltejs/kit';
import { passwordProblem } from '#lib/server/auth-links.ts';

// Reached from an invitation or recovery link (which opened the session), or by a signed-in user.
export const load = async ({ locals, url }) => {
	if (!locals.user) redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);
	return { email: locals.user.email ?? null };
};

export const actions = {
	default: async ({ request, locals }) => {
		if (!locals.user)
			return fail(401, { message: 'La sesión ha caducado. Vuelve a pedir el enlace.' });

		const form = await request.formData();
		const password = String(form.get('password') ?? '');
		const problem = passwordProblem(password, String(form.get('confirmation') ?? ''));
		if (problem) return fail(400, { message: problem });

		const { error } = await locals.supabase.auth.updateUser({ password });
		if (error) {
			console.error('[password]', error.code, error.message);
			const message =
				error.code === 'same_password'
					? 'La nueva contraseña debe ser distinta de la anterior.'
					: error.code === 'weak_password'
						? 'La contraseña es demasiado débil. Prueba con una más larga.'
						: 'No se ha podido cambiar la contraseña. Inténtalo de nuevo.';
			return fail(400, { message });
		}

		return { done: true };
	}
} satisfies Actions;
