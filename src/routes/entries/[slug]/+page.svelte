<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import ImageCarousel from '#lib/components/ImageCarousel.svelte';
	import ImageUploader from '#lib/components/ImageUploader.svelte';
	import PublicationBadges from '#lib/components/PublicationBadges.svelte';
	import PublicationControls from '#lib/components/PublicationControls.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import YouTubeVideo from '#lib/components/YouTubeVideo.svelte';
	import { ENTRY_TYPES } from '#lib/entries.ts';
	import { metaDescription } from '#lib/seo.ts';
	import { coverTransitionName } from '#lib/view-transitions.ts';
	import { youTubeWatchUrl } from '#lib/youtube.ts';
	import type { PageProps } from './$types';
	import { enhance } from '$app/forms';

	let { data, form }: PageProps = $props();
	let entry = $derived(data.entry);
	let typeInfo = $derived(ENTRY_TYPES[entry.type]);
	let isPublic = $derived(entry.visibility === 'public' && entry.status === 'published');

	let breadcrumbs = $derived([
		{ name: 'Inicio', url: resolve('/') },
		{ name: typeInfo.label, url: resolve(`/?tipo=${entry.type}`) },
		{ name: entry.title, url: resolve('/entries/[slug]', { slug: entry.slug }) }
	]);

	// Fly-tying entries are also described as a HowTo: materials and the numbered steps.
	let howTo = $derived.by(() => {
		if (entry.type !== 'montaje_moscas') return undefined;
		const materials = data.detail?.materials;
		const flyName = data.detail?.fly_name;
		return {
			name: typeof flyName === 'string' && flyName ? flyName : entry.title,
			supplies: Array.isArray(materials) ? materials.map(String) : [],
			steps: data.howToSteps
		};
	});

	const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long' });
	// Plain dates (YYYY-MM-DD) are formatted in UTC so they don't shift a day in negative offsets.
	const dayFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' });

	let date = $derived(dateFormat.format(new Date(entry.published_at ?? entry.created_at)));

	let photoToDelete: (typeof data.images)[number] | null = $state(null);
	let deleteDialogOpen = $state(false);

	let details = $derived(
		typeInfo.fields
			.map((field) => {
				const value = data.detail?.[field.name];
				if (value == null || (Array.isArray(value) && value.length === 0)) return null;
				const shown =
					field.kind === 'date'
						? dayFormat.format(new Date(String(value)))
						: Array.isArray(value)
							? value.join(', ')
							: String(value);
				return { label: field.label, value: shown };
			})
			.filter((detail) => detail !== null)
	);
</script>

<!-- Only public, published entries belong in search results (and have a share image). -->
<Seo
	title={entry.title}
	description={metaDescription(entry.excerpt)}
	type="article"
	noindex={!isPublic}
	publishedTime={entry.published_at}
	modifiedTime={entry.updated_at}
	image={isPublic
		? {
				// ?v= changes when the entry is edited, so networks and the CDN fetch the new image.
				src: `${resolve('/entries/[slug]/og.png', { slug: entry.slug })}?v=${Date.parse(entry.updated_at)}`,
				alt: `${typeInfo.label}: ${entry.title}`
			}
		: undefined}
	{breadcrumbs}
	{howTo}
/>

