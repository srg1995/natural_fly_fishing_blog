import { describe, expect, it } from 'vitest';
import { MAX_QUERY_LENGTH, normalizeQuery, stripAccents, toSearchTerms } from './search.ts';

describe('normalizeQuery', () => {
	it('trims and collapses whitespace', () => {
		expect(normalizeQuery('  ninfa   de\tcobre ')).toBe('ninfa de cobre');
	});

	it('treats empty input as no search', () => {
		expect(normalizeQuery('')).toBeNull();
		expect(normalizeQuery('   ')).toBeNull();
		expect(normalizeQuery(null)).toBeNull();
	});

	it('cuts very long queries', () => {
		expect(normalizeQuery('a'.repeat(500))).toHaveLength(MAX_QUERY_LENGTH);
	});
});

describe('toSearchTerms', () => {
	it('removes accents and lowercases, keeping websearch syntax', () => {
		expect(stripAccents('Pardón año')).toBe('Pardon ano');
		expect(toSearchTerms('"Jornadas en el Tajo" -campeonato')).toBe(
			'"jornadas en el tajo" -campeonato'
		);
	});
});
