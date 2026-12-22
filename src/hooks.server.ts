import { createServerClient } from '@supabase/ssr';
import { redirect } from '@sveltejs/kit';
import { sequence, type Handle } from '@sveltejs/kit/hooks';
import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';
import {
	canWriteEntryPage,
	MFA_PATH,
	parseAssuranceLevel,
	parseUserRole,
	routeAccess,
	safeRedirectTarget
} from '#lib/server/access.ts';
import { SECURITY_HEADERS } from '#lib/security-headers.ts';

// Pages, endpoints and error pages all go through here. The CSP itself is added by SvelteKit
// (csp option in vite.config.ts), with a nonce per page.
const securityHeaders: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
		if (!response.headers.has(name)) response.headers.set(name, value);
	}
	return response;
};

const supabase: Handle = async ({ event, resolve }) => {
	event.locals.supabase = createServerClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
		cookies: {
			getAll: () => event.cookies.getAll(),
			setAll: (cookiesToSet) => {
				for (const { name, value, options } of cookiesToSet) {
					event.cookies.set(name, value, { ...options, path: '/' });
				}
			}
		}
	});

	// getSession() alone reads the cookie without verifying it; getUser() validates the JWT with Supabase Auth.
	event.locals.safeGetSession = async () => {
		const {
			data: { session }
		} = await event.locals.supabase.auth.getSession();
		if (!session) return { session: null, user: null };

		const {
			data: { user },
			error
		} = await event.locals.supabase.auth.getUser();
		if (error) return { session: null, user: null };

		return { session, user };
	};

	return resolve(event, {
		filterSerializedResponseHeaders: (name) =>
			name === 'content-range' || name === 'x-supabase-api-version'
	});
};

// Reading is open: which entries each visitor sees is decided by RLS (public / private / draft).
// Only /admin needs a session here: a superadmin one, with the second factor verified (aal2).
const authGuard: Handle = async ({ event, resolve }) => {
	const { session, user } = await event.locals.safeGetSession();
	event.locals.session = session;
	event.locals.user = user;
	event.locals.role = null;
	event.locals.aal = null;

	if (user) {
		const { data: profile, error: profileError } = await event.locals.supabase
			.from('profiles')
			.select('role')
			.eq('id', user.id)
			.maybeSingle();
		// A failed read or a missing profile leaves the user as a reader: errors never grant permissions.
		if (profileError) console.error('[roles]', profileError.code, profileError.message);
		event.locals.role = parseUserRole(profile?.role);

		// Read from the access token that getUser() has just validated; no extra request.
		const { data: aal } = await event.locals.supabase.auth.mfa.getAuthenticatorAssuranceLevel();
		event.locals.aal = parseAssuranceLevel(aal?.currentLevel);
	}

	const { pathname, search } = event.url;

	if (user && pathname === '/login') {
		redirect(303, safeRedirectTarget(event.url.searchParams.get('redirectTo')));
	}

	// Covers both page loads and form actions under /admin. RLS enforces the same rule in the database.
	const access = routeAccess(pathname, Boolean(user), event.locals.role, event.locals.aal);
	if (access === 'login') {
		redirect(303, `/login?redirectTo=${encodeURIComponent(pathname + search)}`);
	}
	// A superadmin with the password alone: ask for the TOTP code (or set it up) first.
	if (access === 'mfa') {
		redirect(303, `${MFA_PATH}?redirectTo=${encodeURIComponent(pathname + search)}`);
	}
	if (access === 'forbidden') {
		redirect(303, '/');
	}

	// Entry pages are open to read, but their form actions (POST) are for superadmins with MFA only.
	// Rejected here before any action runs; each action and RLS check it again.
	if (!canWriteEntryPage(event.request.method, pathname, event.locals)) {
		return new Response('No tienes permiso', { status: 403 });
	}

	return resolve(event);
};

export const handle = sequence(securityHeaders, supabase, authGuard);
