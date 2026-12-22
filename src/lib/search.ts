// Full-text search on the home page (?q=). The database indexes unaccented text (see the entry_search migration).

/** Longest query we pass to Postgres; longer input is cut, not rejected. */
export const MAX_QUERY_LENGTH = 100;

/** Removes accents (á → a, ñ → n): the index is built without them, so the query must match. */
export function stripAccents(value: string) {
	return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** What the visitor typed, cleaned to show in the search box: trimmed, single spaces, at most MAX_QUERY_LENGTH. */
export function normalizeQuery(value: string | null | undefined): string | null {
	const query = (value ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_LENGTH).trim();
	return query === '' ? null : query;
}

/** The query as sent to websearch_to_tsquery: normalized and without accents. */
export function toSearchTerms(query: string) {
	return stripAccents(query).toLowerCase();
}
