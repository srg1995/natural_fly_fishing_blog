import { describe, expect, it } from 'vitest';
import {
	IMAGE_ALT_MAX,
	IMAGE_CAPTION_MAX,
	cleanImageText,
	imageAlt,
	parseImageTexts
} from './image-text.ts';

describe('cleanImageText', () => {
	it('trims and collapses whitespace', () => {
		expect(cleanImageText('  Trucha   común\nen la red ')).toBe('Trucha común en la red');
	});

	it('turns empty or non-string values into null', () => {
		expect(cleanImageText('   ')).toBeNull();
		expect(cleanImageText(null)).toBeNull();
		expect(cleanImageText(undefined)).toBeNull();
		expect(cleanImageText(42)).toBeNull();
	});
});

describe('parseImageTexts', () => {
	it('accepts both fields empty', () => {
		expect(parseImageTexts('', ' ')).toEqual({ ok: true, alt: null, caption: null });
	});

	it('returns the cleaned texts', () => {
		expect(parseImageTexts(' Mosca seca ', 'Atada en casa')).toEqual({
			ok: true,
			alt: 'Mosca seca',
			caption: 'Atada en casa'
		});
	});

	it('accepts texts right at the limit', () => {
		const result = parseImageTexts('a'.repeat(IMAGE_ALT_MAX), 'b'.repeat(IMAGE_CAPTION_MAX));
		expect(result.ok).toBe(true);
	});

	it('rejects an alt text that is too long', () => {
		const result = parseImageTexts('a'.repeat(IMAGE_ALT_MAX + 1), '');
		expect(result).toMatchObject({
			ok: false,
			error: expect.stringContaining('texto alternativo')
		});
	});

	it('rejects a caption that is too long', () => {
		const result = parseImageTexts('', 'b'.repeat(IMAGE_CAPTION_MAX + 1));
		expect(result).toMatchObject({ ok: false, error: expect.stringContaining('pie de foto') });
	});
});

describe('imageAlt', () => {
	it('uses the photo description when there is one', () => {
		expect(imageAlt({ alt: 'Trucha junto al río' }, 'Título')).toBe('Trucha junto al río');
	});

	it('falls back when the description is missing or blank', () => {
		expect(imageAlt({ alt: null }, 'Título')).toBe('Título');
		expect(imageAlt({ alt: '  ' }, '')).toBe('');
		expect(imageAlt({}, '')).toBe('');
	});
});
