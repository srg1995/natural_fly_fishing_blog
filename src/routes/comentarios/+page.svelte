<script lang="ts">
	import { resolve } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	// Only shown when a comment form is sent without JavaScript; with it, the entry page handles the result.
	let { form }: PageProps = $props();
</script>

<Seo title="Comentarios" noindex />

<main class="mx-auto max-w-xl px-4 py-16 text-center">
	<h1 class="font-display text-3xl font-semibold text-stone-900">
		{#if form && 'sent' in form}
			Comentario enviado
		{:else if form && 'deleted' in form}
			Comentario borrado
		{:else if form}
			No se ha podido completar
		{:else}
			Comentarios
		{/if}
	</h1>
	<p class="mt-4 text-stone-600">
		{#if form && 'sent' in form}
			Se publicará cuando lo apruebe el autor del blog.
		{:else if form?.message}
			{form.message}
		{:else if !form}
			Los comentarios se escriben al final de cada entrada.
		{/if}
	</p>
	<p class="mt-8">
		<a href={resolve('/')} class="btn btn-primary">Volver al blog</a>
	</p>
</main>
