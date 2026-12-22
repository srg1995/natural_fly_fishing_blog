import { describe, expect, it } from 'vitest';
import { howToSteps } from './howto-steps.ts';

describe('howToSteps', () => {
	it('takes the items of the first numbered list as plain text', () => {
		const body = [
			'Una ninfa sencilla.',
			'',
			'- hilo 8/0',
			'- cobre',
			'',
			'1. Fija el **hilo** al anzuelo.',
			'2. Ata la cola de [faisán](https://example.com).',
			'3. Enrolla el `cobre` y remata.',
			'',
			'Variante:',
			'',
			'1. Otra lista que no cuenta'
		].join('\n');
		expect(howToSteps(body)).toEqual([
			'Fija el hilo al anzuelo.',
			'Ata la cola de faisán.',
			'Enrolla el cobre y remata.'
		]);
	});

	it('returns nothing without a numbered list', () => {
		expect(howToSteps(null)).toEqual([]);
		expect(howToSteps('Texto\n\n- solo viñetas')).toEqual([]);
	});
});
