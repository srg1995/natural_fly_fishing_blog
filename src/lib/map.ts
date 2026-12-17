// Leaflet helpers shared by the location picker and the map of /estadisticas. Browser only: import it lazily.
import type * as Leaflet from 'leaflet';

/** Centre of the Iberian peninsula, where most outings happen. */
export const DEFAULT_CENTER: [number, number] = [40.2, -3.7];
export const DEFAULT_ZOOM = 5;

/** Loads Leaflet (and its CSS) on demand, so pages without a map don't pay for it. */
export async function loadLeaflet(): Promise<typeof Leaflet> {
	const [leaflet] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
	return leaflet.default ?? leaflet;
}

export function addBaseLayer(L: typeof Leaflet, map: Leaflet.Map) {
	L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
		maxZoom: 18,
		attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
	}).addTo(map);
}

/** River green from layout.css (river-700), for markers drawn on the map's canvas. */
export const MARK_COLOR = '#0f5f55';
