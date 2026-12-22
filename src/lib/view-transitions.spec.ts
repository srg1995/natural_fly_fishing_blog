import { describe, expect, it } from 'vitest';
import { canAnimateNavigation, coverTransitionName } from './view-transitions.ts';

describe('coverTransitionName', () => {
	it('prefixes the id so it is a valid CSS identifier', () => {
		expect(coverTransitionName('0f8c2a1e-1111-4bbb-8ccc-123456789abc')).toBe(
			'cover-0f8c2a1e-1111-4bbb-8ccc-123456789abc'
		);
	});

	it('drops characters that are not allowed in an identifier', () => {
		expect(coverTransitionName('a b.c')).toBe('cover-abc');
	});
});

describe('canAnimateNavigation', () => {
	it('is false without a document (server side)', () => {
		expect(canAnimateNavigation()).toBe(false);
	});
});
