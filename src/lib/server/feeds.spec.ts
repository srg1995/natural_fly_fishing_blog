import { describe, expect, it } from 'vitest';
import { buildRobots, buildRss, buildSitemap, escapeXml, type FeedEntry } from './feeds.ts';

const origin = 'https://example.com';
const entry: FeedEntry = {
	slug: 'ninfa-de-cobre',
	title: 'Ninfa <de> cobre & "CDC"',
	excerpt: 'Una ninfa rápida de montar',
	published_at: '2026-05-01T10:00:00Z',
	updated_at: '2026-05-02T10:00:00Z'
};

describe('escapeXml', () => {
	it('escapes XML special characters', () => {
		expect(escapeXml(`<a href="x">'&'</a>`)).toBe(
			'&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;'
		);
	});
});

describe('buildRss', () => {
	const rss = buildRss(origin, [entry]);

	it('describes the channel', () => {
		expect(rss).toContain('<language>es-ES</language>');
		expect(rss).toContain(`<atom:link href="${origin}/rss.xml"`);
	});

	it('lists each entry with an escaped title, link and date', () => {
		expect(rss).toContain('<title>Ninfa &lt;de&gt; cobre &amp; &quot;CDC&quot;</title>');
		expect(rss).toContain(`<link>${origin}/entradas/ninfa-de-cobre</link>`);
		expect(rss).toContain('<pubDate>Fri, 01 May 2026 10:00:00 GMT</pubDate>');
		expect(rss).toContain('<description>Una ninfa rápida de montar</description>');
	});

	it('omits the description when there is no excerpt', () => {
		expect(buildRss(origin, [{ ...entry, excerpt: null }])).not.toContain('<description>Una');
	});
});

describe('buildSitemap', () => {
	const sitemap = buildSitemap(
		origin,
		['/', '/?tipo=campeonato&x=1'],
		[{ path: '/entradas/ninfa-de-cobre', updated_at: '2026-05-02T23:30:00Z' }]
	);

	it('lists the fixed pages with escaped URLs', () => {
		expect(sitemap).toContain(`<loc>${origin}/</loc>`);
		expect(sitemap).toContain(`<loc>${origin}/?tipo=campeonato&amp;x=1</loc>`);
	});

	it('lists each entry with its last change as YYYY-MM-DD', () => {
		expect(sitemap).toContain(`<loc>${origin}/entradas/ninfa-de-cobre</loc>`);
		expect(sitemap).toContain('<lastmod>2026-05-02</lastmod>');
	});

	it('is a urlset document', () => {
		expect(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
		expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
	});
});

describe('buildRobots', () => {
	it('blocks private areas and points to the sitemap', () => {
		const robots = buildRobots(origin);
		expect(robots).toContain('Disallow: /admin');
		expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`);
	});
});
