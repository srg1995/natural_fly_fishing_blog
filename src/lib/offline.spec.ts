import { describe, expect, it } from 'vitest';
import { isOfflineCacheable, isOfflineReadablePath, offlineCacheKey, pagePath } from './offline.ts';

describe('pagePath', () => {
	it('strips the data suffix', () => {
		expect(pagePath('/entries/pardon/__data.json')).toBe('/entries/pardon');
		expect(pagePath('/__data.json')).toBe('/');
		expect(pagePath('/entries/pardon')).toBe('/entries/pardon');
	});
});

describe('isOfflineReadablePath', () => {
	it('allows the home page and entries, with or without data suffix', () => {
		expect(isOfflineReadablePath('/')).toBe(true);
		expect(isOfflineReadablePath('/__data.json')).toBe(true);
		expect(isOfflineReadablePath('/entries/pardon')).toBe(true);
		expect(isOfflineReadablePath('/entries/pardon/__data.json')).toBe(true);
	});

	it('never allows admin, login, account or other pages', () => {
		for (const path of [
			'/admin',
			'/admin/__data.json',
			'/login',
			'/cuenta',
			'/rss.xml',
			'/entries'
		]) {
			expect(isOfflineReadablePath(path)).toBe(false);
		}
	});
});

describe('isOfflineCacheable', () => {
	const ok = { method: 'GET', pathname: '/entries/pardon', signedIn: false, status: 200 };

	it('marks anonymous successful page reads', () => {
		expect(isOfflineCacheable(ok)).toBe(true);
	});

	it('never marks responses for signed-in users', () => {
		expect(isOfflineCacheable({ ...ok, signedIn: true })).toBe(false);
	});

	it('never marks redirects, errors or writes', () => {
		expect(isOfflineCacheable({ ...ok, status: 303 })).toBe(false);
		expect(isOfflineCacheable({ ...ok, status: 404 })).toBe(false);
		expect(isOfflineCacheable({ ...ok, method: 'POST' })).toBe(false);
	});
});

describe('offlineCacheKey', () => {
	it('drops SvelteKit query parameters but keeps the page query', () => {
		expect(
			offlineCacheKey(
				new URL('https://blog.test/__data.json?tipo=campeonato&x-sveltekit-invalidated=01')
			)
		).toBe('https://blog.test/__data.json?tipo=campeonato');
	});
});
