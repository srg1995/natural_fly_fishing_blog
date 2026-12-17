<script lang="ts">
	import Seo from '#lib/components/Seo.svelte';
	import { enhance, type SubmitFunction } from '$app/forms';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import EntryFields from '#lib/components/EntryFields.svelte';
	import { ENTRY_TYPES, ENTRY_TYPE_KEYS } from '#lib/entries.ts';
	import { uploadEntryImages } from '#lib/images.ts';
	import { getBrowserSupabase } from '#lib/supabase.ts';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	let mode = $derived(form?.mode ?? 'formulario');
	let values: Record<string, string> = $derived(form?.values ?? {});
	let errors: Record<string, string> = $derived(form?.errors ?? {});
	let submitting = $state(false);
	let photoCount = $state(0);
	let uploadProgress: { done: number; total: number } | null = $state(null);

	const example = `---
type: montaje_moscas
title: Pardón en CDC
slug: pardon-en-cdc            # opcional, se genera del título
excerpt: Una seca sencilla para las tardes de mayo.
status: draft                  # draft | published
visibility: private            # private (con sesión) | public (cualquiera)
published_at: 2026-05-12       # opcional
video: https://youtu.be/…      # opcional, enlace de YouTube
tags: [seca, trucha común]     # opcional, etiquetas
fly_name: Pardón CDC
fly_pattern: seca
hook_size: 16
target_species: trucha común
materials: [hilo 8/0 marrón, CDC natural, cola de gallo de León]
---

El cuerpo de la entrada en **Markdown**.`;

	function withPending() {
		submitting = true;
		return async ({ update }: { update: (opts?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: false });
			submitting = false;
		};
	}

	// Photos aren't sent to the action: once the entry exists, they go from the browser straight to Storage.
	const submitEntry: SubmitFunction = ({ formData }) => {
		submitting = true;
		const photos = formData
			.getAll('images')
			.filter((file): file is File => file instanceof File && file.size > 0);
		formData.delete('images');

		return async ({ result, update }) => {
			const created = result.type === 'success' ? result.data?.created : undefined;
			if (!created) {
				await update({ reset: false });
				submitting = false;
				return;
			}

			const { id, slug } = created as { id: string; slug: string };
			if (photos.length > 0) {
				const { error } = await uploadEntryImages(
					getBrowserSupabase(),
					id,
					photos,
					0,
					(done, total) => (uploadProgress = { done, total })
				);
				if (error)
					alert(
						`La entrada se ha creado, pero las fotos no: ${error}\nPuedes subirlas desde la entrada.`
					);
			}
			await goto(resolve('/entries/[slug]', { slug }));
		};
	};
</script>

<Seo title="Nueva entrada · Admin" noindex />

<main class="mx-auto max-w-5xl px-4 py-10 sm:px-6">
	<h1 class="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
		Nueva entrada
	</h1>

	<div class="mt-6 flex gap-1 border-b border-stone-200" role="tablist">
		{#each [['formulario', 'Formulario'], ['archivo', 'Archivo Markdown']] as const as [key, label] (key)}
			<button
				type="button"
				role="tab"
				aria-selected={mode === key}
				onclick={() => (mode = key)}
				class={[
					'-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors',
					mode === key
						? 'border-river-700 text-river-800'
						: 'border-transparent text-stone-500 hover:text-stone-800'
				]}
			>
				{label}
			</button>
		{/each}
	</div>

	<section class={['mt-6 space-y-6', mode !== 'archivo' && 'hidden']}>
		<form
			method="POST"
			action="?/importar"
			enctype="multipart/form-data"
			use:enhance={withPending}
			class="space-y-4 card p-6"
		>
			<label class="block">
				<span class="field-label">Archivo .md</span>
				<input
					type="file"
					name="file"
					accept=".md,.markdown,text/markdown"
					required
					class="file-field"
				/>
			</label>
			{#if form?.importError}
				<p class="notice notice-error" role="alert">
					{form.importError}
				</p>
			{/if}
			<p class="text-sm text-stone-500">
				Se cargará en el formulario para que lo revises antes de guardar.
			</p>
			<button type="submit" disabled={submitting} class="btn btn-primary">
				{submitting ? 'Importando…' : 'Importar'}
			</button>
		</form>

		<div class="prose prose-sm max-w-none prose-stone">
			<h2>Formato del archivo</h2>
			<p>
				Los campos van en un bloque <em>frontmatter</em> YAML al principio y el resto del archivo es
				el cuerpo. Si no hay <code>title</code>, se usa el primer <code># Título</code>.
			</p>
			<pre><code>{example}</code></pre>
			<h3>Campos de cada tipo</h3>
			<ul>
				{#each ENTRY_TYPE_KEYS as key (key)}
					<li>
						<code>{key}</code> ({ENTRY_TYPES[key].label}):
						{#each ENTRY_TYPES[key].fields as field, i (field.name)}
							<code>{field.name}</code>{#if 'required' in field && field.required}*{/if}{i <
							ENTRY_TYPES[key].fields.length - 1
								? ', '
								: ''}
						{/each}
					</li>
				{/each}
			</ul>
			<p>* obligatorio. Las listas pueden ir como <code>[a, b]</code> o separadas por comas.</p>
		</div>
	</section>

	<div class={[mode !== 'formulario' && 'hidden']}>
		{#key form}
			<form
				method="POST"
				action="?/crear"
				enctype="multipart/form-data"
				use:enhance={submitEntry}
				class="mt-6 space-y-6 card p-6"
			>
				{#if form?.created}
					<p class="notice notice-success">
						Entrada creada.
						<a href={resolve('/entries/[slug]', { slug: form.created.slug })} class="link">Verla</a>
					</p>
				{/if}
				{#if form?.importedFrom}
					<p class="notice notice-info">
						Importado de <strong>{form.importedFrom}</strong>. Revisa los campos y guarda.
					</p>
				{/if}
				{#if form?.message}
					<p class="notice notice-error" role="alert">
						{form.message}
					</p>
				{/if}

				<EntryFields {values} {errors} />

				<label class="block">
					<span class="field-label">Fotos</span>
					<input
						type="file"
						name="images"
						accept="image/*"
						multiple
						onchange={(e) => (photoCount = e.currentTarget.files?.length ?? 0)}
						class="file-field"
					/>
					<span class="mt-1 block text-sm text-stone-500">
						{photoCount > 0
							? `${photoCount} ${photoCount === 1 ? 'foto' : 'fotos'}. La primera será la portada.`
							: 'Opcional. La primera será la portada; luego puedes añadir más desde la entrada.'}
					</span>
				</label>

				<div class="flex justify-end">
					<button type="submit" disabled={submitting} class="btn btn-primary">
						{#if uploadProgress}
							Subiendo foto {Math.min(uploadProgress.done + 1, uploadProgress.total)} de {uploadProgress.total}…
						{:else}
							{submitting ? 'Guardando…' : 'Guardar entrada'}
						{/if}
					</button>
				</div>
			</form>
		{/key}
	</div>
</main>
