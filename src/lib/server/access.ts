import { fail } from '@sveltejs/kit';
import type { UserRole } from '#lib/entries.ts';

const USER_ROLES: readonly UserRole[] = ['reader', 'superadmin'];

/**
 * Role stored in profiles, as the app should trust it. Anything missing or unknown
 * (no profile row, a failed read, a value added to the enum but not to the app) is a plain reader,
 * so a mistake can only take permissions away, never grant them.
 */
export function parseUserRole(value: unknown): UserRole {
	return USER_ROLES.includes(value as UserRole) ? (value as UserRole) : 'reader';
}

export function isAdminPath(pathname: string) {
	return pathname === '/admin' || pathname.startsWith('/admin/');
}

export type RouteAccess = 'allow' | 'login' | 'forbidden';

/**
 * Who may open a path. Reading is open (RLS decides which entries each visitor gets);
 * /admin, pages and form actions alike, needs a superadmin session.
 */
export function routeAccess(
	pathname: string,
	signedIn: boolean,
	role: UserRole | null
): RouteAccess {
	if (!isAdminPath(pathname)) return 'allow';
	if (!signedIn) return 'login';
	return role === 'superadmin' ? 'allow' : 'forbidden';
}

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Entry pages live under /entradas; /entries is the old path, redirected (see redirects.ts) but
// still guarded in case a request reaches it.
const ENTRY_PREFIXES = ['/entradas', '/entries'];

/**
 * Whether a request may write through an entry page (/entradas/...), whose form actions all need a superadmin.
 * Checked in hooks before the request reaches any action, on top of superadminOnly in each action and RLS.
 */
export function canWriteEntryPage(method: string, pathname: string, role: UserRole | null) {
	if (READ_METHODS.has(method.toUpperCase())) return true;
	const isEntryPath = ENTRY_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
	);
	if (!isEntryPath) return true;
	return role === 'superadmin';
}

/**
 * Only same-origin relative paths are valid after signing in, to avoid open redirects via ?redirectTo=.
 * Browsers read a backslash as a slash, so "/\evil.com" would leave the site just like "//evil.com".
 */
export function safeRedirectTarget(value: string | null | undefined) {
	if (!value || value[0] !== '/') return '/';
	// "//host", "/\host" and "/<tab>/host" all point to another origin once the browser parses them.
	if (/[/\\\s]/.test(value[1] ?? '')) return '/';
	// Browsers drop tabs and newlines anywhere in a URL; refuse control characters altogether.
	if ([...value].some((char) => char.charCodeAt(0) < 0x20 || char.charCodeAt(0) === 0x7f))
		return '/';
	return value;
}

export const FORBIDDEN_MESSAGE = 'No tienes permiso';

/**
 * Wraps a form action that only superadmins may run. Anyone else (no session or a reader) gets a 403
 * before the action reads the form or touches the database. RLS still enforces the same rule underneath.
 */
export function superadminOnly<E extends { locals: App.Locals }, R>(action: (event: E) => R) {
	return async (event: E) => {
		if (event.locals.role !== 'superadmin') return fail(403, { message: FORBIDDEN_MESSAGE });
		return action(event);
	};
}
