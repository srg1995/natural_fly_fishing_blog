import { error } from '@sveltejs/kit';
import {
	computeEntryStats,
	computeUserStats,
	recentActivity,
	type DashboardEntry,
	type UserStatsRow
} from '#lib/server/dashboard.ts';

// /admin is restricted to superadmins in hooks.server.ts; RLS applies the same rule to every query here.
export const load = async ({ locals }) => {
	const [entriesResult, imagesResult, usersResult] = await Promise.all([
		locals.supabase
			.from('entries')
			.select('id, slug, title, type, status, visibility, published_at, created_at, updated_at')
			.overrideTypes<DashboardEntry[], { merge: false }>(),
		locals.supabase.from('entry_images').select('id', { count: 'exact', head: true }),
		locals.supabase.rpc('admin_user_stats')
	]);

	if (entriesResult.error) error(500, entriesResult.error.message);
	const entries = entriesResult.data;

	return {
		entries: computeEntryStats(entries),
		activity: recentActivity(entries),
		images: imagesResult.error ? null : (imagesResult.count ?? 0),
		// null when the admin_user_stats migration hasn't been applied yet: the page says so instead of failing.
		users: usersResult.error ? null : computeUserStats((usersResult.data ?? []) as UserStatsRow[])
	};
};
