<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { resolve } from '$app/paths';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import EntryFields from '#lib/components/EntryFields.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	// After a failed save the form shows what was sent, not what is stored.
	let values: Record<string, string> = $derived(form?.values ?? data.values);
	let errors: Record<string, string> = $derived(form?.errors ?? {});
	let submitting = $state(false);
	let deleteDialogOpen = $state(false);

	const save: SubmitFunction = () => {
		submitting = true;
		return async ({ update }) => {
			await update({ reset: false });
			submitting = false;
		};
	};
</script>

<Seo title="Editar «{data.entry.title}» · Admin" noindex />

<main class="mx-auto max-w-5xl px-4 py-10 sm:px-6">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<h1 class="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
			Editar entrada
		</h1>
		<a href={resolve('/entries/[slug]', { slug: data.entry.slug })} class="link">Ver la entrada</a>
	</div>

	{#key form}
		<form method="POST" action="?/guardar" use:enhance={save} class="mt-6 space-y-6 card p-6">
			{#if form?.message}
				<p class="notice notice-error" role="alert">{form.message}</p>
			{/if}

			<EntryFields {values} {errors} currentSlug={data.entry.slug} />

			<p class="text-sm text-stone-500">
				Las fotos y el vídeo se gestionan desde la propia entrada.
			</p>

			<div class="flex flex-wrap items-center justify-between gap-3">
				<button type="button" onclick={() => (deleteDialogOpen = true)} class="btn btn-danger">
					Borrar entrada
				</button>
				<div class="flex gap-2">
					<a href={resolve('/admin/entradas')} class="btn btn-ghost">Cancelar</a>
					<button type="submit" disabled={submitting} class="btn btn-primary">
						{submitting ? 'Guardando…' : 'Guardar cambios'}
					</button>
				</div>
			</div>
		</form>
	{/key}

	<ConfirmDialog
		bind:open={deleteDialogOpen}
		title="¿Borrar esta entrada?"
		confirmLabel="Borrar entrada"
		action="?/borrar"
		fields={{}}
	>
		<p>
			Se borrarán <strong>«{data.entry.title}»</strong>, sus datos y todas sus fotos. No se puede
			deshacer.
		</p>
	</ConfirmDialog>
</main>
