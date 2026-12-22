// Helpers for the superadmin second factor (TOTP with Supabase Auth MFA).

/** TOTP codes from authenticator apps: six digits. Spaces are allowed, as some apps show "123 456". */
export function parseTotpCode(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const code = value.replace(/\s+/g, '');
	return /^\d{6}$/.test(code) ? code : null;
}

/** Name shown in the authenticator app and in Supabase → Authentication → Users. */
export function totpFriendlyName(now = new Date()) {
	return `Natural Fly Fishing ${now.toISOString().slice(0, 10)}`;
}
