// RSS feed, sitemap and robots.txt. They only list public, published entries:
// search engines and feed readers have no session.

import { SITE_DESCRIPTION, SITE_TITLE } from '#lib/seo.ts';

export interface FeedEntry {
	slug: string;
	title: string;
	excerpt: string | null;
	published_at: string | null;
	updated_at: string;
}

export interface SitemapEntry {
	/** Entry path, already built with resolve(). */
	path: string;
	updated_at: string;
}

/** Paths kept out of search engines (also marked noindex in their pages). */
export const DISALLOWED_PATHS = ['/admin', '/login', '/logout', '/cuenta', '/avisos'];

export function escapeXml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

const entryUrl = (origin: string, slug: string) => `${origin}/entries/${encodeURIComponent(slug)}`;

export function buildRss(origin: string, entries: FeedEntry[]): string {
	const items = entries.map((entry) => {
		const url = entryUrl(origin, entry.slug);
		const date = new Date(entry.published_at ?? entry.updated_at).toUTCString();
		return [
			'\t\t<item>',
			`\t\t\t<title>${escapeXml(entry.title)}</title>`,
			`\t\t\t<link>${escapeXml(url)}</link>`,
			`\t\t\t<guid isPermaLink="true">${escapeXml(url)}</guid>`,
			`\t\t\t<pubDate>${date}</pubDate>`,
			entry.excerpt ? `\t\t\t<description>${escapeXml(entry.excerpt)}</description>` : null,
			'\t\t</item>'
		]
			.filter((line) => line !== null)
			.join('\n');
	});

	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
		'\t<channel>',
		`\t\t<title>${escapeXml(SITE_TITLE)}</title>`,
		`\t\t<link>${escapeXml(origin)}/</link>`,
		`\t\t<description>${escapeXml(SITE_DESCRIPTION)}</description>`,
		'\t\t<language>es-ES</language>',
		`\t\t<atom:link href="${escapeXml(origin)}/rss.xml" rel="self" type="application/rss+xml" />`,
		...items,
		'\t</channel>',
		'</rss>',
		''
	].join('\n');
}

/**
 * Sitemap with the fixed pages we want indexed (home page and type filters; no login or admin)
 * and one URL per entry, with its last change as YYYY-MM-DD.
 */
export function buildSitemap(origin: string, pages: string[], entries: SitemapEntry[]): string {
	const pageUrls = pages.map(
		(path) => `
	<url>
		<loc>${escapeXml(origin + path)}</loc>
	</url>`
	);

	const entryUrls = entries.map(
		(entry) => `
	<url>
		<loc>${escapeXml(origin + entry.path)}</loc>
		<lastmod>${new Date(entry.updated_at).toISOString().slice(0, 10)}</lastmod>
	</url>`
	);

	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...pageUrls, ...entryUrls].join('')}
</urlset>
`;
}

export function buildRobots(origin: string): string {
	return [
		'User-agent: *',
		...DISALLOWED_PATHS.map((path) => `Disallow: ${path}`),
		'',
		`Sitemap: ${origin}/sitemap.xml`,
		''
	].join('\n');
}
