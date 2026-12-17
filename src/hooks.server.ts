import { createServerClient } from '@supabase/ssr';
import { redirect } from '@sveltejs/kit';
import { sequence, type Handle } from '@sveltejs/kit/hooks';
import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';
import {
	canWriteEntryPage,
	parseUserRole,
	routeAccess,
	safeRedirectTarget
} from '#lib/server/access.ts';
import { OFFLINE_CACHE_HEADER, OFFLINE_CACHE_PUBLIC, isOfflineCacheable } from '#lib/offline.ts';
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
// Only /admin needs a session here, and a superadmin one.
const authGuard: Handle = async ({ event, resolve }) => {
	const { session, user } = await event.locals.safeGetSession();
	event.locals.session = session;
	event.locals.user = user;
	event.locals.role = null;

	if (user) {
		const { data: profile, error: profileError } = await event.locals.supabase
			.from('profiles')
			.select('role')
			.eq('id', user.id)
			.maybeSingle();
		// A failed read or a missing profile leaves the user as a reader: errors never grant permissions.
		if (profileError) console.error('[roles]', profileError.code, profileError.message);
		event.locals.role = parseUserRole(profile?.role);
	}

	// url.search is read only when needed: prerendered pages (the offline page) can't access it.
	const { pathname } = event.url;

	if (user && pathname === '/login') {
		redirect(303, safeRedirectTarget(event.url.searchParams.get('redirectTo')));
	}

	// Covers both page loads and form actions under /admin. RLS enforces the same rule in the database.
	const access = routeAccess(pathname, Boolean(user), event.locals.role);
	if (access === 'login') {
		redirect(303, `/login?redirectTo=${encodeURIComponent(pathname + event.url.search)}`);
	}
	if (access === 'forbidden') {
		redirect(303, '/');
	}

	// Entry pages are open to read, but their form actions (POST) are for superadmins only.
	// Rejected here before any action runs; each action and RLS check it again.
	if (!canWriteEntryPage(event.request.method, pathname, event.locals.role)) {
		return new Response('No tienes permiso', { status: 403 });
	}

	const response = await resolve(event);

	// Tells the service worker which pages it may keep for offline reading: only what an anonymous
	// visitor sees (public, published entries). Never set with a session. See src/lib/offline.ts.
	if (
		isOfflineCacheable({
			method: event.request.method,
			pathname,
			signedIn: Boolean(user),
			status: response.status
		})
	) {
		response.headers.set(OFFLINE_CACHE_HEADER, OFFLINE_CACHE_PUBLIC);
	}

	return response;
};

export const handle = sequence(securityHeaders, supabase, authGuard);
