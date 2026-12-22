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
	const cardLabel = 'text-sm text-ink-faint';
	const cardValue = 'mt-1 font-display text-3xl font-semibold tracking-tight text-ink';
	const cardNote = 'mt-1 text-xs text-ink-faint';
</script>

<Seo title="Panel · Admin" noindex />

<main class="mx-auto max-w-5xl px-4 py-10 sm:px-6">
	<h1 class="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
		Panel de administración
	</h1>
	<p class="mt-1 text-ink-faint">Resumen del blog y accesos rápidos.</p>

	<section aria-labelledby="resumen" class="mt-8">
		<h2 id="resumen" class="sr-only">Resumen</h2>
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			<a
				href={resolve('/admin/entradas')}
				class={[card, 'transition hover:-translate-y-0.5 hover:border-accent-line hover:shadow-md']}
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
			<h2 id="por-tipo" class="font-semibold text-ink">Entradas por tipo</h2>
			<ul class="mt-3 space-y-3">
				{#each ENTRY_TYPE_KEYS as key (key)}
					{@const count = data.entries.byType[key]}
					<li>
						<div class="flex justify-between text-sm">
							<a
								href={resolve(`/?tipo=${key}`)}
								class="text-ink-soft hover:text-accent hover:underline"
							>
								{ENTRY_TYPES[key].label}
							</a>
							<span class="font-medium text-ink tabular-nums">{count}</span>
						</div>
						<div class="mt-1 h-1.5 rounded-full bg-muted" aria-hidden="true">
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
			<h2 id="accesos" class="font-semibold text-ink">Accesos rápidos</h2>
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
							<span class="text-ink-faint">({data.entries.drafts} borradores)</span>
						{/if}
					</a>
				</li>
				<li>
					<a href={resolve('/')} class="btn w-full justify-start btn-secondary"> Ver el blog </a>
				</li>
			</ul>
			<p class="mt-4 text-xs text-ink-faint">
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
		<h2 id="actividad" class="font-semibold text-ink">Actividad reciente</h2>
		{#if data.activity.length === 0}
			<p class="mt-3 text-ink-faint">Todavía no hay entradas.</p>
		{:else}
			<ul class="mt-3 divide-y divide-line overflow-hidden card">
				{#each data.activity as item (item.entry.id)}
					<li
						class="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-canvas"
					>
						<div class="min-w-0">
							<a
								href={resolve('/entradas/[slug]', { slug: item.entry.slug })}
								class="font-medium text-ink hover:text-accent hover:underline"
							>
								{item.entry.title}
							</a>
							<p class="text-sm text-ink-faint">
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
