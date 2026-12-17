import { describe, expect, it } from 'vitest';
import { MAX_TAGS, parseTags, tagSlug } from './tags.ts';
import { rankRelated } from './server/tags.ts';

describe('tagSlug', () => {
	it('strips accents and punctuation', () => {
		expect(tagSlug('  Ninfa a la checa ')).toBe('ninfa-a-la-checa');
		expect(tagSlug('Río Tajo')).toBe('rio-tajo');
	});
});

describe('parseTags', () => {
	it('reads comma-separated text and YAML lists', () => {
		expect(parseTags('seca,  Trucha   común ,').tags).toEqual([
			{ slug: 'seca', name: 'seca' },
			{ slug: 'trucha-comun', name: 'Trucha común' }
		]);
		expect(parseTags(['Tajo', 2026]).tags.map((tag) => tag.slug)).toEqual(['tajo', '2026']);
		expect(parseTags(undefined)).toEqual({ tags: [], error: null });
	});

	it('merges names with the same slug, keeping the first spelling', () => {
		expect(parseTags('Río Tajo, rio tajo, RÍO TAJO').tags).toEqual([
			{ slug: 'rio-tajo', name: 'Río Tajo' }
		]);
	});

	it('rejects too many or too long tags', () => {
		const many = Array.from({ length: MAX_TAGS + 1 }, (_, i) => `t${i}`);
		expect(parseTags(many).error).toMatch(/Como mucho/);
		expect(parseTags('x'.repeat(41)).error).toMatch(/caracteres/);
	});
});

describe('rankRelated', () => {
	it('orders by shared tags, then by date, and keeps 3', () => {
		const ranked = rankRelated([
			{ id: 'a', published_at: '2026-01-01', shared: 1 },
			{ id: 'b', published_at: '2026-03-01', shared: 2 },
			{ id: 'c', published_at: '2026-02-01', shared: 1 },
			{ id: 'd', published_at: '2025-01-01', shared: 2 }
		]);
		expect(ranked.map((entry) => entry.id)).toEqual(['b', 'd', 'c']);
	});
});
