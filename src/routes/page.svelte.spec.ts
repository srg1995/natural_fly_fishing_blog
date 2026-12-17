import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { seriousViolations } from '#lib/testing/axe.ts';
import { SAMPLE_IMAGE_URL, sampleEntry } from '#lib/testing/fixtures.ts';
import Page from './+page.svelte';

vi.mock('$app/state', async () => (await import('#lib/testing/app-state.ts')).fakeAppState('/'));

const entries = [1, 2, 3].map((n) => ({
	...sampleEntry(n),
	cover: n === 3 ? null : { url: SAMPLE_IMAGE_URL, src: SAMPLE_IMAGE_URL, srcset: '' }
}));

describe('home page accessibility', () => {
	it('has no serious axe violations', async () => {
		render(Page, {
			data: { type: null, entries, user: null, isSuperadmin: false },
			params: {}
		} as never);
		expect(await seriousViolations()).toEqual([]);
	});

	it('has no serious axe violations when filtered and empty', async () => {
		render(Page, {
			data: { type: 'campeonato', entries: [], user: { email: 'a@b.c' }, isSuperadmin: false },
			params: {}
		} as never);
		expect(await seriousViolations()).toEqual([]);
	});
});
