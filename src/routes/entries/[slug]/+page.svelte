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
	import { IMAGE_ALT_MAX, IMAGE_CAPTION_MAX } from '#lib/image-text.ts';
	import { metaDescription } from '#lib/seo.ts';
	import { coverTransitionName } from '#lib/view-transitions.ts';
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
			<PublicationControls {entry} />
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

	{#if data.isSuperadmin}
		<section class="mt-14 space-y-4 card p-5 sm:p-6">
			<div>
				<h2 class="text-lg font-semibold text-stone-900">Fotos</h2>
				<p class="text-sm text-stone-500">La primera foto es la portada.</p>
			</div>

			{#if data.images.length > 0}
				<ul class="grid gap-4 sm:grid-cols-2">
					{#each data.images as image, i (image.id)}
						<li class="space-y-2">
							<div class="relative">
								<img
									src={image.src}
									srcset={image.srcset || undefined}
									sizes="(min-width: 640px) 340px, 100vw"
									width="600"
									height="400"
									alt=""
									loading="lazy"
									class="aspect-[3/2] w-full rounded-lg object-cover ring-1 ring-stone-900/5"
								/>
								<span class="absolute top-1.5 left-1.5 flex flex-wrap gap-1">
									{#if i === 0}
										<span
											class="rounded-md bg-river-800/90 px-1.5 py-0.5 text-xs font-medium text-white"
										>
											Portada
										</span>
									{/if}
									{#if !image.alt}
										<span
											class="rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900"
										>
											Sin texto alternativo
										</span>
									{/if}
								</span>
								<button
									type="button"
									onclick={() => {
										photoToDelete = image;
										deleteDialogOpen = true;
									}}
									aria-label="Borrar foto {i + 1}"
									class="absolute top-1.5 right-1.5 rounded-md bg-white/90 px-1.5 py-0.5 text-xs font-medium text-red-700 shadow-sm transition hover:bg-white"
								>
									Borrar
								</button>
							</div>

							<form
								method="POST"
								action="?/guardarFoto"
								use:enhance={() =>
									({ update }) =>
										update({ reset: false })}
								class="space-y-2"
							>
								<input type="hidden" name="imageId" value={image.id} />
								<label class="block">
									<span class="field-label">Texto alternativo de la foto {i + 1}</span>
									<textarea
										name="alt"
										rows="2"
										maxlength={IMAGE_ALT_MAX}
										value={image.alt ?? ''}
										placeholder="Qué se ve en la foto"
										class="field"></textarea>
								</label>
								<label class="block">
									<span class="field-label">Pie de foto (opcional)</span>
									<input
										name="caption"
										type="text"
										maxlength={IMAGE_CAPTION_MAX}
										value={image.caption ?? ''}
										class="field"
									/>
								</label>
								{#if form?.photoId === image.id && form?.photoError}
									<p class="text-sm text-red-700" role="alert">{form.photoError}</p>
								{/if}
								<div class="flex items-center gap-3">
									<button type="submit" class="btn btn-secondary">Guardar descripción</button>
									{#if form?.photoId === image.id && form?.photoSaved}
										<span class="text-sm text-stone-600" role="status">Guardada</span>
									{/if}
								</div>
							</form>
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
