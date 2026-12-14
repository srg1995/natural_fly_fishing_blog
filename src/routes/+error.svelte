<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Seo from '#lib/components/Seo.svelte';

	let notFound = $derived(page.status === 404);
</script>

<!-- Error pages never belong in search results. -->
<Seo title={notFound ? 'Página no encontrada' : 'Error'} noindex />

<main class="mx-auto max-w-3xl px-4 py-10 sm:py-16">
	<p class="text-sm font-medium text-stone-500">Error {page.status}</p>
	<h1 class="mt-1 text-4xl font-bold tracking-tight text-stone-900">
		{notFound ? 'Página no encontrada' : 'Algo ha fallado'}
	</h1>
	<p class="mt-3 text-stone-600">
		{notFound
			? 'La página que buscas no existe o ya no está disponible.'
			: (page.error?.message ?? 'Inténtalo de nuevo en unos minutos.')}
	</p>
	<a
		href={resolve('/')}
		class="mt-8 inline-block font-medium text-stone-800 underline underline-offset-4"
	>
		Volver al blog
	</a>
</main>
