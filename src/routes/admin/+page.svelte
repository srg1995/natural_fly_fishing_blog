<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { resolve } from '$app/paths';
	import PublicationBadges from '#lib/components/PublicationBadges.svelte';
	import { ENTRY_TYPE_KEYS, ENTRY_TYPES } from '#lib/entries.ts';
	import type { ActivityKind } from '#lib/server/dashboard.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' });
	const numberFormat = new Intl.NumberFormat('es-ES');

	const ACTIVITY_LABELS: Record<ActivityKind, string> = {
		created: 'Creada',
		published: 'Publicada',
		updated: 'Editada'
	};

	const card = 'card p-5';
	const cardLabel = 'text-sm text-stone-500 dark:text-stone-400';
	const cardValue =
		'mt-1 font-display text-3xl font-semibold tracking-tight text-stone-900 dark:text-stone-50';
	const cardNote = 'mt-1 text-xs text-stone-500 dark:text-stone-400';
</script>

<Seo title="Panel · Admin" noindex />

<main class="mx-auto max-w-5xl px-4 py-10 sm:px-6">
	<h1
		class="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl dark:text-stone-50"
	>
		Panel de administración
	</h1>
	<p class="mt-1 text-stone-500 dark:text-stone-400">Resumen del blog y accesos rápidos.</p>

	<section aria-labelledby="resumen" class="mt-8">
		<h2 id="resumen" class="sr-only">Resumen</h2>
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			<a
				href={resolve('/admin/entradas')}
				class={[
					card,
					'transition hover:-translate-y-0.5 hover:border-river-300 hover:shadow-md dark:hover:border-river-700'
				]}
			>
				<p class={cardLabel}>Entradas</p>
				<p class={cardValue}>{numberFormat.format(data.entries.total)}</p>
				<p class={cardNote}>{data.entries.createdLast30Days} nuevas en 30 días</p>
			</a>
			<div class={card}>
				<p class={cardLabel}>Publicadas</p>
				<p class={cardValue}>{numberFormat.format(data.entries.published)}</p>
				<p class={cardNote}>
					{data.entries.public} públicas · {data.entries.private} privadas
				</p>
			</div>
			<div class={card}>
				<p class={cardLabel}>Borradores</p>
				<p class={cardValue}>{numberFormat.format(data.entries.drafts)}</p>
				<p class={cardNote}>{data.entries.publishedLast30Days} publicadas en 30 días</p>
			</div>
			<div class={card}>
				<p class={cardLabel}>Usuarios</p>
				{#if data.users}
					<p class={cardValue}>{numberFormat.format(data.users.total)}</p>
					<p class={cardNote}>
						{data.users.readers} lectores · {data.users.superadmins} admin
					</p>
				{:else}
					<p class={cardValue}>—</p>
					<p class={cardNote}>Falta la migración admin_user_stats</p>
				{/if}
			</div>
		</div>
	</section>

	<div class="mt-6 grid gap-6 sm:grid-cols-2">
		<section aria-labelledby="por-tipo" class={card}>
			<h2 id="por-tipo" class="font-semibold text-stone-900 dark:text-stone-50">
				Entradas por tipo
			</h2>
			<ul class="mt-3 space-y-3">
				{#each ENTRY_TYPE_KEYS as key (key)}
					{@const count = data.entries.byType[key]}
					<li>
						<div class="flex justify-between text-sm">
							<a
								href={resolve(`/?tipo=${key}`)}
								class="text-stone-700 hover:text-river-700 hover:underline dark:text-stone-200 dark:hover:text-river-300"
							>
								{ENTRY_TYPES[key].label}
							</a>
							<span class="font-medium text-stone-900 tabular-nums dark:text-stone-50">{count}</span
							>
						</div>
						<div class="mt-1 h-1.5 rounded-full bg-stone-100 dark:bg-stone-800" aria-hidden="true">
							<div
								class="h-full rounded-full bg-river-600 transition-[width] duration-500"
								style:width="{data.entries.total ? (count / data.entries.total) * 100 : 0}%"
							></div>
						</div>
					</li>
				{/each}
			</ul>
		</section>

		<section aria-labelledby="accesos" class={card}>
			<h2 id="accesos" class="font-semibold text-stone-900 dark:text-stone-50">Accesos rápidos</h2>
			<ul class="mt-3 space-y-2 text-sm">
				<li>
					<a href={resolve('/admin/nueva')} class="btn w-full justify-start btn-primary">
						Nueva entrada
					</a>
				</li>
				<li>
					<a href={resolve('/admin/entradas')} class="btn w-full justify-start btn-secondary">
						Gestionar entradas
						{#if data.entries.drafts}
							<span class="text-stone-500 dark:text-stone-400"
								>({data.entries.drafts} borradores)</span
							>
						{/if}
					</a>
				</li>
				<li>
					<a href={resolve('/')} class="btn w-full justify-start btn-secondary"> Ver el blog </a>
				</li>
			</ul>
			<p class="mt-4 text-xs text-stone-500 dark:text-stone-400">
				{#if data.images === null}
					No se han podido contar las fotos.
				{:else}
					{numberFormat.format(data.images)} fotos subidas.
				{/if}
				{#if data.users}
					{data.users.newLast30Days} usuarios nuevos en 30 días.
				{/if}
			</p>
		</section>
	</div>

	<section aria-labelledby="actividad" class="mt-6">
		<h2 id="actividad" class="font-semibold text-stone-900 dark:text-stone-50">
			Actividad reciente
		</h2>
		{#if data.activity.length === 0}
			<p class="mt-3 text-stone-500 dark:text-stone-400">Todavía no hay entradas.</p>
		{:else}
			<ul class="mt-3 divide-y divide-stone-200 overflow-hidden card dark:divide-stone-800">
				{#each data.activity as item (item.entry.id)}
					<li
						class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-stone-50 dark:hover:bg-stone-900"
					>
						<div class="min-w-0">
							<a
								href={resolve('/entries/[slug]', { slug: item.entry.slug })}
								class="font-medium text-stone-900 hover:text-river-700 hover:underline dark:text-stone-50 dark:hover:text-river-300"
							>
								{item.entry.title}
							</a>
							<p class="text-sm text-stone-500 dark:text-stone-400">
								{ACTIVITY_LABELS[item.kind]} el {dateFormat.format(new Date(item.at))} ·
								{ENTRY_TYPES[item.entry.type].label}
							</p>
						</div>
						<PublicationBadges entry={item.entry} />
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</main>
