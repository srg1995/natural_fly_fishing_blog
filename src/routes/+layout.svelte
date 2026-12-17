<script lang="ts">
	import './layout.css';
	import Logo from '#lib/components/Logo.svelte';
	import ThemeSwitcher from '#lib/components/ThemeSwitcher.svelte';
	import { SITE_NAME } from '#lib/seo.ts';
	import { onNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	let bare = $derived(page.url.pathname === '/login');
	let inAdmin = $derived(page.url.pathname.startsWith('/admin'));

	// Cross-fade between pages where the browser supports view transitions.
	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		return new Promise((done) => {
			document.startViewTransition(async () => {
				done();
				await navigation.complete;
			});
		});
	});

	const navLink =
		'rounded-lg px-3 py-1.5 font-medium text-stone-600 dark:text-stone-300 transition-colors duration-200 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-50';
</script>

<div class="flex min-h-dvh flex-col">
	{#if !bare}
		<header
			class="sticky top-0 z-30 border-b border-stone-200/70 bg-stone-50/80 backdrop-blur-md supports-[backdrop-filter]:bg-stone-50/70 dark:border-stone-800/70 dark:bg-stone-950/80 dark:supports-[backdrop-filter]:bg-stone-950/70"
		>
			<div class="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
				<a
					href={resolve('/')}
					class="flex items-center gap-2.5 rounded-lg font-display text-lg font-semibold text-stone-900 dark:text-stone-50"
				>
					<Logo class="size-10 shrink-0" />
					<span class="hidden min-[380px]:inline">{SITE_NAME}</span>
				</a>
				<nav aria-label="Principal" class="flex items-center gap-1 text-sm">
					<ThemeSwitcher />
					{#if !data.user}
						<a href={resolve('/login')} class="btn btn-primary btn-sm">Entrar</a>
					{:else}
						{#if data.isSuperadmin}
							<a
								href={resolve('/admin')}
								aria-current={inAdmin ? 'page' : undefined}
								class={[
									navLink,
									inAdmin && 'bg-stone-100 text-stone-900 dark:bg-stone-800 dark:text-stone-50'
								]}
							>
								Admin
							</a>
						{/if}
						<span
							class="hidden max-w-48 truncate px-2 text-stone-500 md:inline dark:text-stone-400"
						>
							{data.user.email}
						</span>
						<form method="POST" action="/logout">
							<button type="submit" class={navLink}>Salir</button>
						</form>
					{/if}
				</nav>
			</div>
		</header>
	{/if}

	<div class="flex-1">
		{@render children()}
	</div>

	{#if !bare}
		<footer
			class="mt-16 border-t border-stone-200 bg-white/60 dark:border-stone-800 dark:bg-stone-900/60"
		>
			<div
				class="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 text-sm text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-stone-400"
			>
				<div class="flex items-center gap-2.5">
					<Logo class="size-10 shrink-0" />
					<p>
						<span class="font-display font-semibold text-stone-700 dark:text-stone-200"
							>{SITE_NAME}</span
						>
						· Pesca a mosca, montaje y río.
					</p>
				</div>
				<a
					href={resolve('/rss.xml')}
					data-sveltekit-reload
					class="font-medium text-stone-600 hover:text-river-700 dark:text-stone-300 dark:hover:text-river-300"
				>
					RSS
				</a>
			</div>
		</footer>
	{/if}
</div>
