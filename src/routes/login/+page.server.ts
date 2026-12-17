import { fail, redirect, type Actions } from '@sveltejs/kit';
import { MFA_PATH, parseUserRole, safeRedirectTarget } from '#lib/server/access.ts';

export const actions: Actions = {
	default: async ({ request, url, locals }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim();
		const password = String(form.get('password') ?? '');

		if (!email || !password) {
			return fail(400, { email, message: 'Introduce tu email y contraseña.' });
		}

		const { data, error } = await locals.supabase.auth.signInWithPassword({ email, password });

		if (error) {
			console.error('[login]', error.status, error.code, error.message);
			return fail(400, { email, message: 'Email o contraseña incorrectos.' });
		}

		const target = safeRedirectTarget(url.searchParams.get('redirectTo'));

		// Superadmins go straight on to the second factor; readers are done with the password.
		const { data: profile } = await locals.supabase
			.from('profiles')
			.select('role')
			.eq('id', data.user.id)
			.maybeSingle();
		if (parseUserRole(profile?.role) === 'superadmin') {
			redirect(303, `${MFA_PATH}?redirectTo=${encodeURIComponent(target)}`);
		}

		redirect(303, target);
	}
};
