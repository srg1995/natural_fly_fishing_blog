import { describe, expect, it } from 'vitest';
import { ENTRY_TYPE_KEYS } from '#lib/entries.ts';
import {
	DESCRIPTION_MAX_LENGTH,
	SITE_DESCRIPTION,
	TYPE_DESCRIPTIONS,
	breadcrumbData,
	howToData,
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
		const url = 'https://example.com/entries/ninfa';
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

describe('structuredData image', () => {
	const article = {
		title: 'Ninfa',
		description: 'Una ninfa',
		url: 'https://example.com/entries/ninfa',
		publishedTime: null,
		modifiedTime: null
	};

	it('includes the public share image of the entry', () => {
		const image = 'https://example.com/entries/ninfa/og.png?v=1';
		expect(structuredData(article.url, { ...article, image })).toMatchObject({ image });
	});

	it('leaves it out when there is none', () => {
		expect(structuredData(article.url, article)).not.toHaveProperty('image');
	});
});

describe('breadcrumbData', () => {
	it('numbers the trail from the home page', () => {
		expect(
			breadcrumbData([
				{ name: 'Inicio', url: 'https://example.com/' },
				{ name: 'Montaje de moscas', url: 'https://example.com/?tipo=montaje_moscas' },
				{ name: 'Ninfa', url: 'https://example.com/entries/ninfa' }
			])
		).toEqual({
			'@context': 'https://schema.org',
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://example.com/' },
				{
					'@type': 'ListItem',
					position: 2,
					name: 'Montaje de moscas',
					item: 'https://example.com/?tipo=montaje_moscas'
				},
				{
					'@type': 'ListItem',
					position: 3,
					name: 'Ninfa',
					item: 'https://example.com/entries/ninfa'
				}
			]
		});
	});
});

describe('howToData', () => {
	const base = {
		name: 'Ninfa de faisán',
		description: 'Cómo montarla',
		url: 'https://example.com/entries/ninfa'
	};

	it('lists the materials as supplies and the numbered steps', () => {
		expect(
			howToData({
				...base,
				image: 'https://example.com/entries/ninfa/og.png',
				supplies: ['hilo 8/0', ' cobre ', ''],
				steps: ['Fija el hilo', 'Ata la cola']
			})
		).toMatchObject({
			'@type': 'HowTo',
			name: 'Ninfa de faisán',
			image: 'https://example.com/entries/ninfa/og.png',
			supply: [
				{ '@type': 'HowToSupply', name: 'hilo 8/0' },
				{ '@type': 'HowToSupply', name: 'cobre' }
			],
			step: [
				{ '@type': 'HowToStep', position: 1, text: 'Fija el hilo' },
				{ '@type': 'HowToStep', position: 2, text: 'Ata la cola' }
			]
		});
	});

	it('works with materials only', () => {
		const data = howToData({ ...base, supplies: ['CDC'], steps: [] });
		expect(data).toHaveProperty('supply');
		expect(data).not.toHaveProperty('step');
	});

	it('is skipped when there is nothing to describe', () => {
		expect(howToData({ ...base, supplies: [], steps: [] })).toBeNull();
	});
});

describe('jsonLdScript', () => {
	it('cannot be closed early by entry text', () => {
		const script = jsonLdScript({ headline: '</script><script>alert(1)</script>' });
		expect(script.match(/<\/script>/g)).toHaveLength(1);
		expect(script).toContain('\\u003c/script>');
	});
});
