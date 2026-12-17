// Entries moved from /entries/<slug> to /entradas/<slug> (the whole site is in Spanish).
// Old links, search results and shares keep working with a permanent redirect; 308 rather than
// 301 so a POST would keep its method and body.

const OLD_PREFIX = '/entries';
const NEW_PREFIX = '/entradas';

/** Where an old /entries URL now lives (path + query), or null if the path isn't an old one. */
export function legacyEntryRedirect(pathname: string, search: string): string | null {
	if (pathname !== OLD_PREFIX && !pathname.startsWith(`${OLD_PREFIX}/`)) return null;
	const rest = pathname.slice(OLD_PREFIX.length);
	// /entries alone never was a page: send it to the blog's home.
	if (rest === '' || rest === '/') return `/${search}`;
	return `${NEW_PREFIX}${rest}${search}`;
}
