<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { resolve } from '$app/paths';
	import PublicationBadges from '#lib/components/PublicationBadges.svelte';
	import PublicationControls from '#lib/components/PublicationControls.svelte';
	import { ENTRY_TYPES } from '#lib/entries.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' });
</script>

<Seo title="Entradas · Admin" noindex />

<main class="mx-auto max-w-5xl px-4 py-10 sm:px-6">
	<div class="flex items-center justify-between gap-4">
		<h1
			class="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl dark:text-stone-50"
		>
			Entradas
		</h1>
		<a href={resolve('/admin/nueva')} class="btn btn-primary"> Nueva entrada </a>
	</div>

	{#if data.entries.length === 0}
		<p class="mt-8 text-stone-500 dark:text-stone-400">Todavía no hay entradas.</p>
	{:else}
		<ul class="mt-8 divide-y divide-stone-200 overflow-hidden card dark:divide-stone-800">
			{#each data.entries as entry (entry.id)}
				<li
					class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-stone-50 dark:hover:bg-stone-900"
				>
					<div class="min-w-0">
						<a
							href={resolve('/entries/[slug]', { slug: entry.slug })}
							class="font-medium text-stone-900 hover:text-river-700 hover:underline dark:text-stone-50 dark:hover:text-river-300"
						>
							{entry.title}
						</a>
						<p class="text-sm text-stone-500 dark:text-stone-400">
							{ENTRY_TYPES[entry.type].label} ·
							{dateFormat.format(new Date(entry.published_at ?? entry.created_at))}
						</p>
					</div>
					<div class="flex flex-wrap items-center gap-3">
						<PublicationBadges {entry} />
						<PublicationControls {entry} />
					</div>
					{#if form?.message && form.id === entry.id}
						<p class="w-full notice notice-error" role="alert">{form.message}</p>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</main>
