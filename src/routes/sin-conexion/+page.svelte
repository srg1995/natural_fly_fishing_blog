<script lang="ts">
	import { resolve } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
</script>

<Seo title="Sin conexión" noindex />

<main class="mx-auto max-w-xl px-4 py-20 text-center sm:py-28">
	<p class="text-sm font-semibold tracking-wider text-river-700 uppercase">Sin conexión</p>
	<h1 class="mt-2 font-display text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
		Estás fuera de cobertura
	</h1>
	<p class="mt-4 text-lg text-pretty text-stone-600">
		Esta página no se ha guardado para leerla sin conexión. Las entradas públicas que ya has abierto
		sí están disponibles; vuelve a intentarlo cuando tengas red.
	</p>
	<div class="mt-8 flex flex-wrap justify-center gap-3">
		<a href={resolve('/')} class="btn btn-primary">Ir a la portada</a>
		<button type="button" class="btn btn-secondary" onclick={() => location.reload()}>
			Reintentar
		</button>
	</div>
</main>
