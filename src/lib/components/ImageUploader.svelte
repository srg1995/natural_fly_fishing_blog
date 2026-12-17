<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { uploadEntryImages } from '#lib/images.ts';
	import { getBrowserSupabase } from '#lib/supabase.ts';

	let { entryId, nextPosition }: { entryId: string; nextPosition: number } = $props();

	let input: HTMLInputElement | undefined = $state();
	let files: File[] = $state([]);
	let progress: { done: number; total: number } | null = $state(null);
	let errorMessage: string | null = $state(null);

	async function upload() {
		if (files.length === 0) return;
		errorMessage = null;

		const { error } = await uploadEntryImages(
			getBrowserSupabase(),
			entryId,
			files,
			nextPosition,
			(done, total) => (progress = { done, total })
		);

		progress = null;
		if (error) {
			errorMessage = error;
			return;
		}

		files = [];
		if (input) input.value = '';
		await invalidateAll();
	}
</script>

<div
	class="rounded-xl border border-dashed border-river-300 bg-river-50/40 p-4 dark:border-river-700 dark:bg-river-950/30"
>
	<label class="block">
		<span class="field-label">Añadir fotos</span>
		<input
			bind:this={input}
			type="file"
			accept="image/*"
			multiple
			disabled={progress !== null}
			onchange={(e) => (files = Array.from(e.currentTarget.files ?? []))}
			class="file-field"
		/>
	</label>

	{#if errorMessage}
		<p class="mt-3 notice notice-error" role="alert">
			{errorMessage}
		</p>
	{/if}

	<button
		type="button"
		onclick={upload}
		disabled={files.length === 0 || progress !== null}
		class="btn mt-3 btn-primary"
	>
		{#if progress}
			Subiendo {Math.min(progress.done + 1, progress.total)} de {progress.total}…
		{:else}
			Subir {files.length || ''} {files.length === 1 ? 'foto' : 'fotos'}
		{/if}
	</button>
</div>
