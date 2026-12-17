// Where keyboard focus goes after client-side navigation, so screen reader and keyboard users start at the new page's content.

/** Id of the layout's <main>, the target of the "Saltar al contenido" link. */
export const MAIN_CONTENT_ID = 'contenido';

/**
 * Focuses the page's first h1 inside `main`, or `main` itself when there is none.
 * Elements that aren't focusable get tabindex="-1" so they can take focus from script without joining the tab order.
 */
export function focusMainContent(main: HTMLElement) {
	const target = main.querySelector<HTMLElement>('h1') ?? main;
	if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
	target.focus({ preventScroll: true });
}

/**
 * Whether to move focus after a navigation. Only when nothing holds it (SvelteKit resets it to <body>),
 * so links that keep focus (filters, keepFocus) and the first page load are left alone.
 */
export function shouldMoveFocus(type: string, activeElement: Element | null, body: HTMLElement) {
	if (type === 'enter') return false;
	return activeElement === null || activeElement === body;
}
