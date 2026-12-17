<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { SITE_NAME } from '#lib/seo.ts';
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let submitting = $state(false);
</script>

<Seo title="Entrar" noindex />

<main
	class="relative flex min-h-dvh items-center justify-center overflow-hidden bg-gradient-to-b from-river-50 via-stone-50 to-stone-100 px-4 py-12"
>
	<!-- Soft waves in the background, purely decorative. -->
	<svg
		viewBox="0 0 1440 320"
		preserveAspectRatio="none"
		aria-hidden="true"
		class="pointer-events-none absolute inset-x-0 bottom-0 h-48 w-full text-river-100"
	>
		<path
			fill="currentColor"
			d="M0 224c120-32 240-64 360-53s240 64 360 69 240-37 360-53 240 0 360 16v117H0z"
		/>
	</svg>

	<div class="relative w-full max-w-sm">
		<a href={resolve('/')} class="mx-auto flex w-fit flex-col items-center gap-3 rounded-lg">
			<Logo class="size-28 drop-shadow-sm" />
			<h1 class="font-display text-3xl font-semibold tracking-tight text-stone-900">
				{SITE_NAME}
			</h1>
		</a>
		<p class="mt-2 text-center text-sm text-stone-500">Accede para leer el blog</p>

		<form
			method="POST"
			class="mt-8 space-y-5 card p-6 shadow-lg shadow-stone-900/5"
			use:enhance={() => {
				submitting = true;
				return async ({ update }) => {
					await update({ reset: false });
					submitting = false;
				};
			}}
		>
			<label class="block">
				<span class="field-label">Email</span>
				<input
					type="email"
					name="email"
					autocomplete="email"
					required
					value={form?.email ?? ''}
					aria-invalid={form?.message ? 'true' : undefined}
					aria-describedby={form?.message ? 'login-error' : undefined}
					class="field"
				/>
			</label>

			<label class="block">
				<span class="field-label">Contraseña</span>
				<input
					type="password"
					name="password"
					autocomplete="current-password"
					required
					aria-invalid={form?.message ? 'true' : undefined}
					aria-describedby={form?.message ? 'login-error' : undefined}
					class="field"
				/>
			</label>

			{#if form?.message}
				<p id="login-error" class="notice notice-error" role="alert">
					{form.message}
				</p>
			{/if}

			<button type="submit" disabled={submitting} class="btn w-full btn-primary py-2.5">
				{submitting ? 'Entrando…' : 'Entrar'}
			</button>
		</form>
		<p class="mt-6 text-center text-sm">
			<a href={resolve('/')} class="text-stone-500 hover:text-river-700">← Volver al blog</a>
		</p>
	</div>
</main>
