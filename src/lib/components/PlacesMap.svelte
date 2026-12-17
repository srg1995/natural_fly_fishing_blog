<script lang="ts">
	import type * as Leaflet from 'leaflet';
	import { onMount } from 'svelte';
	import { ENTRY_TYPES } from '#lib/entries.ts';
	import { APPROX_STEP, type MapPoint } from '#lib/location.ts';
	import { DEFAULT_CENTER, DEFAULT_ZOOM, MARK_COLOR, addBaseLayer, loadLeaflet } from '#lib/map.ts';

	// Outings on a map. Approximate points are drawn as an area, not a pin, so they don't look exact.
	let { points, entryHref }: { points: MapPoint[]; entryHref: (slug: string) => string } = $props();

	let container: HTMLDivElement | undefined = $state();
	let map: Leaflet.Map | undefined = $state.raw();
	let L: typeof Leaflet | undefined;
	let layer: Leaflet.LayerGroup | undefined;

	const dayFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' });

	function popup(point: MapPoint) {
		const box = document.createElement('div');
		const link = document.createElement('a');
		link.href = entryHref(point.slug);
		link.textContent = point.title;
		link.className = 'font-semibold';
		const meta = document.createElement('div');
		meta.textContent = [
			ENTRY_TYPES[point.type].label,
			dayFormat.format(new Date(point.date)),
			point.location,
			point.approx ? 'ubicación aproximada' : null
		]
			.filter(Boolean)
			.join(' · ');
		box.append(link, meta);
		return box;
	}

	$effect(() => {
		if (!map || !L) return;
		layer?.remove();
		const group = L.featureGroup();
		for (const point of points) {
			const at: [number, number] = [point.latitude, point.longitude];
			const mark = point.approx
				? L.circle(at, {
						radius: (APPROX_STEP / 2) * 111_000,
						color: MARK_COLOR,
						weight: 1,
						fillOpacity: 0.25
					})
				: L.circleMarker(at, {
						radius: 7,
						color: '#fff',
						weight: 2,
						fillColor: MARK_COLOR,
						fillOpacity: 1
					});
			mark.bindPopup(popup(point)).addTo(group);
		}
		group.addTo(map);
		layer = group;
		if (points.length > 0) map.fitBounds(group.getBounds(), { padding: [24, 24], maxZoom: 10 });
		else map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
	});

	onMount(() => {
		let cancelled = false;
		loadLeaflet().then((leaflet) => {
			if (cancelled || !container) return;
			L = leaflet;
			const created = L.map(container).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
			addBaseLayer(L, created);
			map = created;
		});
		return () => {
			cancelled = true;
			map?.remove();
		};
	});
</script>

<div
	bind:this={container}
	class="relative z-0 h-96 overflow-hidden rounded-2xl border border-stone-200 bg-stone-100"
	role="region"
	aria-label="Mapa de escenarios"
></div>
