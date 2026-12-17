import type { EntryType } from '#lib/entries.ts';

// Optional map point of an outing (training, championship, free fishing day).
// "Approximate" points are rounded before they are stored, so the exact spot never reaches the database.

/** 0.05° ≈ 5.5 km in latitude (a bit less in longitude in Spain): enough to hide a river beat. */
export const APPROX_STEP = 0.05;

export interface Location {
	latitude: number | null;
	longitude: number | null;
	location_approx: boolean;
}

export function roundToStep(value: number, step = APPROX_STEP) {
	// toFixed drops float noise such as 40.050000000000004.
	return Number((Math.round(value / step) * step).toFixed(6));
}

function number(value: unknown): number | null | undefined {
	if (value == null) return null;
	const text = String(value).trim().replace(',', '.');
	if (text === '') return null;
	const parsed = Number(text);
	return Number.isFinite(parsed) ? parsed : undefined;
}

/** Reads latitude / longitude / location_approx from form or frontmatter input. */
export function parseLocation(raw: Record<string, unknown>): {
	value: Location;
	errors: Record<string, string>;
} {
	const errors: Record<string, string> = {};
	const latitude = number(raw.latitude);
	const longitude = number(raw.longitude);
	// The form sends "false" from a hidden input when the box is unticked; anything else means approximate.
	const approx = String(raw.location_approx ?? 'true').trim() !== 'false';

	if (latitude === undefined || (latitude !== null && Math.abs(latitude) > 90)) {
		errors.latitude = 'Latitud no válida (entre -90 y 90)';
	}
	if (longitude === undefined || (longitude !== null && Math.abs(longitude) > 180)) {
		errors.longitude = 'Longitud no válida (entre -180 y 180)';
	}
	if (Object.keys(errors).length === 0 && (latitude === null) !== (longitude === null)) {
		errors[latitude === null ? 'latitude' : 'longitude'] = 'Indica latitud y longitud, o ninguna';
	}
	if (Object.keys(errors).length > 0 || latitude == null || longitude == null) {
		return { value: { latitude: null, longitude: null, location_approx: approx }, errors };
	}

	return {
		value: {
			latitude: approx ? roundToStep(latitude) : latitude,
			longitude: approx ? roundToStep(longitude) : longitude,
			location_approx: approx
		},
		errors
	};
}

/** An outing on the map of /estadisticas. */
export interface MapPoint {
	slug: string;
	title: string;
	type: EntryType;
	date: string;
	location: string | null;
	latitude: number;
	longitude: number;
	approx: boolean;
}
