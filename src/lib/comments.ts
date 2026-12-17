// Reader comments. Plain text only: they are rendered as text nodes, never as HTML.
// The same limits are enforced by check constraints in the comments table.

export const COMMENT_MAX_LENGTH = 2000;
export const AUTHOR_NAME_MAX_LENGTH = 60;
/** Must match comments_rate_limit() in the migration. */
export const COMMENTS_PER_MINUTE = 3;

export interface Comment {
	id: string;
	entry_id: string;
	user_id: string;
	author_name: string;
	body: string;
	approved: boolean;
	created_at: string;
}

export type CommentErrors = Partial<Record<'author_name' | 'body', string>>;

export function parseComment(
	raw: Record<string, unknown>
):
	| { ok: true; value: { author_name: string; body: string } }
	| { ok: false; errors: CommentErrors } {
	const author_name = String(raw.author_name ?? '').trim();
	// Keep the reader's line breaks, but not trailing whitespace or runs of blank lines.
	const body = String(raw.body ?? '')
		.replace(/\r\n?/g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();

	const errors: CommentErrors = {};
	if (!author_name) errors.author_name = 'Escribe tu nombre.';
	else if (author_name.length > AUTHOR_NAME_MAX_LENGTH)
		errors.author_name = `El nombre no puede pasar de ${AUTHOR_NAME_MAX_LENGTH} caracteres.`;

	if (!body) errors.body = 'Escribe tu comentario.';
	else if (body.length > COMMENT_MAX_LENGTH)
		errors.body = `El comentario no puede pasar de ${COMMENT_MAX_LENGTH} caracteres.`;

	return Object.keys(errors).length
		? { ok: false, errors }
		: { ok: true, value: { author_name, body } };
}

/** The rate-limit trigger raises this message; anything else is an unexpected error. */
export function isRateLimitError(error: { message?: string } | null | undefined) {
	return Boolean(error?.message?.includes('comment_rate_limit'));
}
