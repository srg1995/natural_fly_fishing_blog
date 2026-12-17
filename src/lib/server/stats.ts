// Numbers for /estadisticas, built from the detail rows of the entries the visitor can read.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Entry, EntryType } from '#lib/entries.ts';
import type { MapPoint } from '#lib/location.ts';
import { liveFilter } from '#lib/scheduling.ts';

interface Place {
	location: string | null;
	latitude: number | null;
	longitude: number | null;
	location_approx: boolean;
}

export type StatsRow = Pick<Entry, 'id' | 'slug' | 'title' | 'type' | 'visibility'> & {
	training_sessions: (Place & { session_date: string }) | null;
	championships:
		| (Place & {
				competition_name: string;
				event_date: string;
				position: number | null;
				participants: number | null;
		  })
		| null;
	free_fishing_days:
		(Place & { fishing_date: string; species: string[]; fish_count: number }) | null;
};

const PLACE = 'location, latitude, longitude, location_approx';
const COLUMNS = `id, slug, title, type, visibility,
	training_sessions(session_date, ${PLACE}),
	championships(competition_name, event_date, position, participants, ${PLACE}),
	free_fishing_days(fishing_date, species, fish_count, ${PLACE})`;

const PLACE_TYPES: EntryType[] = ['entrenamiento', 'campeonato', 'pesca_libre'];

/** Published outings the visitor can read (RLS), only public ones without a session, as on the home page. */
export async function listOutings(supabase: SupabaseClient, signedIn: boolean) {
	let query = supabase
		.from('entries')
		.select(COLUMNS)
		.eq('status', 'published')
		// Scheduled entries stay hidden until their date (RLS does it too, except for superadmins).
		.or(liveFilter())
		.in('type', PLACE_TYPES);
	if (!signedIn) query = query.eq('visibility', 'public');
	const { data, error } = await query.overrideTypes<StatsRow[], { merge: false }>();
	if (error) throw new Error(error.message);
	return data;
}

/** Date (YYYY-MM-DD) and place of an outing, whatever its type. */
function outing(row: StatsRow): { date: string; place: Place } | null {
	const detail = row.training_sessions ?? row.championships ?? row.free_fishing_days;
	if (!detail) return null;
	const date =
		'session_date' in detail
			? detail.session_date
			: 'event_date' in detail
				? detail.event_date
				: detail.fishing_date;
	return { date, place: detail };
}

export const MONTHS = [
	'ene',
	'feb',
	'mar',
	'abr',
	'may',
	'jun',
	'jul',
	'ago',
	'sep',
	'oct',
	'nov',
	'dic'
] as const;

const TOP_SPECIES = 8;

/** `year` null means every year. */
export function buildStats(rows: StatsRow[], year: number | null) {
	const outings = rows.flatMap((row) => {
		const found = outing(row);
		return found ? [{ row, ...found }] : [];
	});
	const years = [...new Set(outings.map((item) => Number(item.date.slice(0, 4))))].sort(
		(a, b) => b - a
	);
	const inYear = outings.filter((item) => year === null || item.date.startsWith(`${year}-`));

	const catchesByMonth = MONTHS.map((label) => ({ label, fish: 0, days: 0 }));
	const species = new Map<string, number>();
	let fish = 0;
	for (const { row, date } of inYear) {
		const day = row.free_fishing_days;
		if (!day) continue;
		const month = catchesByMonth[Number(date.slice(5, 7)) - 1];
		month.fish += day.fish_count;
		month.days += 1;
		fish += day.fish_count;
		// Species are case-insensitive in practice: «Trucha común» and «trucha común» are one.
		for (const name of new Set(day.species.map((item) => item.trim().toLowerCase()))) {
			if (name) species.set(name, (species.get(name) ?? 0) + 1);
		}
	}

	const championships = inYear
		.filter((item) => item.row.championships)
		.map(({ row }) => ({
			slug: row.slug,
			name: row.championships!.competition_name,
			date: row.championships!.event_date,
			position: row.championships!.position,
			participants: row.championships!.participants
		}))
		.sort((a, b) => b.date.localeCompare(a.date));

	const points: MapPoint[] = inYear.flatMap(({ row, date, place }) =>
		place.latitude == null || place.longitude == null
			? []
			: [
					{
						slug: row.slug,
						title: row.title,
						type: row.type,
						date,
						location: place.location,
						latitude: place.latitude,
						longitude: place.longitude,
						approx: place.location_approx
					}
				]
	);

	return {
		years,
		totals: {
			outings: inYear.length,
			fishingDays: inYear.filter((item) => item.row.free_fishing_days).length,
			fish,
			championships: championships.length
		},
		catchesByMonth,
		topSpecies: [...species]
			.map(([name, days]) => ({ name, days }))
			.sort((a, b) => b.days - a.days || a.name.localeCompare(b.name, 'es'))
			.slice(0, TOP_SPECIES),
		championships,
		points
	};
}
