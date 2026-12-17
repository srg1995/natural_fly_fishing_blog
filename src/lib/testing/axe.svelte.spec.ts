import { describe, expect, it } from 'vitest';
import { seriousViolations } from './axe.ts';

// Guards the guard: if axe or the styles stopped loading, every page test would pass silently.
describe('seriousViolations', () => {
	it('reports an image without alt text', async () => {
		document.body.innerHTML = '<main><img src="data:," /></main>';
		expect(await seriousViolations()).toEqual([expect.stringContaining('image-alt')]);
	});

	it('reports low contrast text using the app styles', async () => {
		document.body.innerHTML = '<main><p class="bg-white text-stone-300">Texto muy claro</p></main>';
		expect(await seriousViolations()).toEqual([expect.stringContaining('color-contrast')]);
	});

	it('accepts the gray used for secondary text', async () => {
		document.body.innerHTML =
			'<main><p class="bg-white text-stone-500 text-sm">Texto secundario</p></main>';
		expect(await seriousViolations()).toEqual([]);
	});
});
