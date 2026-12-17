<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<Seo title="Darse de baja" noindex />

<main class="mx-auto max-w-xl px-4 py-16 text-center sm:py-24">
	<h1 class="font-display text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
		Avisos de nuevas entradas
	</h1>

	{#if form?.done}
		<p class="mt-4 text-lg text-stone-600" role="status">
			Listo: ya no recibirás más avisos por email.
		</p>
		<a href={resolve('/')} class="btn mt-8 btn-primary">Volver al blog</a>
	{:else if !data.validToken}
		<p class="mt-4 text-lg text-stone-600">
			El enlace no es válido. Si tienes cuenta, puedes cambiar tus avisos en
			<a href={resolve('/cuenta')} class="link">tu cuenta</a>.
		</p>
	{:else}
		<p class="mt-4 text-lg text-stone-600">
			¿Quieres dejar de recibir un email con cada entrada nueva?
		</p>
		{#if form?.message}
			<p class="mt-4 notice notice-error" role="alert">{form.message}</p>
		{/if}
		<form method="POST" use:enhance class="mt-8">
			<button type="submit" class="btn btn-primary">Darme de baja</button>
		</form>
	{/if}
</main>
