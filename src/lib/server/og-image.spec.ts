import { describe, expect, it } from 'vitest';
import {
	OG_HEIGHT,
	OG_WIDTH,
	ogMarkup,
	photoDataUrl,
	renderOgImage,
	titleFontSize
} from './og-image.ts';

const pngSize = (png: Uint8Array) => {
	const view = new DataView(png.buffer, png.byteOffset);
	return { width: view.getUint32(16), height: view.getUint32(20) };
};

describe('ogMarkup', () => {
	it('shows the title, the type label and the site name', () => {
		const text = JSON.stringify(
			ogMarkup({ title: 'Ninfa de faisán', type: 'montaje_moscas', photo: null })
		);
		expect(text).toContain('Ninfa de faisán');
		expect(text).toContain('Montaje de moscas');
		expect(text).toContain('Natural Fly Fishing');
		expect(text).not.toContain('"img"');
	});

	it('puts the cover photo behind the text when there is one', () => {
		const text = JSON.stringify(
			ogMarkup({ title: 'x', type: 'pesca_libre', photo: 'data:image/jpeg;base64,AAAA' })
		);
		expect(text).toContain('"img"');
		expect(text).toContain('data:image/jpeg;base64,AAAA');
	});

	it('shrinks long titles', () => {
		expect(titleFontSize('Corto')).toBeGreaterThan(titleFontSize('x'.repeat(50)));
		expect(titleFontSize('x'.repeat(50))).toBeGreaterThan(titleFontSize('x'.repeat(90)));
	});
});

describe('renderOgImage', () => {
	it('renders a 1200×630 PNG', async () => {
		const png = await renderOgImage({
			title: '¿Por qué pican más al atardecer? Crónica en el Tormes',
			type: 'pesca_libre',
			photo: null
		});
		expect([...png.slice(1, 4)].map((c) => String.fromCharCode(c)).join('')).toBe('PNG');
		expect(pngSize(png)).toEqual({ width: OG_WIDTH, height: OG_HEIGHT });
	});
});

describe('photoDataUrl', () => {
	const respond = (body: string, type: string, status = 200) =>
		(async () => new Response(body, { status, headers: { 'content-type': type } })) as typeof fetch;

	it('embeds JPEG photos', async () => {
		expect(await photoDataUrl('https://x.test/a.jpg', respond('hi', 'image/jpeg'))).toBe(
			'data:image/jpeg;base64,aGk='
		);
	});

	it('gives up on errors and formats satori cannot draw', async () => {
		expect(await photoDataUrl('u', respond('', 'image/jpeg', 404))).toBeNull();
		expect(await photoDataUrl('u', respond('x', 'image/webp'))).toBeNull();
		const failing = (async () => {
			throw new Error('offline');
		}) as typeof fetch;
		expect(await photoDataUrl('u', failing)).toBeNull();
	});
});
