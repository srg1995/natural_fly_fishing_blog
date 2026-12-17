<script lang="ts">
	// "Suggest" button for the writing assistant. The suggestion is shown for review: it only reaches a
	// field when the author presses "Usar" (and is only saved with the form), or is copied by hand.
	let {
		label,
		request,
		onaccept
	}: {
		label: string;
		request: () => Promise<{ ok: true; text: string } | { ok: false; error: string }>;
		/** Puts the accepted text in its field. Without it, the suggestion can only be copied. */
		onaccept?: (text: string) => void;
	} = $props();

	let pending = $state(false);
	let suggestion: string | null = $state(null);
	let error: string | null = $state(null);
	let copied = $state(false);

	async function suggest() {
		pending = true;
		error = null;
		copied = false;
		const result = await request();
		pending = false;
		if (result.ok) suggestion = result.text;
		else error = result.error;
	}

	async function copy() {
		if (!suggestion) return;
		await navigator.clipboard.writeText(suggestion);
		copied = true;
	}
</script>

<div class="mt-2">
	<button
		type="button"
		onclick={suggest}
		disabled={pending}
		class="btn btn-secondary btn-sm whitespace-normal"
	>
		<svg
			viewBox="0 0 24 24"
			class="size-4"
			fill="none"
			stroke="currentColor"
			stroke-width="1.75"
			aria-hidden="true"
		>
			<path
				d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3ZM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"
				stroke-linejoin="round"
			/>
		</svg>
		{pending ? 'Pensando…' : label}
	</button>

	<div aria-live="polite">
		{#if error}
			<p class="mt-2 notice notice-error">{error}</p>
		{:else if suggestion}
			<div class="mt-2 rounded-lg border border-river-200 bg-river-50/60 p-3 text-sm">
				<p class="text-xs font-semibold tracking-wider text-river-700 uppercase">Sugerencia</p>
				<p class="mt-1 text-stone-800">{suggestion}</p>
				<div class="mt-2 flex flex-wrap gap-2">
					{#if onaccept}
						<button
							type="button"
							class="btn btn-primary btn-sm"
							onclick={() => {
								onaccept?.(suggestion!);
								suggestion = null;
							}}
						>
							Usar
						</button>
					{/if}
					<button type="button" class="btn btn-secondary btn-sm" onclick={copy}>
						{copied ? 'Copiada' : 'Copiar'}
					</button>
					<button type="button" class="btn btn-ghost btn-sm" onclick={() => (suggestion = null)}>
						Descartar
					</button>
				</div>
			</div>
		{/if}
	</div>
</div>
