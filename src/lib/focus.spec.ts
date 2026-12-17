import { describe, expect, it } from 'vitest';
import { shouldMoveFocus } from './focus.ts';

describe('shouldMoveFocus', () => {
	const body = {} as HTMLElement;
	const button = {} as Element;

	it('moves focus when SvelteKit left it on the body', () => {
		expect(shouldMoveFocus('link', body, body)).toBe(true);
		expect(shouldMoveFocus('popstate', null, body)).toBe(true);
		expect(shouldMoveFocus('goto', body, body)).toBe(true);
	});

	it('leaves focus alone on the first load', () => {
		expect(shouldMoveFocus('enter', body, body)).toBe(false);
	});

	it('leaves focus alone when an element kept it', () => {
		expect(shouldMoveFocus('link', button, body)).toBe(false);
	});
});
