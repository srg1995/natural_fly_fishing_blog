<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import { ENTRY_TYPES, ENTRY_VISIBILITIES, type Entry } from '#lib/entries.ts';

	// One entry in a listing (home page, tag pages, related entries): cover, type, date, title and excerpt.
	let {
		entry,
		featured = false,
		heading = 'h2'
	}: {
		entry: Pick<
			Entry,
			'slug' | 'title' | 'type' | 'visibility' | 'excerpt' | 'published_at' | 'created_at'
		> & { coverUrl: string | null };
		/** Wide layout for the first entry of the home page. */
		featured?: boolean;
		heading?: 'h2' | 'h3';
	} = $props();

	const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' });
</script>

<a
	href={resolve('/entries/[slug]', { slug: entry.slug })}
	class={['group block', featured && 'sm:grid sm:grid-cols-5 sm:items-center sm:gap-8']}
>
	<div
		class={[
			'overflow-hidden rounded-2xl bg-stone-200 shadow-sm ring-1 ring-stone-900/5',
			featured && 'sm:col-span-3'
		]}
	>
		{#if entry.coverUrl}
			<img
				src={entry.coverUrl}
				alt=""
				loading={featured ? 'eager' : 'lazy'}
				class="aspect-[16/10] w-full object-cover transition duration-500 ease-out group-hover:scale-[1.03]"
			/>
		{:else}
			<div
				class="flex aspect-[16/10] items-center justify-center bg-gradient-to-br from-river-100 via-river-50 to-moss-50"
			>
				<Logo class="size-24 opacity-90 transition duration-500 group-hover:scale-110" />
			</div>
		{/if}
	</div>
	<div class={['mt-4', featured && 'sm:col-span-2 sm:mt-0']}>
		<p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone-500">
			<span class="rounded-full bg-river-50 px-2.5 py-0.5 text-xs font-medium text-river-800">
				{ENTRY_TYPES[entry.type].label}
			</span>
			<time datetime={entry.published_at ?? entry.created_at}>
				{dateFormat.format(new Date(entry.published_at ?? entry.created_at))}
			</time>
			{#if entry.visibility === 'private'}
				<span aria-hidden="true">·</span>
				{ENTRY_VISIBILITIES.private}
			{/if}
		</p>
		<svelte:element
			this={heading}
			class={[
				'mt-2 font-display font-semibold tracking-tight text-stone-900 transition-colors group-hover:text-river-800',
				featured ? 'text-3xl sm:text-4xl' : 'text-2xl'
			]}
		>
			{entry.title}
		</svelte:element>
		{#if entry.excerpt}
			<p class={['mt-2 text-pretty text-stone-600', !featured && 'line-clamp-3']}>
				{entry.excerpt}
			</p>
		{/if}
		<span
			class="mt-3 inline-flex items-center gap-1 text-sm font-medium text-river-700"
			aria-hidden="true"
		>
			Leer
			<span class="transition-transform group-hover:translate-x-0.5">→</span>
		</span>
	</div>
</a>
