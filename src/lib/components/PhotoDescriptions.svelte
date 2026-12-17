<script lang="ts">
	// Lists the photos picked for upload, each with a field for its alt text.
	// Leaving one empty is allowed, but the photo is flagged so it is a conscious choice.
	import { IMAGE_ALT_MAX } from '#lib/image-text.ts';
	import type { PhotoUpload } from '#lib/images.ts';

	let { photos = $bindable() }: { photos: PhotoUpload[] } = $props();

	// Local previews, so the description can be written while looking at the photo.
	let previews = $derived(photos.map((photo) => URL.createObjectURL(photo.file)));
	$effect(() => {
		const urls = previews;
		return () => urls.forEach((url) => URL.revokeObjectURL(url));
	});

	let missing = $derived(photos.filter((photo) => !photo.alt?.trim()).length);
</script>

{#if photos.length > 0}
	<ul class="mt-3 space-y-3">
		{#each photos as photo, i (photo.file)}
			<li class="flex items-start gap-3">
				<img
					src={previews[i]}
					alt=""
					class="size-16 shrink-0 rounded-lg object-cover ring-1 ring-stone-900/5"
				/>
				<label class="block min-w-0 flex-1">
					<span class="field-label">
						Texto alternativo de la foto {i + 1}{i === 0 ? ' (portada)' : ''}
					</span>
					<input
						type="text"
						bind:value={photo.alt}
						maxlength={IMAGE_ALT_MAX}
						placeholder="Qué se ve: «Trucha común en la sacadera, junto a la orilla»"
						aria-describedby={photo.alt?.trim() ? undefined : `alt-warning-${i}`}
						class="field"
					/>
					{#if !photo.alt?.trim()}
						<span id="alt-warning-{i}" class="mt-1 block text-sm text-amber-800">
							Sin descripción: los lectores de pantalla no sabrán qué muestra.
						</span>
					{/if}
				</label>
			</li>
		{/each}
	</ul>
	{#if missing > 0}
		<p class="mt-2 text-sm text-stone-600" aria-live="polite">
			{missing === 1 ? 'Falta 1 descripción' : `Faltan ${missing} descripciones`}. Puedes añadirlas
			más tarde desde la entrada.
		</p>
	{/if}
{/if}
