import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, homeQuery, pageRange, parsePage } from './home.ts';

describe('homeQuery', () => {
	it('is empty for the plain home page and page 1', () => {
		expect(homeQuery({})).toBe('');
		expect(homeQuery({ pagina: 1 })).toBe('');
	});

	it('combines type, search and page', () => {
		expect(homeQuery({ tipo: 'campeonato', q: 'río tajo', pagina: 3 })).toBe(
			'?tipo=campeonato&q=r%C3%ADo%20tajo&pagina=3'
		);
		expect(homeQuery({ tipo: 'campeonato', pagina: 2 })).toBe('?tipo=campeonato&pagina=2');
	});
});

describe('parsePage', () => {
	it('reads positive integers and falls back to 1', () => {
		expect(parsePage('4')).toBe(4);
		for (const value of [null, '', '0', '-2', '1.5', 'dos', '99999999']) {
			expect(parsePage(value)).toBe(1);
		}
	});
});

describe('pageRange', () => {
	it('maps pages to inclusive row ranges', () => {
		expect(pageRange(1)).toEqual({ from: 0, to: PAGE_SIZE - 1 });
		expect(pageRange(2)).toEqual({ from: PAGE_SIZE, to: 2 * PAGE_SIZE - 1 });
	});
});
