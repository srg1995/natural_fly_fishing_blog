import { describe, expect, it } from 'vitest';
import { buildStats, type StatsRow } from './stats.ts';

const place = { location: 'Tajo', latitude: null, longitude: null, location_approx: true };
const base = { visibility: 'public' as const, training_sessions: null, championships: null };

function day(id: string, date: string, fish: number, species: string[], coords?: [number, number]) {
	return {
		...base,
		id,
		slug: id,
		title: id,
		type: 'pesca_libre',
		free_fishing_days: {
			...place,
			...(coords ? { latitude: coords[0], longitude: coords[1], location_approx: false } : {}),
			fishing_date: date,
			fish_count: fish,
			species
		}
	} satisfies StatsRow;
}

const rows: StatsRow[] = [
	day('a', '2026-05-01', 3, ['Trucha común', 'barbo'], [40.1, -3.2]),
	day('b', '2026-05-20', 2, ['trucha común']),
	day('c', '2026-07-02', 0, []),
	day('d', '2025-04-10', 7, ['black bass']),
	{
		...base,
		id: 'e',
		slug: 'e',
		title: 'e',
		type: 'campeonato',
		free_fishing_days: null,
		championships: {
			...place,
			competition_name: 'Regional',
			event_date: '2026-06-01',
			position: 4,
			participants: 30
		}
	},
	// An entry whose detail row is missing is ignored.
	{ ...base, id: 'f', slug: 'f', title: 'f', type: 'entrenamiento', free_fishing_days: null }
];

describe('buildStats', () => {
	it('summarises one year', () => {
		const stats = buildStats(rows, 2026);
		expect(stats.years).toEqual([2026, 2025]);
		expect(stats.totals).toEqual({ outings: 4, fishingDays: 3, fish: 5, championships: 1 });
		expect(stats.catchesByMonth[4]).toEqual({ label: 'may', fish: 5, days: 2 });
		expect(stats.catchesByMonth[6]).toEqual({ label: 'jul', fish: 0, days: 1 });
		expect(stats.topSpecies).toEqual([
			{ name: 'trucha común', days: 2 },
			{ name: 'barbo', days: 1 }
		]);
		expect(stats.championships).toEqual([
			{ slug: 'e', name: 'Regional', date: '2026-06-01', position: 4, participants: 30 }
		]);
		expect(stats.points).toEqual([
			expect.objectContaining({ slug: 'a', latitude: 40.1, longitude: -3.2, approx: false })
		]);
	});

	it('covers every year with null', () => {
		const stats = buildStats(rows, null);
		expect(stats.totals.fish).toBe(12);
		expect(stats.topSpecies.map((item) => item.name)).toContain('black bass');
	});
});
