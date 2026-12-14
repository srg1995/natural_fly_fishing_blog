import { buildRobots } from '#lib/server/feeds.ts';

// Served from a route (not static/) so the sitemap URL uses the deployment's own origin.
export const GET = ({ url }) =>
	new Response(buildRobots(url.origin), {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' }
	});
