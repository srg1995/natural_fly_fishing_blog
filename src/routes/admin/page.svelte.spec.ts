import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { computeEntryStats, computeUserStats, recentActivity } from '#lib/server/dashboard.ts';
import { seriousViolations } from '#lib/testing/axe.ts';
import { sampleEntry } from '#lib/testing/fixtures.ts';
import Page from './+page.svelte';

vi.mock('$app/state', async () =>
	(await import('#lib/testing/app-state.ts')).fakeAppState('/admin')
);

const entries = [
	sampleEntry(1),
	sampleEntry(2, { status: 'draft', published_at: null }),
	sampleEntry(3, { visibility: 'private' })
];

describe('admin dashboard accessibility', () => {
	it('has no serious axe violations', async () => {
		render(Page, {
			data: {
				entries: computeEntryStats(entries),
				activity: recentActivity(entries),
				images: 12,
				users: computeUserStats([
					{ role: 'reader', total: 8, last_30_days: 2 },
					{ role: 'superadmin', total: 1, last_30_days: 0 }
				]),
				user: { email: 'admin@example.com' },
				isSuperadmin: true
			},
			params: {}
		} as never);
		expect(await seriousViolations()).toEqual([]);
	});
});
