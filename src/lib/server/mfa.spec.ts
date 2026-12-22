import { describe, expect, it } from 'vitest';
import { parseTotpCode, totpFriendlyName } from './mfa.ts';

describe('parseTotpCode', () => {
	it('accepts six digits, with or without spaces', () => {
		expect(parseTotpCode('123456')).toBe('123456');
		expect(parseTotpCode(' 123 456 ')).toBe('123456');
	});

	it('rejects anything else', () => {
		for (const value of [null, undefined, '', '12345', '1234567', 'abcdef', '12a456', 123456]) {
			expect(parseTotpCode(value)).toBeNull();
		}
	});
});

describe('totpFriendlyName', () => {
	it('includes the date so each new factor gets a distinct name', () => {
		expect(totpFriendlyName(new Date('2026-12-17T10:00:00Z'))).toBe(
			'Natural Fly Fishing 2026-12-17'
		);
	});
});
