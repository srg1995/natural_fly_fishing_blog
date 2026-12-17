<script lang="ts">
	import type * as Leaflet from 'leaflet';
	import { onMount } from 'svelte';
	import { APPROX_STEP } from '#lib/location.ts';
	import { DEFAULT_CENTER, DEFAULT_ZOOM, MARK_COLOR, addBaseLayer, loadLeaflet } from '#lib/map.ts';

	// Map point of an outing, inside the entry form: click the map (or type the numbers) to set it.
	let { values, errors }: { values: Record<string, string>; errors: Record<string, string> } =
		$props();

	// Writable deriveds: they follow `values` (a new form result) and can be edited in between.
	let latitude = $derived(values.latitude ?? '');
	let longitude = $derived(values.longitude ?? '');
	let approx = $derived(values.location_approx !== 'false');

	let container: HTMLDivElement | undefined = $state();
	// $state.raw so the marker effect runs once the map exists, without proxying Leaflet objects.
	let map: Leaflet.Map | undefined = $state.raw();
	let marker: Leaflet.CircleMarker | undefined;
	let L: typeof Leaflet | undefined;

	function point(): [number, number] | null {
		const lat = Number(latitude.replace(',', '.'));
		const lng = Number(longitude.replace(',', '.'));
		if (latitude.trim() === '' || longitude.trim() === '') return null;
		return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
	}

	// Keeps the marker where the inputs say.
	$effect(() => {
		const current = point();
		if (!map || !L) return;
		if (!current) {
			marker?.remove();
			marker = undefined;
		} else if (marker) {
			marker.setLatLng(current);
		} else {
			marker = L.circleMarker(current, {
				radius: 8,
				color: '#fff',
				weight: 2,
				fillColor: MARK_COLOR,
				fillOpacity: 1
			}).addTo(map);
		}
	});

	onMount(() => {
		let cancelled = false;
		loadLeaflet().then((leaflet) => {
			if (cancelled || !container) return;
			L = leaflet;
			const start = point();
			const created = L.map(container).setView(start ?? DEFAULT_CENTER, start ? 11 : DEFAULT_ZOOM);
			addBaseLayer(L, created);
			created.on('click', (event) => {
				latitude = event.latlng.lat.toFixed(5);
				longitude = event.latlng.lng.toFixed(5);
			});
			map = created;
		});
		return () => {
			cancelled = true;
			map?.remove();
		};
	});
</script>

<fieldset class="sm:col-span-2">
	<legend class="field-label">Ubicación en el mapa</legend>
	<p class="text-sm text-stone-500">Opcional. Pulsa en el mapa o escribe las coordenadas.</p>

	<div
		bind:this={container}
		class="relative z-0 mt-2 h-64 overflow-hidden rounded-lg border border-stone-300 bg-stone-100"
		role="application"
		aria-label="Mapa para elegir la ubicación"
	></div>

	<div class="mt-3 grid grid-cols-2 gap-4">
		<label class="block">
			<span class="field-label">Latitud</span>
			<input name="latitude" inputmode="decimal" bind:value={latitude} class="field" />
			{#if errors.latitude}<p class="mt-1 text-sm text-red-700">{errors.latitude}</p>{/if}
		</label>
		<label class="block">
			<span class="field-label">Longitud</span>
			<input name="longitude" inputmode="decimal" bind:value={longitude} class="field" />
			{#if errors.longitude}<p class="mt-1 text-sm text-red-700">{errors.longitude}</p>{/if}
		</label>
	</div>

	<div class="mt-3 flex flex-wrap items-center justify-between gap-2">
		<label class="flex items-center gap-2 text-sm text-stone-700">
			<!-- Unticked boxes send nothing: the hidden input sends "false", the box overrides it. -->
			<input type="hidden" name="location_approx" value="false" />
			<input
				type="checkbox"
				name="location_approx"
				value="true"
				bind:checked={approx}
				class="rounded"
			/>
			Guardar solo la ubicación aproximada (unos {Math.round(APPROX_STEP * 111)} km)
		</label>
		{#if point()}
			<button
				type="button"
				class="btn btn-ghost btn-sm"
				onclick={() => {
					latitude = '';
					longitude = '';
				}}
			>
				Quitar ubicación
			</button>
		{/if}
	</div>
</fieldset>
