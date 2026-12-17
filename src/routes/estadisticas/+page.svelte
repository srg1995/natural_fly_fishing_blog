<script lang="ts">
	import { resolve } from '$app/paths';
	import PlacesMap from '#lib/components/PlacesMap.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let stats = $derived(data.stats);

	const dayFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' });
	const MONTH_NAMES = [
		'enero',
		'febrero',
		'marzo',
		'abril',
		'mayo',
		'junio',
		'julio',
		'agosto',
		'septiembre',
		'octubre',
		'noviembre',
		'diciembre'
	];

	let maxFish = $derived(Math.max(1, ...stats.catchesByMonth.map((month) => month.fish)));
	let maxSpecies = $derived(Math.max(1, ...stats.topSpecies.map((item) => item.days)));
	let period = $derived(data.year === null ? 'Todos los años' : String(data.year));

	function yearHref(year: number | null) {
		return resolve(`/estadisticas?anio=${year ?? 'todos'}`);
	}
</script>

<Seo
	title="Estadísticas de pesca"
	description="Capturas por mes, especies más pescadas, campeonatos y mapa de escenarios."
	noindex={Boolean(data.user)}
/>

<main class="mx-auto max-w-5xl px-4 pt-10 pb-6 sm:px-6 sm:pt-16">
	<p class="text-sm font-semibold tracking-wider text-river-700 uppercase">Diario de pesca</p>
	<h1 class="mt-2 font-display text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
		Estadísticas
	</h1>

	{#if data.years.length === 0}
		<div class="mt-10 card px-6 py-16 text-center">
			<p class="font-display text-xl text-stone-800">Todavía no hay jornadas que contar.</p>
		</div>
	{:else}
		<nav aria-label="Elegir año" class="mt-8 flex flex-wrap gap-2">
			{#each [...data.years, null] as year (year ?? 'todos')}
				<a
					href={yearHref(year)}
					aria-current={data.year === year ? 'page' : undefined}
					data-sveltekit-reset="false"
					class={[
						'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
						data.year === year
							? 'border-river-700 bg-river-700 text-white shadow-sm'
							: 'border-stone-300 bg-white text-stone-700 hover:border-river-400 hover:text-river-800'
					]}
				>
					{year ?? 'Todos'}
				</a>
			{/each}
		</nav>

		<dl class="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
			{#each [['Salidas', stats.totals.outings], ['Jornadas de pesca', stats.totals.fishingDays], ['Capturas', stats.totals.fish], ['Campeonatos', stats.totals.championships]] as const as [label, value] (label)}
				<div class="card p-4">
					<dt class="text-sm text-stone-500">{label}</dt>
					<dd class="mt-1 font-display text-3xl font-semibold text-stone-900">{value}</dd>
				</div>
			{/each}
		</dl>

		<section class="mt-12" aria-labelledby="por-mes">
			<h2 id="por-mes" class="font-display text-2xl font-semibold text-stone-900">
				Capturas por mes <span class="text-base font-normal text-stone-500">· {period}</span>
			</h2>
			<p class="mt-1 text-sm text-stone-500">Jornadas de pesca libre.</p>
			<!-- A list, not a canvas: each bar carries its number as text, so it reads without the chart. -->
			<ol class="mt-6 grid h-56 grid-cols-12 items-end gap-1.5 sm:gap-3">
				{#each stats.catchesByMonth as month, i (month.label)}
					<li
						class="flex h-full flex-col items-center justify-end gap-1"
						title="{MONTH_NAMES[i]}: {month.fish} capturas en {month.days} {month.days === 1
							? 'jornada'
							: 'jornadas'}"
					>
						<span class="text-xs font-medium text-stone-700 tabular-nums">
							{month.fish > 0 ? month.fish : ''}
						</span>
						<span
							class="w-full max-w-10 rounded-t bg-river-600"
							style:height="{(month.fish / maxFish) * 100}%"
						></span>
						<span class="text-xs text-stone-500">
							<abbr title={MONTH_NAMES[i]} class="no-underline">{month.label}</abbr>
						</span>
					</li>
				{/each}
			</ol>
		</section>

		<div class="mt-12 grid gap-12 md:grid-cols-2">
			<section aria-labelledby="especies">
				<h2 id="especies" class="font-display text-2xl font-semibold text-stone-900">
					Especies más pescadas
				</h2>
				<p class="mt-1 text-sm text-stone-500">Jornadas en las que salió cada especie.</p>
				{#if stats.topSpecies.length === 0}
					<p class="mt-6 text-stone-500">Sin especies anotadas.</p>
				{:else}
					<ol class="mt-6 space-y-3">
						{#each stats.topSpecies as item (item.name)}
							<li class="grid grid-cols-[8rem_1fr_2rem] items-center gap-3 text-sm">
								<span class="truncate text-stone-700 first-letter:uppercase">{item.name}</span>
								<span class="h-3 rounded-r bg-stone-100">
									<span
										class="block h-full rounded-r bg-river-600"
										style:width="{(item.days / maxSpecies) * 100}%"
									></span>
								</span>
								<span class="text-right font-medium text-stone-700 tabular-nums">{item.days}</span>
							</li>
						{/each}
					</ol>
				{/if}
			</section>

			<section aria-labelledby="campeonatos">
				<h2 id="campeonatos" class="font-display text-2xl font-semibold text-stone-900">
					Puestos en campeonatos
				</h2>
				{#if stats.championships.length === 0}
					<p class="mt-6 text-stone-500">Ningún campeonato en {period.toLowerCase()}.</p>
				{:else}
					<table class="mt-6 w-full text-left text-sm">
						<thead class="border-b border-stone-200 text-stone-500">
							<tr>
								<th class="py-2 font-medium">Competición</th>
								<th class="py-2 font-medium">Fecha</th>
								<th class="py-2 text-right font-medium">Puesto</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-stone-100">
							{#each stats.championships as item (item.slug)}
								<tr>
									<td class="py-2">
										<a href={resolve('/entries/[slug]', { slug: item.slug })} class="link">
											{item.name}
										</a>
									</td>
									<td class="py-2 text-stone-600">{dayFormat.format(new Date(item.date))}</td>
									<td class="py-2 text-right text-stone-900 tabular-nums">
										{#if item.position}
											{item.position}º<span class="text-stone-500"
												>{item.participants ? ` de ${item.participants}` : ''}</span
											>
										{:else}
											—
										{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				{/if}
			</section>
		</div>

		<section class="mt-12" aria-labelledby="mapa">
			<h2 id="mapa" class="font-display text-2xl font-semibold text-stone-900">
				Mapa de escenarios
			</h2>
			<p class="mt-1 text-sm text-stone-500">
				{stats.points.length}
				{stats.points.length === 1 ? 'salida' : 'salidas'} con ubicación. Los círculos grandes son ubicaciones
				aproximadas.
			</p>
			<div class="mt-6">
				<PlacesMap
					points={stats.points}
					entryHref={(slug) => resolve('/entries/[slug]', { slug })}
				/>
			</div>
		</section>
	{/if}
</main>
