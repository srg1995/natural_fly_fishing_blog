<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { ENTRY_TYPES, ENTRY_TYPE_KEYS, ENTRY_VISIBILITIES } from '#lib/entries.ts';
	import { TYPE_DESCRIPTIONS } from '#lib/seo.ts';
	import { coverTransitionName } from '#lib/view-transitions.ts';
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
		<p class="text-sm font-semibold tracking-wider text-river-700 uppercase">Natural Fly Fishing</p>
		<!-- The h1 carries the search keywords: the blog's topic, or the filtered type. -->
		<h1 class="mt-2 font-display text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
			{data.type ? ENTRY_TYPES[data.type].label : 'Blog de pesca a mosca'}
		</h1>
		<p class="mt-4 text-lg text-pretty text-stone-600">
			{data.type
				? TYPE_DESCRIPTIONS[data.type]
				: 'Montaje de moscas paso a paso, entrenamientos de lance, crónicas de campeonatos y jornadas de pesca en río.'}
		</p>
		{#if !data.user}
			<p class="mt-3 text-sm text-stone-500">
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
						: 'border-stone-300 bg-white text-stone-700 hover:border-river-400 hover:text-river-800'
				]}
			>
				{filter.label}
			</a>
		{/each}
	</nav>

	{#if data.entries.length === 0}
		<div class="mt-10 card px-6 py-16 text-center">
			<p class="font-display text-xl text-stone-800">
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
								'overflow-hidden rounded-2xl bg-stone-200 shadow-sm ring-1 ring-stone-900/5',
								featured && 'sm:col-span-3'
							]}
						>
							{#if entry.cover}
								<!-- Fixed aspect ratio and intrinsic size: the layout doesn't jump when it loads.
								     sizes matches the grid: the featured photo spans 3/5 of the row, the rest half. -->
								<img
									src={entry.cover.src}
									srcset={entry.cover.srcset || undefined}
									sizes={featured
										? '(min-width: 1024px) 580px, (min-width: 640px) 58vw, 100vw'
										: '(min-width: 1024px) 470px, (min-width: 640px) 50vw, 100vw'}
									width="1600"
									height="1000"
									alt={entry.coverAlt}
									loading={featured ? 'eager' : 'lazy'}
									style:view-transition-name={coverTransitionName(entry.id)}
									fetchpriority={featured ? 'high' : undefined}
									decoding={featured ? undefined : 'async'}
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
								<span
									class="rounded-full bg-river-50 px-2.5 py-0.5 text-xs font-medium text-river-800"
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
									'mt-2 font-display font-semibold tracking-tight text-stone-900 transition-colors group-hover:text-river-800',
									featured ? 'text-3xl sm:text-4xl' : 'text-2xl'
								]}
							>
								{entry.title}
							</h2>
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
				</li>
			{/each}
		</ul>
	{/if}
</main>
