// Ties a form field to its error message for assistive technology: aria-invalid marks the field,
// aria-describedby makes screen readers read the message when the field gets focus.

/** Id of the element that shows the error of `name`. */
export function errorId(name: string) {
	return `error-${name}`;
}

/** Attributes for a field: empty when it has no error, so a valid field carries no ARIA noise. */
export function fieldErrorAttributes(
	errors: Record<string, string | undefined> | null | undefined,
	name: string
): { 'aria-invalid'?: 'true'; 'aria-describedby'?: string } {
	if (!errors?.[name]) return {};
	return { 'aria-invalid': 'true', 'aria-describedby': errorId(name) };
}

/** Summary for the top of a form, e.g. "Revisa los 2 campos marcados", or null when nothing failed. */
export function errorSummary(errors: Record<string, string | undefined> | null | undefined) {
	const count = Object.values(errors ?? {}).filter(Boolean).length;
	if (count === 0) return null;
	return count === 1 ? 'Revisa el campo marcado.' : `Revisa los ${count} campos marcados.`;
}
