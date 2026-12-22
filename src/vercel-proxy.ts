// Vercel routing middleware (configured in vercel.json). It runs before the CDN cache and tags
// each request with whether it carries a session cookie; see src/lib/server/cache.ts.
import { next } from '@vercel/functions';
import { SESSION_HEADER, hasSessionCookie } from './lib/server/cache.ts';

export default function proxy(request: Request): Response {
	const headers = new Headers(request.headers);
	// Always overwritten, so a visitor can't pick the other cache entry by sending it themselves.
	headers.set(SESSION_HEADER, hasSessionCookie(request.headers.get('cookie')) ? '1' : '0');
	return next({ request: { headers } });
}
