<script lang="ts">
	import { resolve } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
</script>

<Seo title="Sin conexión" noindex />

<main class="mx-auto max-w-xl px-4 py-20 text-center sm:py-28">
	<p class="text-sm font-semibold tracking-wider text-accent uppercase">Sin conexión</p>
	<h1 class="mt-2 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
		Estás fuera de cobertura
	</h1>
	<p class="mt-4 text-lg text-pretty text-ink-muted">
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
