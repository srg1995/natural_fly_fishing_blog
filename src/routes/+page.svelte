<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from '#lib/components/Logo.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { ENTRY_TYPES, ENTRY_TYPE_KEYS, ENTRY_VISIBILITIES } from '#lib/entries.ts';
	import { preloadData } from '$app/navigation';
	import { homeQuery } from '#lib/home.ts';
	import { MAX_QUERY_LENGTH } from '#lib/search.ts';
	import { TYPE_DESCRIPTIONS } from '#lib/seo.ts';
	import type { PageData, PageProps } from './$types';

	let { data }: PageProps = $props();

	const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' });

	// Filter links keep the current search, so ?tipo= and ?q= combine. They go back to page 1.
	function homeHref(tipo: string | null, q: string | null, pagina?: number) {
		const query = homeQuery({ tipo, q, pagina });
		return query ? resolve(`/${query}`) : resolve('/');
	}

	// "Ver más": with JS, the next pages are appended below instead of navigating to ?pagina=N.
	// Tied to the `data` they extend, so a new filter or search starts over from what the server sent.
	type Listed = PageData['entries'][number];
	type More = { base: PageData; entries: Listed[]; page: number; hasMore: boolean };
	let more = $state.raw<More | null>(null);
	let loadingMore = $state(false);
	let loadError = $state(false);

	let extra = $derived(more?.base === data ? more : null);
	let entries: Listed[] = $derived(extra ? [...data.entries, ...extra.entries] : data.entries);
	let lastPage = $derived(extra?.page ?? data.page);
	let hasMore = $derived(extra?.hasMore ?? data.hasMore);
	let nextHref = $derived(homeHref(data.type, data.q, lastPage + 1));

	async function loadMore(event: MouseEvent) {
		event.preventDefault();
		if (loadingMore) return;
		loadingMore = true;
		loadError = false;
		const base = data;
		try {
			const result = await preloadData(nextHref);
			if (result.type !== 'loaded' || result.status !== 200) throw new Error();
			const next = result.data as PageData;
			if (base !== data) return;
			// Skip anything already shown, in case an entry was published while reading.
			const seen = new Set(entries.map((entry) => entry.id));
			more = {
				base,
				entries: [
					...(extra?.entries ?? []),
					...next.entries.filter((entry) => !seen.has(entry.id))
				],
				page: next.page,
				hasMore: next.hasMore
			};
		} catch {
			loadError = true;
		} finally {
			loadingMore = false;
		}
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
		title={data.page > 1
			? `${ENTRY_TYPES[data.type].label} · Página ${data.page}`
			: ENTRY_TYPES[data.type].label}
		description={TYPE_DESCRIPTIONS[data.type]}
		canonicalPath={homeHref(data.type, null, data.page)}
	/>
{:else}
	<!-- Every page of the listing is canonical to itself, so crawlers index the older entries too. -->
	<Seo
		title={data.page > 1 ? `Página ${data.page}` : undefined}
		canonicalPath={homeHref(null, null, data.page)}
	/>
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
						: 'border-stone-300 bg-white text-stone-700 hover:border-river-400 hover:text-river-800'
				]}
			>
				{filter.label}
			</a>
		{/each}
	</nav>

	{#if data.entries.length === 0}
		<div class="mt-10 card px-6 py-16 text-center">
			<p class="font-display text-xl text-stone-800" role={data.q ? 'status' : undefined}>
				{#if data.q}
					No hay resultados para «{data.q}»{data.type
						? ` en ${ENTRY_TYPES[data.type].label.toLowerCase()}`
						: ''}.
				{:else}
					{data.type ? 'No hay entradas de este tipo.' : 'Todavía no hay entradas.'}
				{/if}
			</p>
			{#if data.q}
				<p class="mt-2 text-stone-600">Prueba con otras palabras o quita el filtro de tipo.</p>
				<a href={homeHref(data.type, null)} class="mt-3 inline-block link">Quitar la búsqueda</a>
			{:else if data.type}
				<a href={resolve('/')} class="mt-3 inline-block link">Ver todas las entradas</a>
			{/if}
		</div>
	{:else}
		{#if data.q}
			<p class="mt-8 text-stone-600" role="status">
				{data.total}
				{data.total === 1 ? 'resultado' : 'resultados'} para «{data.q}».
				<a href={homeHref(data.type, null)} class="link">Quitar la búsqueda</a>
			</p>
		{/if}
		<ul class="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2">
			{#each entries as entry, i (entry.id)}
				{@const featured = i === 0 && data.page === 1}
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

		{#if hasMore || data.page > 1}
			<nav aria-label="Más entradas" class="mt-12 flex flex-col items-center gap-3">
				{#if hasMore}
					<a
						href={nextHref}
						onclick={loadMore}
						aria-disabled={loadingMore}
						class={['btn btn-secondary', loadingMore && 'pointer-events-none opacity-60']}
					>
						{loadingMore ? 'Cargando…' : 'Ver más'}
					</a>
				{/if}
				{#if loadError}
					<p class="text-sm text-red-700" role="alert">
						No se han podido cargar más entradas. <a href={nextHref} class="link"
							>Ir a la página siguiente</a
						>
					</p>
				{/if}
				{#if data.page > 1}
					<a href={homeHref(data.type, data.q, data.page - 1)} class="text-sm link">
						← Entradas más recientes
					</a>
				{/if}
				<p class="text-sm text-stone-500">
					{entries.length} de {data.total}
					{data.total === 1 ? 'entrada' : 'entradas'}
				</p>
			</nav>
		{/if}
	{/if}
</main>
