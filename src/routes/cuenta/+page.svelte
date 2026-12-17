<script lang="ts">
	import { enhance } from '$app/forms';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let pending = $state(false);
</script>

<Seo title="Tu cuenta" noindex />

<main class="mx-auto max-w-xl px-4 py-10 sm:px-6 sm:py-16">
	<h1 class="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
		Tu cuenta
	</h1>
	{#if data.email}
		<p class="mt-1 text-stone-600">{data.email}</p>
	{/if}

	<section aria-labelledby="avisos" class="mt-8 card p-6">
		<h2 id="avisos" class="text-lg font-semibold text-stone-900">Avisos por email</h2>
		{#if data.subscribed === null}
			<p class="mt-2 notice notice-error" role="alert">
				No se han podido leer tus avisos. Inténtalo más tarde.
			</p>
		{:else}
			<form
				method="POST"
				action="?/avisos"
				use:enhance={() => {
					pending = true;
					return async ({ update }) => {
						await update({ reset: false });
						pending = false;
					};
				}}
				class="mt-3 space-y-4"
			>
				<label class="flex items-start gap-3">
					<input
						type="checkbox"
						name="avisos"
						checked={data.subscribed}
						class="mt-0.5 size-4 rounded border-stone-300 text-river-700 focus:ring-river-500"
					/>
					<span>
						<span class="font-medium text-stone-900">Avisarme de nuevas entradas</span>
						<span class="block text-sm text-stone-600">
							Un email cuando se publique una entrada que puedes leer. Cada email trae un enlace
							para darte de baja.
						</span>
					</span>
				</label>
				<div class="flex flex-wrap items-center gap-3">
					<button type="submit" disabled={pending} class="btn btn-primary">
						{pending ? 'Guardando…' : 'Guardar'}
					</button>
					<p aria-live="polite" class="text-sm">
						{#if form?.message}
							<span class="text-red-700">{form.message}</span>
						{:else if form?.saved}
							<span class="text-river-800">{form.saved}</span>
						{/if}
					</p>
				</div>
			</form>
		{/if}
	</section>
</main>
