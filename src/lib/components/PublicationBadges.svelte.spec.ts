import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { seriousViolations } from '#lib/testing/axe.ts';
import PublicationBadges from './PublicationBadges.svelte';

// Small text on tinted backgrounds is where contrast fails first: check every badge.
describe('PublicationBadges contrast', () => {
	it.each([
		['draft', 'private'],
		['published', 'private'],
		['published', 'public']
	] as const)('has no serious axe violations for %s + %s', async (status, visibility) => {
		render(PublicationBadges, { entry: { status, visibility } });
		expect(await seriousViolations()).toEqual([]);
	});
});
