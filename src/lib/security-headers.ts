// Security headers for every response. Kept free of SvelteKit imports: vite.config.ts reads the CSP
// at build time, and hooks.server.ts adds the other headers at runtime.

import type { sveltekit } from '@sveltejs/kit/vite';

type CspOptions = NonNullable<NonNullable<Parameters<typeof sveltekit>[0]>['csp']>;
type Directives = NonNullable<CspOptions['directives']>;
type Source = NonNullable<Directives['img-src']>[number];

/** Where the browser sends CSP violation reports (see src/routes/csp-report/+server.ts). */
export const CSP_REPORT_PATH = '/csp-report';

/**
 * While true the CSP is only reported (Content-Security-Policy-Report-Only), never enforced.
 * Flip it to false once the Vercel preview has run for a while with no reports in the logs.
 */
export const CSP_REPORT_ONLY = true;

/** Origin of the YouTube player used for entry videos (see src/lib/youtube.ts). */
export const YOUTUBE_EMBED_ORIGIN = 'https://www.youtube-nocookie.com';

/**
 * Content-Security-Policy directives, in SvelteKit's format (keywords without quotes).
 * SvelteKit adds a per-request nonce to script-src for the scripts it renders inline.
 *
 * - Supabase: the browser uploads photos straight to Storage (connect-src) and shows them
 *   through signed Storage URLs (img-src).
 * - blob: and data: in img-src cover photo previews before upload and inline SVG/data images.
 * - style-src keeps 'unsafe-inline': Svelte writes style attributes and transitions at runtime,
 *   which nonces cannot cover. Scripts, the real XSS risk, stay locked to 'self' plus the nonce.
 */
export function cspDirectives(supabaseUrl: string | undefined): Directives {
	const supabase = supabaseOrigin(supabaseUrl);

	return {
		'default-src': ['self'],
		'script-src': ['self'],
		'style-src': ['self', 'unsafe-inline'],
		'img-src': ['self', 'data:', 'blob:', ...supabase],
		'font-src': ['self'],
		'connect-src': ['self', ...supabase],
		'frame-src': [YOUTUBE_EMBED_ORIGIN],
		'manifest-src': ['self'],
		'worker-src': ['self'],
		'object-src': ['none'],
		'base-uri': ['self'],
		'form-action': ['self'],
		'frame-ancestors': ['none'],
		'report-uri': [CSP_REPORT_PATH]
	};
}

// A missing or invalid URL is left out here: src/env.ts already stops the app with a clear error.
function supabaseOrigin(url: string | undefined): Source[] {
	if (!url || !URL.canParse(url)) return [];
	return [new URL(url).origin as Source];
}

/** SvelteKit `csp` option: report-only or enforced depending on CSP_REPORT_ONLY. */
export function cspConfig(supabaseUrl: string | undefined): CspOptions {
	const directives = cspDirectives(supabaseUrl);
	return CSP_REPORT_ONLY ? { mode: 'auto', reportOnly: directives } : { mode: 'auto', directives };
}

/**
 * Only the YouTube player may use the features it needs (fullscreen, encrypted media, picture in
 * picture…); everything else, camera and location included, is off for every origin.
 */
const PERMISSIONS_POLICY = [
	'accelerometer=(self "https://www.youtube-nocookie.com")',
	'autoplay=(self "https://www.youtube-nocookie.com")',
	'camera=()',
	'clipboard-write=(self "https://www.youtube-nocookie.com")',
	'display-capture=()',
	'encrypted-media=(self "https://www.youtube-nocookie.com")',
	'fullscreen=(self "https://www.youtube-nocookie.com")',
	'geolocation=()',
	'gyroscope=(self "https://www.youtube-nocookie.com")',
	'magnetometer=()',
	'microphone=()',
	'midi=()',
	'payment=()',
	'picture-in-picture=(self "https://www.youtube-nocookie.com")',
	'publickey-credentials-get=()',
	'usb=()',
	'browsing-topics=()'
].join(', ');

/**
 * Headers added to every response in hooks.server.ts.
 * X-Frame-Options repeats frame-ancestors 'none' for older browsers, and because frame-ancestors
 * has no effect while the CSP is report-only.
 */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
	'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': PERMISSIONS_POLICY,
	'Cross-Origin-Opener-Policy': 'same-origin'
};
