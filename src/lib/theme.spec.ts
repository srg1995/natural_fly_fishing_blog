import { describe, expect, it } from 'vitest';
import { isDark, parseThemeChoice } from './theme.ts';

describe('parseThemeChoice', () => {
	it('keeps explicit choices', () => {
		expect(parseThemeChoice('light')).toBe('light');
		expect(parseThemeChoice('dark')).toBe('dark');
	});

	it('falls back to the system for anything else', () => {
		expect(parseThemeChoice(null)).toBe('system');
		expect(parseThemeChoice('system')).toBe('system');
		expect(parseThemeChoice('blue')).toBe('system');
	});
});

describe('isDark', () => {
	it('follows the system only when the choice is system', () => {
		expect(isDark('system', true)).toBe(true);
		expect(isDark('system', false)).toBe(false);
		expect(isDark('light', true)).toBe(false);
		expect(isDark('dark', false)).toBe(true);
	});
});
