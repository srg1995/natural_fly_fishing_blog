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

/** Where a superadmin enters the second factor (TOTP), or sets it up the first time. */
export const MFA_PATH = '/mfa';

/**
 * Authenticator assurance level of the session, from its JWT: aal1 after the password alone,
 * aal2 once a TOTP code has been verified.
 */
export type AssuranceLevel = 'aal1' | 'aal2';

export function parseAssuranceLevel(value: unknown): AssuranceLevel | null {
	return value === 'aal1' || value === 'aal2' ? value : null;
}

/**
 * A superadmin only acts as one with a second factor verified in this session (aal2).
 * With the password alone they are treated as a reader everywhere except the MFA page.
 */
export function isVerifiedSuperadmin(locals: Pick<App.Locals, 'role' | 'aal'>) {
	return locals.role === 'superadmin' && locals.aal === 'aal2';
}

/** Superadmin signed in with the password alone: must go through MFA_PATH before writing. */
export function needsMfa(locals: Pick<App.Locals, 'role' | 'aal'>) {
	return locals.role === 'superadmin' && locals.aal !== 'aal2';
}

export type RouteAccess = 'allow' | 'login' | 'forbidden' | 'mfa';

/**
 * Who may open a path. Reading is open (RLS decides which entries each visitor gets);
 * /admin, pages and form actions alike, needs a superadmin session with a verified second factor.
 */
export function routeAccess(
	pathname: string,
	signedIn: boolean,
	role: UserRole | null,
	aal: AssuranceLevel | null
): RouteAccess {
	if (!isAdminPath(pathname)) return 'allow';
	if (!signedIn) return 'login';
	if (role !== 'superadmin') return 'forbidden';
	return aal === 'aal2' ? 'allow' : 'mfa';
}

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Whether a request may write through an entry page (/entries/...), whose form actions all need a
 * superadmin with a verified second factor. Checked in hooks before the request reaches any action,
 * on top of superadminOnly in each action and RLS.
 */
export function canWriteEntryPage(
	method: string,
	pathname: string,
	locals: Pick<App.Locals, 'role' | 'aal'>
) {
	if (READ_METHODS.has(method.toUpperCase())) return true;
	if (pathname !== '/entries' && !pathname.startsWith('/entries/')) return true;
	return isVerifiedSuperadmin(locals);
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
 * Wraps a form action that only superadmins may run. Anyone else (no session, a reader, or a superadmin
 * without the second factor) gets a 403 before the action reads the form or touches the database.
 * RLS still enforces the same rule underneath.
 */
export function superadminOnly<E extends { locals: App.Locals }, R>(action: (event: E) => R) {
	return async (event: E) => {
		if (!isVerifiedSuperadmin(event.locals)) return fail(403, { message: FORBIDDEN_MESSAGE });
		return action(event);
	};
}
