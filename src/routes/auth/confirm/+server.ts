import { redirect } from '@sveltejs/kit';
import { safeRedirectTarget } from '#lib/server/access.ts';
import { isEmailOtpType, SET_PASSWORD_PATH } from '#lib/server/auth-links.ts';

/**
 * Landing page of the links in Supabase's emails (invitation, password recovery). Opens the session
 * (stored in cookies by the server client from hooks) and continues to ?next=.
 * - `token_hash` + `type`: the email templates in supabase/templates; works from any browser.
 * - `code`: PKCE links, only valid in the browser that asked for them.
 */
export const GET = async ({ url, locals }) => {
	const next = safeRedirectTarget(url.searchParams.get('next') ?? SET_PASSWORD_PATH);
	const tokenHash = url.searchParams.get('token_hash');
	const type = url.searchParams.get('type');
	const code = url.searchParams.get('code');

	let failed = true;
	if (tokenHash && isEmailOtpType(type)) {
		const { error } = await locals.supabase.auth.verifyOtp({ token_hash: tokenHash, type });
		if (error) console.error('[auth/confirm]', error.code, error.message);
		failed = Boolean(error);
	} else if (code) {
		const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
		if (error) console.error('[auth/confirm]', error.code, error.message);
		failed = Boolean(error);
	}

	// Expired, already used or tampered links: offer to ask for a new one.
	if (failed) redirect(303, '/login/recuperar?enlace=caducado');
	redirect(303, next);
};
