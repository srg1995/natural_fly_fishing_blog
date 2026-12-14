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

	const card = 'rounded-xl border border-stone-200 bg-white p-4';
	const cardLabel = 'text-sm text-stone-500';
	const cardValue = 'mt-1 text-3xl font-semibold tracking-tight text-stone-900';
	const cardNote = 'mt-1 text-xs text-stone-500';
</script>

<Seo title="Panel · Admin" noindex />

<main class="mx-auto max-w-3xl px-4 py-10">
	<h1 class="text-3xl font-bold tracking-tight text-stone-900">Panel de administración</h1>
	<p class="mt-1 text-stone-500">Resumen del blog y accesos rápidos.</p>

	<section aria-labelledby="resumen" class="mt-8">
		<h2 id="resumen" class="sr-only">Resumen</h2>
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			<a href={resolve('/admin/entradas')} class={[card, 'hover:border-stone-400']}>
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
			<h2 id="por-tipo" class="font-semibold text-stone-900">Entradas por tipo</h2>
			<ul class="mt-3 space-y-3">
				{#each ENTRY_TYPE_KEYS as key (key)}
					{@const count = data.entries.byType[key]}
					<li>
						<div class="flex justify-between text-sm">
							<a
								href={resolve(`/?tipo=${key}`)}
								class="text-stone-700 hover:text-stone-900 hover:underline"
							>
								{ENTRY_TYPES[key].label}
							</a>
							<span class="font-medium text-stone-900 tabular-nums">{count}</span>
						</div>
						<div class="mt-1 h-1.5 rounded-full bg-stone-100" aria-hidden="true">
							<div
								class="h-full rounded-full bg-stone-700"
								style:width="{data.entries.total ? (count / data.entries.total) * 100 : 0}%"
							></div>
						</div>
					</li>
				{/each}
			</ul>
		</section>

		<section aria-labelledby="accesos" class={card}>
			<h2 id="accesos" class="font-semibold text-stone-900">Accesos rápidos</h2>
			<ul class="mt-3 space-y-2 text-sm">
				<li>
					<a
						href={resolve('/admin/nueva')}
						class="block rounded-md bg-stone-900 px-3 py-2 font-medium text-white hover:bg-stone-700"
					>
						Nueva entrada
					</a>
				</li>
				<li>
					<a
						href={resolve('/admin/entradas')}
						class="block rounded-md border border-stone-200 px-3 py-2 font-medium text-stone-700 hover:border-stone-400 hover:text-stone-900"
					>
						Gestionar entradas
						{#if data.entries.drafts}
							<span class="text-stone-500">({data.entries.drafts} borradores)</span>
						{/if}
					</a>
				</li>
				<li>
					<a
						href={resolve('/')}
						class="block rounded-md border border-stone-200 px-3 py-2 font-medium text-stone-700 hover:border-stone-400 hover:text-stone-900"
					>
						Ver el blog
					</a>
				</li>
			</ul>
			<p class="mt-4 text-xs text-stone-500">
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
		<h2 id="actividad" class="font-semibold text-stone-900">Actividad reciente</h2>
		{#if data.activity.length === 0}
			<p class="mt-3 text-stone-500">Todavía no hay entradas.</p>
		{:else}
			<ul class="mt-3 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
				{#each data.activity as item (item.entry.id)}
					<li class="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
						<div class="min-w-0">
							<a
								href={resolve('/entries/[slug]', { slug: item.entry.slug })}
								class="font-medium text-stone-900 hover:underline"
							>
								{item.entry.title}
							</a>
							<p class="text-sm text-stone-500">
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
