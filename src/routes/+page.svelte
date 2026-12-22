<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { ENTRY_TYPES, ENTRY_TYPE_KEYS, ENTRY_VISIBILITIES } from '#lib/entries.ts';
	import { MAX_QUERY_LENGTH } from '#lib/search.ts';
	import { TYPE_DESCRIPTIONS } from '#lib/seo.ts';
	import { coverTransitionName } from '#lib/view-transitions.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' });

	// Filter links keep the current search, so ?tipo= and ?q= combine.
	function homeHref(tipo: string | null, q: string | null) {
		const params = [tipo && `tipo=${tipo}`, q && `q=${encodeURIComponent(q)}`].filter(Boolean);
		return resolve(params.length ? `/?${params.join('&')}` : '/');
	}

	let filters = $derived([
		{ key: null, label: 'Todas', href: homeHref(null, data.q) },
		...ENTRY_TYPE_KEYS.map((key) => ({
			key,
			label: ENTRY_TYPES[key].label,
			href: homeHref(key, data.q)
		}))
	]);
</script>

{#if data.q}
	<!-- Search results are endless variations of the same pages: keep them out of search engines. -->
	<Seo title="Buscar «{data.q}»" noindex />
{:else if data.type}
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
		<p class="text-sm font-semibold tracking-wider text-accent uppercase">Natural Fly Fishing</p>
		<!-- The h1 carries the search keywords: the blog's topic, or the filtered type. -->
		<h1 class="mt-2 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
			{data.type ? ENTRY_TYPES[data.type].label : 'Blog de pesca a mosca'}
		</h1>
		<p class="mt-4 text-lg text-pretty text-ink-muted">
			{data.type
				? TYPE_DESCRIPTIONS[data.type]
				: 'Montaje de moscas paso a paso, entrenamientos de lance, crónicas de campeonatos y jornadas de pesca en río.'}
		</p>
		{#if !data.user}
			<p class="mt-3 text-sm text-ink-faint">
				Algunas entradas son privadas. <a href={resolve('/login')} class="link">Entra</a> para verlas
				todas.
			</p>
		{/if}
	</section>

	<form method="GET" action={resolve('/')} role="search" class="mt-8 flex max-w-xl gap-2">
		<label for="buscar" class="sr-only">Buscar entradas</label>
		<input
			id="buscar"
			type="search"
			name="q"
			value={data.q ?? ''}
			maxlength={MAX_QUERY_LENGTH}
			placeholder="Buscar: ninfa de cobre, Tajo…"
			class="field mt-0 min-w-0 flex-1"
		/>
		{#if data.type}
			<input type="hidden" name="tipo" value={data.type} />
		{/if}
		<button type="submit" class="btn btn-primary">Buscar</button>
	</form>

	<nav
		aria-label="Filtrar por tipo"
		class="-mx-4 mt-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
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
						: 'border-line-strong bg-surface text-ink-soft hover:border-accent-hover hover:text-accent-strong'
				]}
			>
				{filter.label}
			</a>
		{/each}
	</nav>

	{#if data.entries.length === 0}
		<div class="mt-10 card px-6 py-16 text-center">
			<p class="font-display text-xl text-ink-body" role={data.q ? 'status' : undefined}>
				{#if data.q}
					No hay resultados para «{data.q}»{data.type
						? ` en ${ENTRY_TYPES[data.type].label.toLowerCase()}`
						: ''}.
				{:else}
					{data.type ? 'No hay entradas de este tipo.' : 'Todavía no hay entradas.'}
				{/if}
			</p>
			{#if data.q}
				<p class="mt-2 text-ink-muted">Prueba con otras palabras o quita el filtro de tipo.</p>
				<a href={homeHref(data.type, null)} class="mt-3 inline-block link">Quitar la búsqueda</a>
			{:else if data.type}
				<a href={resolve('/')} class="mt-3 inline-block link">Ver todas las entradas</a>
			{/if}
		</div>
	{:else}
		{#if data.q}
			<p class="mt-8 text-ink-muted" role="status">
				{data.entries.length}
				{data.entries.length === 1 ? 'resultado' : 'resultados'} para «{data.q}».
				<a href={homeHref(data.type, null)} class="link">Quitar la búsqueda</a>
			</p>
		{/if}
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
								'overflow-hidden rounded-2xl bg-line shadow-sm ring-1 ring-edge',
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
									alt=""
									loading={featured ? 'eager' : 'lazy'}
									style:view-transition-name={coverTransitionName(entry.id)}
									fetchpriority={featured ? 'high' : undefined}
									decoding={featured ? undefined : 'async'}
									class="aspect-[16/10] w-full object-cover transition duration-500 ease-out group-hover:scale-[1.03]"
								/>
							{:else}
								<div
									class="flex aspect-[16/10] items-center justify-center bg-gradient-to-br from-cover-start via-cover-middle to-cover-end"
								>
									<Logo class="size-24 opacity-90 transition duration-500 group-hover:scale-110" />
								</div>
							{/if}
						</div>
						<div class={['mt-4', featured && 'sm:col-span-2 sm:mt-0']}>
							<p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-faint">
								<span
									class="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent-strong"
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
									'mt-2 font-display font-semibold tracking-tight text-ink transition-colors group-hover:text-accent-strong',
									featured ? 'text-3xl sm:text-4xl' : 'text-2xl'
								]}
							>
								{entry.title}
							</h2>
							{#if entry.excerpt}
								<p class={['mt-2 text-pretty text-ink-muted', !featured && 'line-clamp-3']}>
									{entry.excerpt}
								</p>
							{/if}
							<span
								class="mt-3 inline-flex items-center gap-1 text-sm font-medium text-accent"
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
