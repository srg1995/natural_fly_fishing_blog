import { describe, expect, it } from 'vitest';
import { parseLocation, roundToStep } from './location.ts';

describe('parseLocation', () => {
	it('is empty when no coordinates are given', () => {
		expect(parseLocation({})).toEqual({
			value: { latitude: null, longitude: null, location_approx: true },
			errors: {}
		});
	});

	it('rounds approximate points before they are stored', () => {
		const { value } = parseLocation({ latitude: '40.41678', longitude: '-3,70379' });
		expect(value).toEqual({ latitude: 40.4, longitude: -3.7, location_approx: true });
	});

	it('keeps exact points when asked', () => {
		const { value } = parseLocation({
			latitude: 40.41678,
			longitude: -3.70379,
			location_approx: 'false'
		});
		expect(value).toEqual({ latitude: 40.41678, longitude: -3.70379, location_approx: false });
	});

	it('rejects invalid or half coordinates', () => {
		expect(parseLocation({ latitude: '95', longitude: '0' }).errors).toHaveProperty('latitude');
		expect(parseLocation({ latitude: 'x', longitude: '0' }).errors).toHaveProperty('latitude');
		expect(parseLocation({ latitude: '40' }).errors).toEqual({
			longitude: 'Indica latitud y longitud, o ninguna'
		});
	});

	it('rounds to the step without float noise', () => {
		expect(roundToStep(40.026)).toBe(40.05);
		expect(roundToStep(-3.724)).toBe(-3.7);
	});
});
