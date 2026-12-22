<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PhotoDescriptions from '#lib/components/PhotoDescriptions.svelte';
	import { uploadEntryImages, type PhotoUpload } from '#lib/images.ts';
	import { getBrowserSupabase } from '#lib/supabase.ts';

	let { entryId, nextPosition }: { entryId: string; nextPosition: number } = $props();

	let input: HTMLInputElement | undefined = $state();
	let photos: PhotoUpload[] = $state([]);
	let progress: { done: number; total: number } | null = $state(null);
	let errorMessage: string | null = $state(null);

	async function upload() {
		if (photos.length === 0) return;
		errorMessage = null;

		const { error } = await uploadEntryImages(
			getBrowserSupabase(),
			entryId,
			photos,
			nextPosition,
			(done, total) => (progress = { done, total })
		);

		progress = null;
		if (error) {
			errorMessage = error;
			return;
		}

		photos = [];
		if (input) input.value = '';
		await invalidateAll();
	}
</script>

<div class="rounded-xl border border-dashed border-accent-line bg-accent-tint p-4">
	<label class="block">
		<span class="field-label">Añadir fotos</span>
		<input
			bind:this={input}
			type="file"
			accept="image/*"
			multiple
			disabled={progress !== null}
			onchange={(e) =>
				(photos = Array.from(e.currentTarget.files ?? [], (file) => ({ file, alt: '' })))}
			class="file-field"
		/>
	</label>

	<PhotoDescriptions bind:photos />

	{#if errorMessage}
		<p class="mt-3 notice notice-error" role="alert">
			{errorMessage}
		</p>
	{/if}

	<button
		type="button"
		onclick={upload}
		disabled={photos.length === 0 || progress !== null}
		class="btn mt-3 btn-primary"
	>
		{#if progress}
			Subiendo {Math.min(progress.done + 1, progress.total)} de {progress.total}…
		{:else}
			Subir {photos.length || ''} {photos.length === 1 ? 'foto' : 'fotos'}
		{/if}
	</button>
</div>
