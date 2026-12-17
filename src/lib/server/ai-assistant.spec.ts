import { describe, expect, it } from 'vitest';
import { RateLimiter, cleanSuggestion, excerptPrompt } from './ai-assistant.ts';

describe('cleanSuggestion', () => {
	it('collapses whitespace and strips wrapping quotes', () => {
		expect(cleanSuggestion('  «Una seca\n\nsencilla»  ', 100)).toBe('Una seca sencilla');
		expect(cleanSuggestion('"Hola"', 100)).toBe('Hola');
	});

	it('cuts long text at a word boundary', () => {
		const text = 'una dos tres cuatro cinco seis siete ocho nueve diez';
		const clean = cleanSuggestion(text, 20);
		expect(clean.length).toBeLessThanOrEqual(20);
		expect(clean).toBe('una dos tres cuatro…');
	});
});

describe('excerptPrompt', () => {
	it('includes the title and type and caps the body', () => {
		const prompt = excerptPrompt({
			title: 'Pardón',
			type: 'Montaje de moscas',
			body: 'x'.repeat(20000)
		});
		expect(prompt).toContain('Título: Pardón');
		expect(prompt).toContain('Tipo: Montaje de moscas');
		expect(prompt.length).toBeLessThan(9000);
	});

	it('says when there is no body yet', () => {
		expect(excerptPrompt({ title: 'T', type: 'X', body: '' })).toContain('(sin cuerpo todavía)');
	});
});

describe('RateLimiter', () => {
	it('allows up to max hits per window and per key', () => {
		const limiter = new RateLimiter(2, 1000);
		expect(limiter.take('a', 0)).toBe(true);
		expect(limiter.take('a', 10)).toBe(true);
		expect(limiter.take('a', 20)).toBe(false);
		expect(limiter.take('b', 20)).toBe(true);
		expect(limiter.take('a', 1005)).toBe(true);
	});
});
