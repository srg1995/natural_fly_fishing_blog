// Offline reading (service worker in src/service-worker). Shared by the server, which marks which
// responses may be stored, and by the service worker, which only stores responses carrying that mark.

/** Response header set by hooks.server.ts on pages that are safe to keep on the device. */
export const OFFLINE_CACHE_HEADER = 'x-offline-cache';
export const OFFLINE_CACHE_PUBLIC = 'public';

/** Page shown when there is no connection and the page wasn't saved. Prerendered, without session. */
export const OFFLINE_PAGE = '/sin-conexion';

const DATA_SUFFIX = '/__data.json';

/** Pathname of the page a request is for, without SvelteKit's `__data.json` suffix. */
export function pagePath(pathname: string) {
	if (!pathname.endsWith(DATA_SUFFIX)) return pathname;
	return pathname.slice(0, -DATA_SUFFIX.length) || '/';
}

/** Only the home page and entry pages are kept for offline reading (never admin, login, account…). */
export function isOfflineReadablePath(pathname: string) {
	const page = pagePath(pathname);
	return page === '/' || /^\/entries\/[^/]+\/?$/.test(page);
}

/**
 * Whether the server may mark a response as storable: only for visitors without a session, so the
 * page can only show public, published entries (RLS plus the anonymous filters in the loads).
 * A redirect (e.g. a private entry sending to /login) or an error is never stored.
 */
export function isOfflineCacheable(input: {
	method: string;
	pathname: string;
	signedIn: boolean;
	status: number;
}) {
	return (
		input.method === 'GET' &&
		!input.signedIn &&
		input.status === 200 &&
		isOfflineReadablePath(input.pathname)
	);
}

/**
 * Cache key for a request: SvelteKit adds `x-sveltekit-*` query parameters to data requests that
 * change between navigations; the page is the same, so they are dropped.
 */
export function offlineCacheKey(url: URL) {
	const key = new URL(url);
	for (const name of [...key.searchParams.keys()]) {
		if (name.startsWith('x-sveltekit-')) key.searchParams.delete(name);
	}
	key.hash = '';
	return key.href;
}
