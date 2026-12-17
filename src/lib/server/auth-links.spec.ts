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
	it('checks length and confirmation', () => {
		expect(passwordProblem('corta', 'corta')).toMatch(/al menos 8/);
		expect(passwordProblem('larga-suficiente', 'otra-distinta')).toMatch(/no coinciden/);
		expect(passwordProblem('larga-suficiente', 'larga-suficiente')).toBeNull();
	});
});
