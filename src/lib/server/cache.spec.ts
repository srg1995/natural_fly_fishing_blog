import { describe, expect, it } from 'vitest';
import { PUBLIC_MAX_AGE, PUBLIC_STALE, hasSessionCookie, pageCacheHeaders } from './cache.ts';

describe('hasSessionCookie', () => {
	it('detects the Supabase session cookie, whole or split in chunks', () => {
		expect(hasSessionCookie('sb-abcd-auth-token=base64-xyz')).toBe(true);
		expect(
			hasSessionCookie('theme=dark; sb-abcd-auth-token.0=base64-x; sb-abcd-auth-token.1=y')
		).toBe(true);
	});

	it('ignores requests without it', () => {
		expect(hasSessionCookie(null)).toBe(false);
		expect(hasSessionCookie('')).toBe(false);
		expect(hasSessionCookie('theme=dark; _ga=GA1.1')).toBe(false);
		expect(hasSessionCookie('sb-abcd-auth-token-code-verifier=x')).toBe(false);
	});
});

describe('pageCacheHeaders', () => {
	it('never lets the CDN keep a signed-in page (it may show private entries)', () => {
		expect(pageCacheHeaders(true, 'sb-abcd-auth-token=x')['cache-control']).toBe(
			'private, no-store'
		);
	});

	it('does not cache a request with an expired or invalid session cookie', () => {
		expect(pageCacheHeaders(false, 'sb-abcd-auth-token=expired')['cache-control']).toBe(
			'private, no-store'
		);
	});

	it('caches anonymous pages in the CDN only', () => {
		const cacheControl = pageCacheHeaders(false, null)['cache-control'];
		expect(cacheControl).toContain('public');
		expect(cacheControl).toContain(`s-maxage=${PUBLIC_MAX_AGE}`);
		expect(cacheControl).toContain('max-age=0');
	});

	it('keeps cached pages for less time than signed photo URLs last', () => {
		expect(PUBLIC_MAX_AGE + PUBLIC_STALE).toBeLessThan(20 * 60);
	});

	it('varies on the session header, never on Cookie (Vercel would not cache at all)', () => {
		expect(pageCacheHeaders(false, null).vary).toBe('x-nff-sesion');
		expect(pageCacheHeaders(true, null).vary).toBe('x-nff-sesion');
	});
});
