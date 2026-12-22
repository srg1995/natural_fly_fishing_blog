// CDN caching of public pages. Vercel's CDN leaves cookies out of its cache key and refuses to
// cache anything with `Vary: Cookie`, so a cached anonymous page would also be served to
// signed-in visitors. The routing middleware (src/vercel-proxy.ts) runs before the cache and
// sets SESSION_HEADER from the cookies; pages answer with `Vary: SESSION_HEADER`, which gives
// the CDN two bounded cache entries: one per session state.
//
// Signed-in responses are never cached (`private, no-store`) whatever the middleware does, so a
// private entry can't end up in the CDN even if the header were missing.

/** Request header set by the middleware: '1' with a Supabase session cookie, '0' without. */
export const SESSION_HEADER = 'x-nff-sesion';

/** Seconds the CDN serves a public page without asking the server. */
export const PUBLIC_MAX_AGE = 600;
/** Extra seconds it may serve a stale copy while it fetches a fresh one in the background. */
export const PUBLIC_STALE = 300;

// Supabase SSR stores the session in `sb-<project-ref>-auth-token`, split into `.0`, `.1`…
// when it doesn't fit in one cookie.
const SESSION_COOKIE = /(?:^|;)\s*sb-[^=;]+-auth-token(?:\.\d+)?=/;

/** Whether a Cookie header carries a Supabase session (not validated: just routing). */
export function hasSessionCookie(cookieHeader: string | null): boolean {
	return Boolean(cookieHeader && SESSION_COOKIE.test(cookieHeader));
}

/**
 * Cache headers for a page that anonymous visitors all see the same way. Only a request with no
 * user and no session cookie is cached: an expired or invalid cookie still puts the request in
 * the signed-in cache entry (the middleware only looks at the cookie), which must stay empty.
 * The total lifetime (s-maxage + stale) stays well under what signed photo URLs last, so a
 * cached page never points at an expired photo.
 */
export function pageCacheHeaders(
	signedIn: boolean,
	cookieHeader: string | null
): Record<string, string> {
	const cacheable = !signedIn && !hasSessionCookie(cookieHeader);
	return {
		'cache-control': cacheable
			? `public, max-age=0, s-maxage=${PUBLIC_MAX_AGE}, stale-while-revalidate=${PUBLIC_STALE}`
			: 'private, no-store',
		vary: SESSION_HEADER
	};
}
