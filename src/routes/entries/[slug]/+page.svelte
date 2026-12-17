<script lang="ts">
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import EntryCard from '#lib/components/EntryCard.svelte';
	import ImageCarousel from '#lib/components/ImageCarousel.svelte';
	import ImageUploader from '#lib/components/ImageUploader.svelte';
	import PublicationBadges from '#lib/components/PublicationBadges.svelte';
	import PublicationControls from '#lib/components/PublicationControls.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import YouTubeVideo from '#lib/components/YouTubeVideo.svelte';
	import { ENTRY_TYPES } from '#lib/entries.ts';
	import { metaDescription } from '#lib/seo.ts';
	import { youTubeWatchUrl } from '#lib/youtube.ts';
	import type { PageProps } from './$types';
	import { enhance } from '$app/forms';

	let { data, form }: PageProps = $props();
	let entry = $derived(data.entry);
	let typeInfo = $derived(ENTRY_TYPES[entry.type]);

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

<!-- Only public, published entries belong in search results. -->
<Seo
	title={entry.title}
	description={metaDescription(entry.excerpt)}
	type="article"
	noindex={entry.visibility !== 'public' || entry.status !== 'published'}
	publishedTime={entry.published_at}
	modifiedTime={entry.updated_at}
/>

<article class="mx-auto max-w-3xl px-4 pt-8 pb-6 sm:px-6 sm:pt-12">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<a
			href={resolve('/')}
			class="group inline-flex items-center gap-1 text-sm font-medium text-stone-500 transition-colors hover:text-river-700"
		>
			<span class="transition-transform group-hover:-translate-x-0.5">←</span> Volver al blog
		</a>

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
		<p class="flex flex-wrap items-center gap-2 text-sm text-stone-500">
			<a
				href={resolve(`/?tipo=${entry.type}`)}
				class="rounded-full bg-river-50 px-2.5 py-0.5 text-xs font-medium text-river-800 transition-colors hover:bg-river-100"
			>
				{typeInfo.label}
			</a>
			<time datetime={entry.published_at ?? entry.created_at}>{date}</time>
			{#if data.isSuperadmin || entry.visibility === 'private'}
				<PublicationBadges {entry} />
			{/if}
		</p>
		<h1
			class="mt-4 font-display text-4xl leading-tight font-semibold tracking-tight text-stone-900 sm:text-5xl"
		>
			{entry.title}
		</h1>
		{#if entry.excerpt}
			<p class="mt-4 text-xl text-pretty text-stone-600">{entry.excerpt}</p>
		{/if}
	</header>

	{#if data.images.length > 0}
		<div class="mt-10">
			<ImageCarousel images={data.images} alt={entry.title} />
		</div>
	{/if}

	{#if entry.youtube_id}
		<div class="mt-8">
			<YouTubeVideo id={entry.youtube_id} title="Vídeo: {entry.title}" />
		</div>
	{/if}

	{#if details.length > 0}
		<dl
			class="mt-10 grid gap-x-6 gap-y-4 rounded-2xl border border-river-100 bg-river-50/60 p-5 sm:grid-cols-2 sm:p-6"
		>
			{#each details as detail (detail.label)}
				<div>
					<dt class="text-xs font-semibold tracking-wider text-river-700 uppercase">
						{detail.label}
					</dt>
					<dd class="mt-0.5 text-stone-900">{detail.value}</dd>
				</div>
			{/each}
		</dl>
	{/if}

	{#if data.html}
		<div
			class="prose prose-lg mt-10 max-w-none prose-stone prose-headings:font-display prose-headings:font-semibold prose-a:text-river-700 prose-a:decoration-river-300 prose-a:underline-offset-4 hover:prose-a:decoration-river-600 prose-blockquote:border-river-300 prose-img:rounded-xl"
		>
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- Markdown written by superadmins only (RLS) -->
			{@html data.html}
		</div>
	{/if}

	{#if data.tags.length > 0}
		<ul class="mt-10 flex flex-wrap gap-2" aria-label="Etiquetas">
			{#each data.tags as tag (tag.slug)}
				<li>
					<a
						href={resolve('/etiquetas/[tag]', { tag: tag.slug })}
						class="inline-block rounded-full border border-stone-300 bg-white px-3 py-1 text-sm text-stone-700 transition-colors hover:border-river-400 hover:text-river-800"
					>
						#{tag.name}
					</a>
				</li>
			{/each}
		</ul>
	{/if}

	{#if data.related.length > 0}
		<section class="mt-16 border-t border-stone-200 pt-10" aria-labelledby="relacionadas">
			<h2 id="relacionadas" class="font-display text-2xl font-semibold text-stone-900">
				Te puede interesar
			</h2>
			<ul class="mt-6 grid gap-8 sm:grid-cols-3">
				{#each data.related as related (related.id)}
					<li><EntryCard entry={related} heading="h3" /></li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if data.isSuperadmin}
		<section class="mt-14 space-y-4 card p-5 sm:p-6">
			<div>
				<h2 class="text-lg font-semibold text-stone-900">Fotos</h2>
				<p class="text-sm text-stone-500">La primera foto es la portada.</p>
			</div>

			{#if data.images.length > 0}
				<ul class="grid grid-cols-3 gap-3 sm:grid-cols-4">
					{#each data.images as image, i (image.id)}
						<li class="relative">
							<img
								src={image.url}
								alt=""
								class="aspect-square w-full rounded-lg object-cover ring-1 ring-stone-900/5"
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
								class="absolute top-1.5 right-1.5 rounded-md bg-white/90 px-1.5 py-0.5 text-xs font-medium text-red-700 shadow-sm transition hover:bg-white"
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
						src={photoToDelete.url}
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
			<h2 class="text-lg font-semibold text-stone-900">Vídeo</h2>
			<form method="POST" action="?/guardarVideo" use:enhance class="space-y-3">
				<input type="hidden" name="entryId" value={entry.id} />
				<label class="block">
					<span class="text-sm text-stone-500">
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
					<p class="text-sm text-red-700" role="alert">{form.videoError}</p>
				{/if}
				<button type="submit" class="btn btn-primary">Guardar vídeo</button>
			</form>
		</section>
	{/if}
</article>
