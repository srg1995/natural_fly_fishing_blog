import { describe, expect, it } from 'vitest';
import { COMMENT_MAX_LENGTH, isRateLimitError, parseComment } from './comments.ts';

describe('parseComment', () => {
	it('accepts a name and a body, trimmed', () => {
		expect(parseComment({ author_name: '  Bea ', body: ' ¿Qué anzuelo usas? ' })).toEqual({
			ok: true,
			value: { author_name: 'Bea', body: '¿Qué anzuelo usas?' }
		});
	});

	it('keeps line breaks but collapses long runs of blank lines', () => {
		const parsed = parseComment({ author_name: 'Bea', body: 'uno\r\n\r\n\r\n\r\ndos\nTres' });
		expect(parsed.ok && parsed.value.body).toBe('uno\n\ndos\nTres');
	});

	it('keeps markup as plain text', () => {
		const parsed = parseComment({ author_name: 'Bea', body: '<script>alert(1)</script>' });
		expect(parsed.ok && parsed.value.body).toBe('<script>alert(1)</script>');
	});

	it('requires both fields', () => {
		expect(parseComment({ author_name: ' ', body: '' })).toEqual({
			ok: false,
			errors: { author_name: 'Escribe tu nombre.', body: 'Escribe tu comentario.' }
		});
	});

	it('limits the length', () => {
		const parsed = parseComment({
			author_name: 'x'.repeat(61),
			body: 'x'.repeat(COMMENT_MAX_LENGTH + 1)
		});
		expect(parsed.ok).toBe(false);
		expect(!parsed.ok && Object.keys(parsed.errors)).toEqual(['author_name', 'body']);
	});
});

describe('isRateLimitError', () => {
	it('recognises the trigger message', () => {
		expect(isRateLimitError({ message: 'comment_rate_limit' })).toBe(true);
		expect(isRateLimitError({ message: 'other' })).toBe(false);
		expect(isRateLimitError(null)).toBe(false);
	});
});
