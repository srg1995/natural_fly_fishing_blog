// Scheduled publication: a published entry whose published_at is still in the future.
// RLS hides it from everyone but superadmins; the listings below also filter it out explicitly,
// so superadmins see the site as readers do (and as defense in depth).

/** PostgREST `or` filter for entries already out: `.or(liveFilter())`. */
export function liveFilter(now = new Date()) {
	return `published_at.is.null,published_at.lte.${now.toISOString()}`;
}

export function isScheduled(
	entry: { status: string; published_at: string | null },
	now = new Date()
) {
	return (
		entry.status === 'published' &&
		entry.published_at !== null &&
		new Date(entry.published_at).getTime() > now.getTime()
	);
}
