<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);
</script>

<Seo title="Recuperar contraseña" noindex />

<main class="mx-auto max-w-sm px-4 py-12">
	<h1 class="font-display text-3xl font-semibold tracking-tight text-stone-900">
		¿Has olvidado tu contraseña?
	</h1>
	<p class="mt-2 text-sm text-stone-500">
		Escribe tu email y te enviaremos un enlace para elegir una nueva.
	</p>

	{#if data.expiredLink && !form}
		<p class="mt-6 notice notice-error" role="alert">
			El enlace ha caducado o ya se ha usado. Pide otro aquí.
		</p>
	{/if}

	{#if form?.sent}
		<!-- Same answer whether the email has an account or not. -->
		<p class="mt-8 notice notice-success" role="status">
			Si hay una cuenta con ese email, te llegará un enlace en unos minutos. Revisa también la
			carpeta de spam.
		</p>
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
				<span class="field-label">Email</span>
				<input type="email" name="email" autocomplete="email" required class="field" />
			</label>
			{#if form?.message}
				<p class="notice notice-error" role="alert">{form.message}</p>
			{/if}
			<button type="submit" disabled={submitting} class="btn w-full btn-primary py-2.5">
				{submitting ? 'Enviando…' : 'Enviar enlace'}
			</button>
		</form>
	{/if}

	<p class="mt-6 text-center text-sm">
		<a href={resolve('/login')} class="text-stone-500 hover:text-river-700">← Volver a entrar</a>
	</p>
</main>
