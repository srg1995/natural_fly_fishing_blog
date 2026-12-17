// Tags group entries across types (a river, a species, a technique). Stored in tags / entry_tags.

export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 40;

export interface Tag {
	slug: string;
	name: string;
}

/** URL-safe slug of a tag name: «Ninfa a la checa» → ninfa-a-la-checa. */
export function tagSlug(name: string) {
	return name
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

/**
 * Tags from the form ("a, b") or the Markdown frontmatter ([a, b]). Names are trimmed and their
 * spaces collapsed; two names with the same slug are the same tag, and the first spelling wins.
 */
export function parseTags(value: unknown): { tags: Tag[]; error: string | null } {
	const items = Array.isArray(value)
		? value
		: typeof value === 'string'
			? value.split(',')
			: value == null
				? []
				: [value];

	const tags: Tag[] = [];
	let error: string | null = null;
	for (const item of items) {
		if (item == null) continue;
		const name = String(item).replace(/\s+/g, ' ').trim();
		const slug = tagSlug(name);
		if (!slug) continue;
		if (name.length > MAX_TAG_LENGTH) {
			error = `Cada etiqueta puede tener como mucho ${MAX_TAG_LENGTH} caracteres`;
			continue;
		}
		if (!tags.some((tag) => tag.slug === slug)) tags.push({ slug, name });
	}
	if (tags.length > MAX_TAGS) error = `Como mucho ${MAX_TAGS} etiquetas`;
	return { tags, error };
}
