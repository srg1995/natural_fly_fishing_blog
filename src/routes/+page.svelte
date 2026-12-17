<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { ENTRY_TYPES, ENTRY_TYPE_KEYS, ENTRY_VISIBILITIES } from '#lib/entries.ts';
	import { TYPE_DESCRIPTIONS } from '#lib/seo.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' });

	const filters = [
		{ key: null, label: 'Todas', href: resolve('/') },
		...ENTRY_TYPE_KEYS.map((key) => ({
			key,
			label: ENTRY_TYPES[key].label,
			href: resolve(`/?tipo=${key}`)
		}))
	];
</script>

{#if data.type}
	<!-- Each type filter is its own landing page for searches like "montaje de moscas". -->
	<Seo
		title={ENTRY_TYPES[data.type].label}
		description={TYPE_DESCRIPTIONS[data.type]}
		canonicalPath={resolve(`/?tipo=${data.type}`)}
	/>
{:else}
	<Seo />
{/if}

<main class="mx-auto max-w-5xl px-4 pt-10 pb-6 sm:px-6 sm:pt-16">
	<section class="max-w-2xl">
		<p class="text-sm font-semibold tracking-wider text-river-700 uppercase dark:text-river-300">
			Natural Fly Fishing
		</p>
		<!-- The h1 carries the search keywords: the blog's topic, or the filtered type. -->
		<h1
			class="mt-2 font-display text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl dark:text-stone-50"
		>
			{data.type ? ENTRY_TYPES[data.type].label : 'Blog de pesca a mosca'}
		</h1>
		<p class="mt-4 text-lg text-pretty text-stone-600 dark:text-stone-300">
			{data.type
				? TYPE_DESCRIPTIONS[data.type]
				: 'Montaje de moscas paso a paso, entrenamientos de lance, crónicas de campeonatos y jornadas de pesca en río.'}
		</p>
		{#if !data.user}
			<p class="mt-3 text-sm text-stone-500 dark:text-stone-400">
				Algunas entradas son privadas. <a href={resolve('/login')} class="link">Entra</a> para verlas
				todas.
			</p>
		{/if}
	</section>

	<nav
		aria-label="Filtrar por tipo"
		class="-mx-4 mt-8 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
	>
		{#each filters as filter (filter.key)}
			<a
				href={filter.href}
				aria-current={data.type === filter.key ? 'page' : undefined}
				data-sveltekit-reset="false"
				class={[
					'shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
					data.type === filter.key
						? 'border-river-700 bg-river-700 text-white shadow-sm'
						: 'border-stone-300 bg-white text-stone-700 hover:border-river-400 hover:text-river-800 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-river-600 dark:hover:text-river-200'
				]}
			>
				{filter.label}
			</a>
		{/each}
	</nav>

	{#if data.entries.length === 0}
		<div class="mt-10 card px-6 py-16 text-center">
			<p class="font-display text-xl text-stone-800 dark:text-stone-100">
				{data.type ? 'No hay entradas de este tipo.' : 'Todavía no hay entradas.'}
			</p>
			{#if data.type}
				<a href={resolve('/')} class="mt-3 inline-block link">Ver todas las entradas</a>
			{/if}
		</div>
	{:else}
		<ul class="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2">
			{#each data.entries as entry, i (entry.id)}
				{@const featured = i === 0}
				<li class={[featured && 'sm:col-span-2']}>
					<a
						href={resolve('/entries/[slug]', { slug: entry.slug })}
						class={['group block', featured && 'sm:grid sm:grid-cols-5 sm:items-center sm:gap-8']}
					>
						<div
							class={[
								'overflow-hidden rounded-2xl bg-stone-200 shadow-sm ring-1 ring-stone-900/5 dark:bg-stone-800 dark:ring-white/10',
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
									class="flex aspect-[16/10] items-center justify-center bg-gradient-to-br from-river-100 via-river-50 to-moss-50 dark:from-river-950 dark:via-river-950/70 dark:to-stone-900"
								>
									<Logo class="size-24 opacity-90 transition duration-500 group-hover:scale-110" />
								</div>
							{/if}
						</div>
						<div class={['mt-4', featured && 'sm:col-span-2 sm:mt-0']}>
							<p
								class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone-500 dark:text-stone-400"
							>
								<span
									class="rounded-full bg-river-50 px-2.5 py-0.5 text-xs font-medium text-river-800 dark:bg-river-950/60 dark:text-river-200"
								>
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
							<h2
								class={[
									'mt-2 font-display font-semibold tracking-tight text-stone-900 transition-colors group-hover:text-river-800 dark:text-stone-50 dark:group-hover:text-river-200',
									featured ? 'text-3xl sm:text-4xl' : 'text-2xl'
								]}
							>
								{entry.title}
							</h2>
							{#if entry.excerpt}
								<p
									class={[
										'mt-2 text-pretty text-stone-600 dark:text-stone-300',
										!featured && 'line-clamp-3'
									]}
								>
									{entry.excerpt}
								</p>
							{/if}
							<span
								class="mt-3 inline-flex items-center gap-1 text-sm font-medium text-river-700 dark:text-river-300"
								aria-hidden="true"
							>
								Leer
								<span class="transition-transform group-hover:translate-x-0.5">→</span>
							</span>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</main>