<article class="mx-auto max-w-3xl px-4 pt-8 pb-6 sm:px-6 sm:pt-12">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<!-- Same trail as the BreadcrumbList data in <Seo>. -->
		<nav aria-label="Migas de pan" class="min-w-0 text-sm">
			<ol class="flex items-center gap-1.5 text-ink-faint">
				{#each breadcrumbs as crumb, i (crumb.url)}
					{#if i > 0}
						<li aria-hidden="true" class="text-line-strong">›</li>
					{/if}
					{#if i < breadcrumbs.length - 1}
						<li class="shrink-0">
							<a href={crumb.url} class="font-medium transition-colors hover:text-accent"
								>{crumb.name}</a
							>
						</li>
					{:else}
						<li aria-current="page" class="truncate text-ink-soft">{crumb.name}</li>
					{/if}
				{/each}
			</ol>
		</nav>

		{#if data.isSuperadmin}
			<div class="flex flex-wrap items-center gap-2">
				<PublicationControls {entry} />
				<a
					href={resolve('/admin/entradas/[id]/editar', { id: entry.id })}
					class="btn btn-secondary btn-sm"
				>
					Editar
				</a>
			</div>
		{/if}
	</div>
	{#if form?.message}
		<p class="mt-3 notice notice-error" role="alert">
			{form.message}
		</p>
	{/if}

	<header class="mt-8">
		<p class="flex flex-wrap items-center gap-2 text-sm text-ink-faint">
			<a
				href={resolve(`/?tipo=${entry.type}`)}
				class="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent-strong transition-colors hover:bg-accent-soft-hover"
			>
				{typeInfo.label}
			</a>
			<time datetime={entry.published_at ?? entry.created_at}>{date}</time>
			{#if data.isSuperadmin || entry.visibility === 'private'}
				<PublicationBadges {entry} />
			{/if}
		</p>
		<h1
			class="mt-4 font-display text-4xl leading-tight font-semibold tracking-tight text-ink sm:text-5xl"
		>
			{entry.title}
		</h1>
		{#if entry.excerpt}
			<p class="mt-4 text-xl text-pretty text-ink-muted">{entry.excerpt}</p>
		{/if}
	</header>

	{#if data.images.length > 0}
		<div class="mt-10">
			<ImageCarousel
				images={data.images}
				alt={entry.title}
				coverTransitionName={coverTransitionName(entry.id)}
			/>
		</div>
	{/if}

	{#if entry.youtube_id}
		<div class="mt-8">
			<YouTubeVideo id={entry.youtube_id} title="Vídeo: {entry.title}" />
		</div>
	{/if}

	{#if details.length > 0}
		<dl
			class="mt-10 grid gap-x-6 gap-y-4 rounded-2xl border border-accent-edge bg-accent-tint p-5 sm:grid-cols-2 sm:p-6"
		>
			{#each details as detail (detail.label)}
				<div>
					<dt class="text-xs font-semibold tracking-wider text-accent uppercase">
						{detail.label}
					</dt>
					<dd class="mt-0.5 text-ink">{detail.value}</dd>
				</div>
			{/each}
		</dl>
	{/if}

	{#if data.html}
		<div
			class="prose prose-lg mt-10 max-w-none prose-theme prose-headings:font-display prose-headings:font-semibold prose-a:text-accent prose-a:decoration-accent-line prose-a:underline-offset-4 hover:prose-a:decoration-accent prose-blockquote:border-accent-line prose-img:rounded-xl"
		>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- Markdown written by superadmins only (RLS) -->
			{@html data.html}
		</div>
	{/if}

	{#if data.isSuperadmin}
		<section class="mt-14 space-y-4 card p-5 sm:p-6">
			<div>
				<h2 class="text-lg font-semibold text-ink">Fotos</h2>
				<p class="text-sm text-ink-faint">La primera foto es la portada.</p>
			</div>

			{#if data.images.length > 0}
				<ul class="grid grid-cols-3 gap-3 sm:grid-cols-4">
					{#each data.images as image, i (image.id)}
						<li class="relative">
							<img
								src={image.src}
								srcset={image.srcset || undefined}
								sizes="(min-width: 640px) 180px, 33vw"
								width="400"
								height="400"
								alt=""
								loading="lazy"
								class="aspect-square w-full rounded-lg object-cover ring-1 ring-edge"
							/>
							{#if i === 0}
								<span
									class="absolute top-1.5 left-1.5 rounded-md bg-river-800/90 px-1.5 py-0.5 text-xs font-medium text-white"
								>
									Portada
								</span>
							{/if}
							<button
								type="button"
								onclick={() => {
									photoToDelete = image;
									deleteDialogOpen = true;
								}}
								aria-label="Borrar foto"
								class="absolute top-1.5 right-1.5 rounded-md bg-surface/90 px-1.5 py-0.5 text-xs font-medium text-danger shadow-sm transition hover:bg-surface"
							>
								Borrar
							</button>
						</li>
					{/each}
				</ul>
			{/if}

			<ConfirmDialog
				bind:open={deleteDialogOpen}
				title="¿Borrar esta foto?"
				confirmLabel="Borrar foto"
				action="?/borrarFoto"
				fields={{ imageId: photoToDelete?.id ?? '' }}
			>
				{#if photoToDelete}
					<img
						src={photoToDelete.src}
						srcset={photoToDelete.srcset || undefined}
						sizes="28rem"
						alt=""
						class="mb-4 aspect-[3/2] w-full rounded-lg object-cover"
					/>
				{/if}
				<p>Se borrará de la entrada y del almacenamiento. No se puede deshacer.</p>
				{#if photoToDelete && photoToDelete.id === data.images[0]?.id && data.images.length > 1}
					<p class="mt-2">Es la portada: la siguiente foto pasará a serlo.</p>
				{/if}
			</ConfirmDialog>

			<ImageUploader entryId={entry.id} nextPosition={data.nextImagePosition} />
		</section>

		<section class="mt-6 space-y-4 card p-5 sm:p-6">
			<h2 class="text-lg font-semibold text-ink">Vídeo</h2>
			<form method="POST" action="?/guardarVideo" use:enhance class="space-y-3">
				<input type="hidden" name="entryId" value={entry.id} />
				<label class="block">
					<span class="text-sm text-ink-faint">
						Enlace de YouTube. Déjalo vacío para quitar el vídeo.
					</span>
					<input
						name="video"
						type="url"
						value={form?.video ?? (entry.youtube_id ? youTubeWatchUrl(entry.youtube_id) : '')}
						placeholder="https://www.youtube.com/watch?v=…"
						class="field"
					/>
				</label>
				{#if form?.videoError}
					<p class="text-sm text-danger" role="alert">{form.videoError}</p>
				{/if}
				<button type="submit" class="btn btn-primary">Guardar vídeo</button>
			</form>
		</section>
	{/if}
</article>
