import { error } from '@sveltejs/kit';
import { buildStats, listOutings } from '#lib/server/stats.ts';

export const load = async ({ locals, url }) => {
	let rows;
	try {
		// RLS decides which outings each visitor gets; private ones never reach anonymous visitors.
		rows = await listOutings(locals.supabase, Boolean(locals.user));
	} catch (err) {
		error(500, err instanceof Error ? err.message : 'Error leyendo las estadísticas');
	}

	// ?anio=2026 or ?anio=todos; by default, the latest year with outings.
	const all = buildStats(rows, null);
	const param = url.searchParams.get('anio');
	const year =
		param === 'todos'
			? null
			: all.years.includes(Number(param))
				? Number(param)
				: (all.years[0] ?? null);

	return { year, years: all.years, stats: year === null ? all : buildStats(rows, year) };
};
