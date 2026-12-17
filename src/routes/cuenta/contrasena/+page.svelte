<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);
</script>

<Seo title="Elegir contraseña" noindex />

<main class="mx-auto max-w-sm px-4 py-12">
	<h1 class="font-display text-3xl font-semibold tracking-tight text-stone-900">
		Elige tu contraseña
	</h1>
	{#if data.email}
		<p class="mt-2 text-sm text-stone-500">Para <strong>{data.email}</strong>.</p>
	{/if}

	{#if form?.done}
		<p class="mt-8 notice notice-success" role="status">
			Contraseña guardada. Ya puedes entrar con ella cuando quieras.
		</p>
		<a href={resolve('/')} class="btn mt-6 w-full btn-primary">Ir al blog</a>
	{:else}
		<form
			method="POST"
			class="mt-8 space-y-5 card p-6"
			use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					await update();
					submitting = false;
				};
			}}
		>
			<label class="block">
				<span class="field-label">Nueva contraseña</span>
				<input
					type="password"
					name="password"
					autocomplete="new-password"
					minlength="8"
					maxlength="72"
					required
					class="field"
				/>
				<span class="mt-1 block text-sm text-stone-500">Al menos 8 caracteres.</span>
			</label>
			<label class="block">
				<span class="field-label">Repite la contraseña</span>
				<input
					type="password"
					name="confirmation"
					autocomplete="new-password"
					required
					class="field"
				/>
			</label>
			{#if form?.message}
				<p class="notice notice-error" role="alert">{form.message}</p>
			{/if}
			<button type="submit" disabled={submitting} class="btn w-full btn-primary py-2.5">
				{submitting ? 'Guardando…' : 'Guardar contraseña'}
			</button>
		</form>
	{/if}
</main>
