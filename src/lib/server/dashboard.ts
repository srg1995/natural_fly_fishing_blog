import { ENTRY_TYPE_KEYS, type Entry, type EntryType, type UserRole } from '#lib/entries.ts';
import { isScheduled } from '#lib/scheduling.ts';

export type DashboardEntry = Pick<
	Entry,
	| 'id'
	| 'slug'
	| 'title'
	| 'type'
	| 'status'
	| 'visibility'
	| 'published_at'
	| 'created_at'
	| 'updated_at'
>;

export interface UserStatsRow {
	role: UserRole;
	total: number;
	last_30_days: number;
}

export interface EntryStats {
	total: number;
	published: number;
	drafts: number;
	public: number;
	private: number;
	createdLast30Days: number;
	publishedLast30Days: number;
	/** Published with a future date: hidden from readers until then (counted in `published` too). */
	scheduled: number;
	byType: Record<EntryType, number>;
}

export interface UserStats {
	total: number;
	readers: number;
	superadmins: number;
	newLast30Days: number;
}

export type ActivityKind = 'created' | 'published' | 'updated';

export interface ActivityItem {
	entry: DashboardEntry;
	kind: ActivityKind;
	at: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const isRecent = (date: string | null, now: Date, days = 30) =>
	date !== null && now.getTime() - new Date(date).getTime() <= days * DAY_MS;

export function computeEntryStats(entries: DashboardEntry[], now = new Date()): EntryStats {
	const byType = Object.fromEntries(ENTRY_TYPE_KEYS.map((key) => [key, 0])) as Record<
		EntryType,
		number
	>;
	const stats: EntryStats = {
		total: entries.length,
		published: 0,
		drafts: 0,
		public: 0,
		private: 0,
		createdLast30Days: 0,
		publishedLast30Days: 0,
		scheduled: 0,
		byType
	};

	for (const entry of entries) {
		byType[entry.type] += 1;
		if (entry.status === 'draft') {
			stats.drafts += 1;
		} else {
			stats.published += 1;
			// Visibility only matters once an entry is published.
			stats[entry.visibility] += 1;
			if (isScheduled(entry, now)) stats.scheduled += 1;
			else if (isRecent(entry.published_at, now)) stats.publishedLast30Days += 1;
		}
		if (isRecent(entry.created_at, now)) stats.createdLast30Days += 1;
	}

	return stats;
}

export function computeUserStats(rows: UserStatsRow[]): UserStats {
	const stats: UserStats = { total: 0, readers: 0, superadmins: 0, newLast30Days: 0 };
	for (const row of rows) {
		// PostgREST may serialize bigint as a string.
		const total = Number(row.total);
		stats.total += total;
		stats.newLast30Days += Number(row.last_30_days);
		if (row.role === 'superadmin') stats.superadmins += total;
		else stats.readers += total;
	}
	return stats;
}

/**
 * Latest thing that happened to each entry, newest first.
 * There is no audit log, so this is inferred from created_at / published_at / updated_at.
 */
export function recentActivity(
	entries: DashboardEntry[],
	limit = 6,
	now = new Date()
): ActivityItem[] {
	// Saving a row a few seconds after inserting it (e.g. the detail table) shouldn't count as an edit.
	const SAME_MOMENT_MS = 60 * 1000;
	const time = (date: string) => new Date(date).getTime();

	return entries
		.map((entry): ActivityItem => {
			const updated = time(entry.updated_at);
			const published = entry.published_at ? time(entry.published_at) : null;

			// A scheduled publication hasn't happened yet: it isn't activity.
			if (
				published !== null &&
				published <= now.getTime() &&
				updated - published <= SAME_MOMENT_MS
			) {
				return { entry, kind: 'published', at: entry.published_at! };
			}
			if (updated - time(entry.created_at) <= SAME_MOMENT_MS) {
				return { entry, kind: 'created', at: entry.created_at };
			}
			return { entry, kind: 'updated', at: entry.updated_at };
		})
		.sort((a, b) => time(b.at) - time(a.at))
		.slice(0, limit);
}
