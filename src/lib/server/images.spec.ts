import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { imageFilePaths, variantPath } from '#lib/images.ts';
import { clearSignedUrlCache, responsiveImage, signResponsiveImages } from './images.ts';

// Fake Storage client: signs every path in `existing` and reports the rest as missing.
function fakeSupabase(existing: Set<string>) {
	const createSignedUrls = vi.fn(async (paths: string[]) => ({
		data: paths.map((path) =>
			existing.has(path)
				? { path, signedUrl: `https://cdn.test/${path}?token=${Math.random()}`, error: null }
				: { path, signedUrl: '', error: 'Either the object does not exist' }
		),
		error: null
	}));
	const supabase = {
		storage: { from: () => ({ createSignedUrls }) }
	} as unknown as SupabaseClient;
	return { supabase, createSignedUrls };
}

describe('variantPath', () => {
	it('replaces the extension with the width', () => {
		expect(variantPath('e1/abc.jpg', 480)).toBe('e1/abc_w480');
	});

	it('lists a photo with all its possible copies', () => {
		expect(imageFilePaths('e1/abc.jpg')).toEqual([
			'e1/abc.jpg',
			'e1/abc_w480',
			'e1/abc_w960',
			'e1/abc_w1600'
		]);
	});
});

describe('responsiveImage', () => {
	it('returns null when the original was not signed', () => {
		expect(responsiveImage('e1/abc.jpg', {})).toBeNull();
	});

	it('falls back to the original when there are no copies (older photos)', () => {
		expect(responsiveImage('e1/abc.jpg', { 'e1/abc.jpg': 'O' })).toEqual({
			url: 'O',
			src: 'O',
			srcset: ''
		});
	});

	it('builds a srcset from the copies plus the original', () => {
		const image = responsiveImage('e1/abc.jpg', {
			'e1/abc.jpg': 'O',
			'e1/abc_w480': 'S',
			'e1/abc_w960': 'M'
		});
		expect(image).toEqual({ url: 'O', src: 'M', srcset: 'S 480w, M 960w, O 2000w' });
	});
});

describe('signResponsiveImages', () => {
	beforeEach(() => clearSignedUrlCache());

	it('signs photos and copies in one request and skips missing ones', async () => {
		const { supabase, createSignedUrls } = fakeSupabase(
			new Set(['e1/a.jpg', 'e1/a_w480', 'e1/a_w960', 'e1/a_w1600', 'e2/old.jpg'])
		);
		const images = await signResponsiveImages(supabase, ['e1/a.jpg', 'e2/old.jpg', 'e3/gone.jpg']);

		expect(createSignedUrls).toHaveBeenCalledTimes(1);
		expect(Object.keys(images)).toEqual(['e1/a.jpg', 'e2/old.jpg']);
		expect(images['e1/a.jpg'].srcset.split(', ')).toHaveLength(4);
		expect(images['e2/old.jpg'].srcset).toBe('');
	});

	it('reuses signed URLs so the photo URLs stay stable between visits', async () => {
		const { supabase, createSignedUrls } = fakeSupabase(new Set(['e1/a.jpg']));
		const first = await signResponsiveImages(supabase, ['e1/a.jpg']);
		const second = await signResponsiveImages(supabase, ['e1/a.jpg']);

		expect(createSignedUrls).toHaveBeenCalledTimes(1);
		expect(second).toEqual(first);
	});

	it('signs again when the cached URL is close to expiring', async () => {
		vi.useFakeTimers();
		try {
			const { supabase, createSignedUrls } = fakeSupabase(new Set(['e1/a.jpg']));
			await signResponsiveImages(supabase, ['e1/a.jpg']);
			vi.advanceTimersByTime(45 * 60 * 1000);
			await signResponsiveImages(supabase, ['e1/a.jpg']);

			expect(createSignedUrls).toHaveBeenCalledTimes(2);
		} finally {
			vi.useRealTimers();
		}
	});

	it('does not ask Storage when there are no photos', async () => {
		const { supabase, createSignedUrls } = fakeSupabase(new Set());
		expect(await signResponsiveImages(supabase, [])).toEqual({});
		expect(createSignedUrls).not.toHaveBeenCalled();
	});
});
