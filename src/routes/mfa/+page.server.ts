import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { MFA_PATH, safeRedirectTarget } from '#lib/server/access.ts';
import { parseTotpCode, totpFriendlyName } from '#lib/server/mfa.ts';

// Only superadmins need a second factor; readers keep signing in with the password alone.
export const load: PageServerLoad = async ({ locals, url }) => {
	const target = safeRedirectTarget(url.searchParams.get('redirectTo'));

	if (!locals.user) {
		redirect(303, `/login?redirectTo=${encodeURIComponent(MFA_PATH + url.search)}`);
	}
	if (locals.role !== 'superadmin') redirect(303, '/');
	if (locals.aal === 'aal2') redirect(303, target);

	const { data, error } = await locals.supabase.auth.mfa.listFactors();
	if (error) {
		console.error('[mfa]', error.code, error.message);
		return { factorId: null, loadError: true };
	}

	// listFactors().totp only holds verified factors: with one, ask for its code; without, set one up.
	return { factorId: data.totp[0]?.id ?? null, loadError: false };
};

export const actions = {
	// First time only: creates a TOTP factor and returns its QR code. It stays unverified (and unused)
	// until a code from the app is checked with `verificar`.
	alta: async ({ locals }) => {
		if (locals.role !== 'superadmin') return fail(403, { message: 'No tienes permiso' });

		const { data: factors, error: listError } = await locals.supabase.auth.mfa.listFactors();
		if (listError) return fail(500, { message: 'No se pudo consultar el doble factor.' });

		// With a verified factor, adding another one would let a stolen password replace the real one.
		if (factors.totp.length > 0) {
			return fail(400, { message: 'Ya tienes un doble factor configurado. Introduce su código.' });
		}

		// Leftovers from set-ups that were never finished.
		for (const factor of factors.all) {
			if (factor.factor_type === 'totp' && factor.status === 'unverified') {
				await locals.supabase.auth.mfa.unenroll({ factorId: factor.id });
			}
		}

		const { data, error } = await locals.supabase.auth.mfa.enroll({
			factorType: 'totp',
			friendlyName: totpFriendlyName()
		});
		if (error || !data) {
			console.error('[mfa] enroll', error?.code, error?.message);
			return fail(500, { message: 'No se pudo empezar la configuración. Inténtalo de nuevo.' });
		}

		return {
			enrollment: { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret }
		};
	},

	// Checks a code from the authenticator app. On success the session is upgraded to aal2.
	verificar: async ({ request, locals, url }) => {
		if (locals.role !== 'superadmin') return fail(403, { message: 'No tienes permiso' });

		const form = await request.formData();
		const factorId = String(form.get('factorId') ?? '');
		const code = parseTotpCode(form.get('code'));
		if (!code) return fail(400, { factorId, message: 'El código tiene 6 cifras.' });

		// Only one of this user's own TOTP factors, verified or just enrolled.
		const { data: factors } = await locals.supabase.auth.mfa.listFactors();
		const factor = factors?.all.find((f) => f.id === factorId && f.factor_type === 'totp');
		if (!factor) return fail(400, { factorId, message: 'Vuelve a cargar la página.' });

		const { error } = await locals.supabase.auth.mfa.challengeAndVerify({ factorId, code });
		if (error) {
			console.error('[mfa] verify', error.status, error.code);
			return fail(400, {
				factorId,
				message: 'Código incorrecto o caducado. Prueba con el siguiente.'
			});
		}

		redirect(303, safeRedirectTarget(url.searchParams.get('redirectTo')));
	}
} satisfies Actions;
