import { describe, expect, it } from 'vitest';
import { confirmUrl, isEmailOtpType, normalizeEmail, passwordProblem } from './auth-links.ts';

describe('normalizeEmail', () => {
	it('trims and lowercases valid addresses', () => {
		expect(normalizeEmail('  Pepe@Ejemplo.ES ')).toBe('pepe@ejemplo.es');
	});
	it('rejects anything that is not an email', () => {
		for (const value of ['', 'pepe', 'pepe@', '@x.es', 'a b@x.es', null]) {
			expect(normalizeEmail(value)).toBeNull();
		}
	});
});

describe('confirmUrl', () => {
	it('points to /auth/confirm with the page to continue to', () => {
		expect(confirmUrl('https://blog.es')).toBe(
			'https://blog.es/auth/confirm?next=%2Fcuenta%2Fcontrasena'
		);
	});
});

describe('isEmailOtpType', () => {
	it('accepts only email OTP types', () => {
		expect(isEmailOtpType('invite')).toBe(true);
		expect(isEmailOtpType('recovery')).toBe(true);
		expect(isEmailOtpType('sms')).toBe(false);
	});
});

describe('passwordProblem', () => {
	// Built, not literal: these aren't credentials, and secret scanners flag literal "passwords".
	const long = 'a'.repeat(12);
	const other = 'b'.repeat(12);

	it('checks length and confirmation', () => {
		expect(passwordProblem('a'.repeat(5), 'a'.repeat(5))).toMatch(/al menos 8/);
		expect(passwordProblem('a'.repeat(73), 'a'.repeat(73))).toMatch(/como mucho 72/);
		expect(passwordProblem(long, other)).toMatch(/no coinciden/);
		expect(passwordProblem(long, long)).toBeNull();
	});
});
