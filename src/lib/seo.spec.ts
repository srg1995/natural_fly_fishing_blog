import { describe, expect, it } from 'vitest';
import { ENTRY_TYPE_KEYS } from '#lib/entries.ts';
import {
	DESCRIPTION_MAX_LENGTH,
	SITE_DESCRIPTION,
	TYPE_DESCRIPTIONS,
	jsonLdScript,
	metaDescription,
	structuredData
} from './seo.ts';

describe('SITE_DESCRIPTION', () => {
	it('fits in a search result snippet', () => {
		expect(SITE_DESCRIPTION.length).toBeGreaterThanOrEqual(120);
		expect(SITE_DESCRIPTION.length).toBeLessThanOrEqual(DESCRIPTION_MAX_LENGTH);
	});

	it('mentions the blog topics', () => {
		for (const keyword of ['pesca a mosca', 'montaje de moscas', 'campeonatos', 'truchas']) {
			expect(SITE_DESCRIPTION).toContain(keyword);
		}
	});
});

describe('TYPE_DESCRIPTIONS', () => {
	it.each(ENTRY_TYPE_KEYS)('describes %s within the snippet length', (type) => {
		expect(TYPE_DESCRIPTIONS[type].length).toBeGreaterThanOrEqual(120);
		expect(TYPE_DESCRIPTIONS[type].length).toBeLessThanOrEqual(DESCRIPTION_MAX_LENGTH);
	});
});

describe('metaDescription', () => {
	it('falls back to the site description', () => {
		expect(metaDescription(null)).toBe(SITE_DESCRIPTION);
		expect(metaDescription('   ')).toBe(SITE_DESCRIPTION);
	});

	it('collapses whitespace in short text', () => {
		expect(metaDescription('  Una ninfa\n de  cobre ')).toBe('Una ninfa de cobre');
	});

	it('cuts long text at a word boundary', () => {
		const long = 'palabra '.repeat(40);
		const result = metaDescription(long);
		expect(result.length).toBeLessThanOrEqual(DESCRIPTION_MAX_LENGTH);
		expect(result.endsWith('palabra…')).toBe(true);
	});
});

describe('structuredData', () => {
	it('describes the blog on listing pages', () => {
		expect(structuredData('https://example.com/?tipo=campeonato')).toMatchObject({
			'@type': 'WebSite',
			url: 'https://example.com/',
			inLanguage: 'es-ES'
		});
	});

	it('describes an entry as a BlogPosting', () => {
		const url = 'https://example.com/entradas/ninfa';
		expect(
			structuredData(url, {
				title: 'Ninfa',
				description: 'Una ninfa',
				url,
				publishedTime: '2026-05-01T10:00:00Z',
				modifiedTime: null
			})
		).toMatchObject({
			'@type': 'BlogPosting',
			headline: 'Ninfa',
			mainEntityOfPage: url,
			datePublished: '2026-05-01T10:00:00Z'
		});
	});
});

describe('jsonLdScript', () => {
	it('cannot be closed early by entry text', () => {
		const script = jsonLdScript({ headline: '</script><script>alert(1)</script>' });
		expect(script.match(/<\/script>/g)).toHaveLength(1);
		expect(script).toContain('\\u003c/script>');
	});
});
