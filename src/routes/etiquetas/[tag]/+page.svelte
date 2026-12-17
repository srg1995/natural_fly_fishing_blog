<script lang="ts">
	import { resolve } from '$app/paths';
	import EntryCard from '#lib/components/EntryCard.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Seo
	title="#{data.tag.name}"
	description="Entradas de pesca a mosca con la etiqueta «{data.tag.name}»."
	noindex={!data.indexable}
/>

<main class="mx-auto max-w-5xl px-4 pt-10 pb-6 sm:px-6 sm:pt-16">
	<a
		href={resolve('/')}
		class="group inline-flex items-center gap-1 text-sm font-medium text-stone-500 transition-colors hover:text-river-700"
	>
		<span class="transition-transform group-hover:-translate-x-0.5">←</span> Volver al blog
	</a>

	<p class="mt-8 text-sm font-semibold tracking-wider text-river-700 uppercase">Etiqueta</p>
	<h1 class="mt-2 font-display text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
		#{data.tag.name}
	</h1>
	<p class="mt-4 text-lg text-stone-600">
		{data.entries.length}
		{data.entries.length === 1 ? 'entrada' : 'entradas'}
	</p>

	<ul class="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2">
		{#each data.entries as entry (entry.id)}
			<li><EntryCard {entry} /></li>
		{/each}
	</ul>
</main>
