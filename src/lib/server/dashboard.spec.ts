import { describe, expect, it } from 'vitest';
import {
	computeEntryStats,
	computeUserStats,
	recentActivity,
	type DashboardEntry
} from './dashboard.ts';

const now = new Date('2026-12-14T12:00:00Z');

function entry(overrides: Partial<DashboardEntry>): DashboardEntry {
	return {
		id: overrides.slug ?? 'id',
		slug: 'slug',
		title: 'Título',
		type: 'pesca_libre',
		status: 'draft',
		visibility: 'public',
		published_at: null,
		created_at: '2026-12-01T10:00:00Z',
		updated_at: '2026-12-01T10:00:00Z',
		...overrides
	};
}

describe('computeEntryStats', () => {
	it('counts status, visibility, type and recent entries', () => {
		const stats = computeEntryStats(
			[
				entry({ slug: 'a', status: 'draft', visibility: 'private' }),
				entry({
					slug: 'b',
					status: 'published',
					visibility: 'public',
					type: 'campeonato',
					published_at: '2026-12-10T10:00:00Z'
				}),
				entry({
					slug: 'c',
					status: 'published',
					visibility: 'private',
					type: 'campeonato',
					created_at: '2026-01-01T10:00:00Z',
					published_at: '2026-01-02T10:00:00Z'
				}),
				entry({
					slug: 'd',
					status: 'published',
					visibility: 'public',
					type: 'montaje_moscas',
					published_at: '2026-12-24T00:00:00Z'
				})
			],
			now
		);

		expect(stats).toMatchObject({
			total: 4,
			published: 3,
			drafts: 1,
			public: 2,
			private: 1,
			createdLast30Days: 3,
			publishedLast30Days: 1,
			scheduled: 1
		});
		expect(stats.byType).toEqual({
			montaje_moscas: 1,
			entrenamiento: 0,
			campeonato: 2,
			pesca_libre: 1
		});
	});

	it('ignores the visibility of drafts', () => {
		const stats = computeEntryStats([entry({ status: 'draft', visibility: 'public' })], now);
		expect(stats.public).toBe(0);
		expect(stats.private).toBe(0);
	});
});

describe('computeUserStats', () => {
	it('adds up roles, including bigint counts serialized as strings', () => {
		expect(
			computeUserStats([
				{ role: 'reader', total: '5' as unknown as number, last_30_days: 2 },
				{ role: 'superadmin', total: 1, last_30_days: 0 }
			])
		).toEqual({ total: 6, readers: 5, superadmins: 1, newLast30Days: 2 });
	});

	it('returns zeros when there are no rows', () => {
		expect(computeUserStats([])).toEqual({
			total: 0,
			readers: 0,
			superadmins: 0,
			newLast30Days: 0
		});
	});
});

describe('recentActivity', () => {
	it('infers what happened last and sorts newest first', () => {
		const items = recentActivity([
			entry({
				slug: 'created',
				created_at: '2026-12-01T10:00:00Z',
				updated_at: '2026-12-01T10:00:05Z'
			}),
			entry({
				slug: 'published',
				status: 'published',
				published_at: '2026-12-05T10:00:00Z',
				updated_at: '2026-12-05T10:00:00Z'
			}),
			entry({
				slug: 'updated',
				status: 'published',
				published_at: '2026-12-02T10:00:00Z',
				updated_at: '2026-12-08T10:00:00Z'
			})
		]);

		expect(items.map((item) => [item.entry.slug, item.kind])).toEqual([
			['updated', 'updated'],
			['published', 'published'],
			['created', 'created']
		]);
	});

	it('respects the limit', () => {
		const entries = Array.from({ length: 10 }, (_, i) => entry({ slug: `e${i}` }));
		expect(recentActivity(entries, 3)).toHaveLength(3);
	});
});

describe('recentActivity with scheduled entries', () => {
	it('does not report a future publication as activity', () => {
		const [item] = recentActivity(
			[
				entry({
					status: 'published',
					created_at: '2026-12-10T10:00:00Z',
					updated_at: '2026-12-10T10:00:00Z',
					published_at: '2026-12-24T00:00:00Z'
				})
			],
			6,
			now
		);
		expect(item.kind).toBe('created');
	});
});
