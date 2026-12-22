/**
 * Shared view-transition-name for an entry's cover photo. The home page card and the entry page use the
 * same name, so the browser morphs one into the other when navigating. Names must be unique on a page and
 * a valid CSS identifier (entry ids are UUIDs, which may start with a digit), hence the prefix.
 */
export function coverTransitionName(entryId: string) {
	return `cover-${entryId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

/** View transitions only run where supported and when the visitor hasn't asked for less motion. */
export function canAnimateNavigation() {
	return (
		typeof document !== 'undefined' &&
		'startViewTransition' in document &&
		!matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}
