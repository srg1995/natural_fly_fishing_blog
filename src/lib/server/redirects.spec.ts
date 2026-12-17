import { describe, expect, it } from 'vitest';
import { legacyEntryRedirect } from './redirects.ts';

describe('legacyEntryRedirect', () => {
	it('moves entry pages to /entradas, keeping the rest of the path and the query', () => {
		expect(legacyEntryRedirect('/entries/ninfa-de-cobre', '')).toBe('/entradas/ninfa-de-cobre');
		expect(legacyEntryRedirect('/entries/ninfa', '?utm_source=x')).toBe(
			'/entradas/ninfa?utm_source=x'
		);
		expect(legacyEntryRedirect('/entries/ninfa/og.png', '?v=1')).toBe('/entradas/ninfa/og.png?v=1');
		expect(legacyEntryRedirect('/entries/ninfa/__data.json', '')).toBe(
			'/entradas/ninfa/__data.json'
		);
	});

	it('sends the bare old prefix to the home page', () => {
		expect(legacyEntryRedirect('/entries', '')).toBe('/');
		expect(legacyEntryRedirect('/entries/', '')).toBe('/');
	});

	it('leaves every other path alone', () => {
		expect(legacyEntryRedirect('/entradas/ninfa', '')).toBeNull();
		expect(legacyEntryRedirect('/entriesx/ninfa', '')).toBeNull();
		expect(legacyEntryRedirect('/admin/entradas', '')).toBeNull();
		expect(legacyEntryRedirect('/', '')).toBeNull();
	});
});
