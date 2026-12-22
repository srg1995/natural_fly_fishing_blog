import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { self } from '$app/service-worker';
import {
	OFFLINE_CACHE_HEADER,
	OFFLINE_CACHE_PUBLIC,
	OFFLINE_PAGE,
	isOfflineReadablePath,
	offlineCacheKey
} from '../lib/offline.ts';

// Offline reading. Two caches:
// - APP: the build files, the static files and the offline page, replaced on every deploy.
// - PAGES: public pages the visitor has read (home and entries), kept across deploys.
// Pages are stored only when the server marks the response as public (see isOfflineCacheable):
// never with a session, never a private entry, never admin or login.

const APP_CACHE = `app-${version}`;
const PAGES_CACHE = 'pages-v1';
/** Keep at most this many saved pages (HTML and data); the oldest go first. */
const MAX_PAGES = 60;

// Manifest paths are relative to the app's base path, which is where this worker is served from.
const toPathname = (path: string) => new URL(path, self.location.href).pathname;

// A Set: cache.addAll() rejects the whole install if the same URL appears twice.
const appFileSet = new Set(
	[
		...immutable.map((file) => file.path),
		...assets.map((file) => file.path),
		...prerendered.map((file) => file.path),
		// Rendered by the server like any page (it can't be prerendered: app.html carries a CSP nonce).
		OFFLINE_PAGE,
		`${OFFLINE_PAGE.slice(1)}/__data.json`
	].map(toPathname)
);
const appFiles = [...appFileSet];

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(APP_CACHE)
			.then((cache) => cache.addAll(appFiles))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key.startsWith('app-') && key !== APP_CACHE)
						.map((key) => caches.delete(key))
				)
			)
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	// Supabase, YouTube and other origins are left to the network (signed photo URLs expire anyway).
	if (url.origin !== self.location.origin) return;

	if (appFileSet.has(url.pathname)) {
		event.respondWith(fromCacheFirst(request));
		return;
	}

	if (isOfflineReadablePath(url.pathname)) {
		event.respondWith(networkFirst(event, url));
		return;
	}

	// Anything else (admin, login, account…) goes to the network; without connection, a page
	// navigation gets the offline page instead of the browser's error.
	if (request.mode === 'navigate') {
		event.respondWith(fetch(request).catch(() => offlineRedirect()));
	}
});

async function fromCacheFirst(request: Request) {
	// ignoreSearch: SvelteKit adds query parameters to the offline page's __data.json request.
	// ignoreVary: module scripts are requested with an Origin header that the precache request lacked.
	const cached = await caches.match(request, {
		cacheName: APP_CACHE,
		ignoreSearch: true,
		ignoreVary: true
	});
	return cached ?? fetch(request);
}

const DATA_SUFFIX = '/__data.json';

async function networkFirst(event: FetchEvent, url: URL) {
	const key = offlineCacheKey(url);
	const isData = url.pathname.endsWith(DATA_SUFFIX);

	try {
		const response = await fetch(event.request);
		if (isStorable(response)) {
			const cache = await caches.open(PAGES_CACHE);
			await cache.put(key, response.clone());
			await trim(cache);
			// A full page load doesn't fetch __data.json and a client-side navigation doesn't fetch the
			// HTML, but offline either can be asked for: save the missing one too, once.
			event.waitUntil(saveCounterpart(cache, url, isData));
		}
		return response;
	} catch {
		const cached = await caches.match(key, { cacheName: PAGES_CACHE, ignoreVary: true });
		if (cached) return cached;
		// A client-side navigation asks for __data.json: answer with a SvelteKit redirect so the
		// router shows the offline page instead of an error.
		if (isData) {
			return new Response(JSON.stringify({ type: 'redirect', location: OFFLINE_PAGE }) + '\n', {
				headers: { 'content-type': 'application/json' }
			});
		}
		return offlineRedirect();
	}
}

function isStorable(response: Response) {
	return (
		response.ok &&
		response.type === 'basic' &&
		!response.redirected &&
		response.headers.get(OFFLINE_CACHE_HEADER) === OFFLINE_CACHE_PUBLIC
	);
}

async function saveCounterpart(cache: Cache, url: URL, isData: boolean) {
	const other = new URL(url);
	other.pathname = isData
		? other.pathname.slice(0, -DATA_SUFFIX.length) || '/'
		: other.pathname.replace(/\/$/, '') + DATA_SUFFIX;
	const key = offlineCacheKey(other);
	if (await cache.match(key)) return;
	try {
		const response = await fetch(other);
		// Same rule as above: the server only marks it public for visitors without a session.
		if (isStorable(response)) await cache.put(key, response);
	} catch {
		// Best effort.
	}
}

/**
 * The offline page is cached with asset paths relative to its own URL, so it is shown through a
 * redirect to /sin-conexion rather than under the URL that failed.
 */
function offlineRedirect() {
	return Response.redirect(new URL(OFFLINE_PAGE, self.location.href).href, 302);
}

/** Drops the oldest saved pages beyond MAX_PAGES (cache keys keep insertion order). */
async function trim(cache: Cache) {
	const keys = await cache.keys();
	for (const key of keys.slice(0, Math.max(0, keys.length - MAX_PAGES))) {
		await cache.delete(key);
	}
}
