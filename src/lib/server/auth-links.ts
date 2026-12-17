// Email links (invitation, password recovery) land on /auth/confirm, which opens the session and
// continues to `next`: the page where the user sets their password.

export const SET_PASSWORD_PATH = '/cuenta/contrasena';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: unknown): string | null {
	const email = String(value ?? '')
		.trim()
		.toLowerCase();
	return EMAIL_RE.test(email) && email.length <= 254 ? email : null;
}

/** Where Supabase should send the user back after clicking the email link. Must be in Auth → URL Configuration. */
export function confirmUrl(origin: string, next = SET_PASSWORD_PATH) {
	return `${origin}/auth/confirm?next=${encodeURIComponent(next)}`;
}

/** The OTP types /auth/confirm accepts from a token_hash link. */
export const EMAIL_OTP_TYPES = ['invite', 'recovery', 'signup', 'magiclink', 'email'] as const;
export type EmailOtpType = (typeof EMAIL_OTP_TYPES)[number];

export function isEmailOtpType(value: unknown): value is EmailOtpType {
	return EMAIL_OTP_TYPES.includes(value as EmailOtpType);
}

export const MIN_PASSWORD_LENGTH = 8;

/** Error message for a new password, or null if it's acceptable. */
export function passwordProblem(password: string, confirmation: string): string | null {
	if (password.length < MIN_PASSWORD_LENGTH) {
		return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
	}
	if (password.length > 72) return 'La contraseña puede tener como mucho 72 caracteres.';
	if (password !== confirmation) return 'Las dos contraseñas no coinciden.';
	return null;
}
