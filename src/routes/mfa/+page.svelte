<script lang="ts">
	import Logo from '#lib/components/Logo.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Enrollment = { factorId: string; qrCode: string; secret: string };

	// The QR code only comes back from `alta`; keep it on screen if a code is then rejected.
	let enrollment = $state<Enrollment | null>(null);
	$effect(() => {
		if (form && 'enrollment' in form && form.enrollment) enrollment = form.enrollment;
	});

	let factorId = $derived(data.factorId ?? enrollment?.factorId ?? null);
	let submitting = $state(false);

	const submit = () => {
		submitting = true;
		return async ({ update }: { update: (opts?: { reset?: boolean }) => Promise<void> }) => {
			await update({ reset: true });
			submitting = false;
		};
	};
</script>

<Seo title="Doble factor" noindex />

<main
	class="relative flex min-h-dvh items-center justify-center bg-gradient-to-b from-river-50 via-stone-50 to-stone-100 px-4 py-12"
>
	<div class="relative w-full max-w-sm">
		<div class="mx-auto flex w-fit flex-col items-center gap-3">
			<Logo class="size-20 drop-shadow-sm" />
			<h1 class="font-display text-2xl font-semibold tracking-tight text-stone-900">
				Verificación en dos pasos
			</h1>
		</div>

		<div class="mt-8 space-y-5 card p-6 shadow-lg shadow-stone-900/5">
			{#if data.loadError}
				<p class="notice notice-error" role="alert">
					No se pudo consultar el doble factor. Recarga la página.
				</p>
			{:else if !factorId}
				<p class="text-sm text-stone-600">
					Para entrar en la administración necesitas un segundo factor. Configúralo una vez con una
					app de autenticación (Google Authenticator, 1Password, Authy…).
				</p>
				<form method="POST" action="?/alta" use:enhance={submit}>
					<button type="submit" disabled={submitting} class="btn w-full btn-primary py-2.5">
						{submitting ? 'Preparando…' : 'Configurar el doble factor'}
					</button>
				</form>
			{:else}
				{#if enrollment && !data.factorId}
					<div class="space-y-3 text-sm text-stone-600">
						<p>1. Escanea este código QR con tu app de autenticación:</p>
						<img
							src={enrollment.qrCode}
							alt="Código QR para la app de autenticación"
							width="200"
							height="200"
							class="mx-auto rounded-lg bg-white p-2 ring-1 ring-stone-200"
						/>
						<p>
							Si no puedes escanearlo, introduce esta clave a mano:
							<code
								class="block rounded bg-stone-100 px-2 py-1 font-mono text-xs break-all select-all"
							>
								{enrollment.secret}
							</code>
						</p>
						<p>2. Escribe el código de 6 cifras que muestra la app:</p>
					</div>
				{:else}
					<p class="text-sm text-stone-600">
						Escribe el código de 6 cifras de tu app de autenticación.
					</p>
				{/if}

				<form method="POST" action="?/verificar" class="space-y-5" use:enhance={submit}>
					<input type="hidden" name="factorId" value={factorId} />
					<label class="block">
						<span class="field-label">Código</span>
						<input
							name="code"
							inputmode="numeric"
							autocomplete="one-time-code"
							maxlength="7"
							required
							class="field text-center font-mono text-lg tracking-widest"
						/>
					</label>
					<button type="submit" disabled={submitting} class="btn w-full btn-primary py-2.5">
						{submitting ? 'Comprobando…' : 'Verificar'}
					</button>
				</form>
			{/if}

			{#if form?.message}
				<p class="notice notice-error" role="alert">{form.message}</p>
			{/if}
		</div>

		<div class="mt-6 flex justify-between text-sm">
			<a href={resolve('/')} class="text-stone-500 hover:text-river-700">← Volver al blog</a>
			<form method="POST" action="/logout">
				<button type="submit" class="text-stone-500 hover:text-river-700">Salir</button>
			</form>
		</div>
	</div>
</main>
