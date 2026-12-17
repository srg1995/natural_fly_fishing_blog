<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';

	let notFound = $derived(page.status === 404);
</script>

<!-- Error pages never belong in search results. -->
<Seo title={notFound ? 'Página no encontrada' : 'Error'} noindex />

<main class="mx-auto max-w-xl px-4 py-20 text-center sm:py-28">
	<p class="text-sm font-semibold tracking-wider text-river-700 uppercase dark:text-river-300">
		Error {page.status}
	</p>
	<h1
		class="mt-2 font-display text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl dark:text-stone-50"
	>
		{notFound ? 'Página no encontrada' : 'Algo ha fallado'}
	</h1>
	<p class="mt-4 text-lg text-stone-600 dark:text-stone-300">
		{notFound
			? 'La página que buscas no existe o ya no está disponible.'
			: (page.error?.message ?? 'Inténtalo de nuevo en unos minutos.')}
	</p>
	<a href={resolve('/')} class="btn mt-8 btn-primary">Volver al blog</a>
</main>
