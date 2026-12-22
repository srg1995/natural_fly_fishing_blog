import { describe, expect, it } from 'vitest';
import { cspConfig, cspDirectives, SECURITY_HEADERS } from './security-headers.ts';

describe('cspDirectives', () => {
	const directives = cspDirectives('https://abc.supabase.co');

	it('allows only the app itself, Supabase and the YouTube player', () => {
		expect(directives['default-src']).toEqual(['self']);
		expect(directives['script-src']).toEqual(['self']);
		expect(directives['connect-src']).toEqual(['self', 'https://abc.supabase.co']);
		expect(directives['img-src']).toContain('https://abc.supabase.co');
		expect(directives['frame-src']).toEqual(['https://www.youtube-nocookie.com']);
	});

	it('forbids plugins, framing and foreign form targets', () => {
		expect(directives['object-src']).toEqual(['none']);
		expect(directives['frame-ancestors']).toEqual(['none']);
		expect(directives['form-action']).toEqual(['self']);
		expect(directives['base-uri']).toEqual(['self']);
	});

	it('uses only the origin of the Supabase URL', () => {
		expect(cspDirectives('http://127.0.0.1:54321/rest/v1/')['connect-src']).toEqual([
			'self',
			'http://127.0.0.1:54321'
		]);
	});

	it('leaves Supabase out when the URL is missing or invalid', () => {
		expect(cspDirectives(undefined)['connect-src']).toEqual(['self']);
		expect(cspDirectives('not a url')['connect-src']).toEqual(['self']);
	});

	it('always sends reports somewhere, as report-only mode requires', () => {
		expect(directives['report-uri']).toEqual(['/csp-report']);
	});
});

describe('cspConfig', () => {
	it('uses nonces for rendered pages', () => {
		expect(cspConfig('https://abc.supabase.co').mode).toBe('auto');
	});

	it('puts the policy in exactly one of directives or reportOnly', () => {
		const config = cspConfig('https://abc.supabase.co');
		expect(Boolean(config.directives) !== Boolean(config.reportOnly)).toBe(true);
	});
});

describe('SECURITY_HEADERS', () => {
	it('includes the headers the security scanners look for', () => {
		expect(SECURITY_HEADERS['Strict-Transport-Security']).toMatch(/max-age=\d{8}/);
		expect(SECURITY_HEADERS['X-Content-Type-Options']).toBe('nosniff');
		expect(SECURITY_HEADERS['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
		expect(SECURITY_HEADERS['X-Frame-Options']).toBe('DENY');
	});

	it('turns off camera, microphone and location for every origin', () => {
		const policy = SECURITY_HEADERS['Permissions-Policy'];
		for (const feature of ['camera', 'microphone', 'geolocation']) {
			expect(policy).toContain(`${feature}=()`);
		}
	});
});
