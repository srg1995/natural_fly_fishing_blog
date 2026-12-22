<script lang="ts">
	import './layout.css';
	import Logo from '#lib/components/Logo.svelte';
	import ThemeSwitcher from '#lib/components/ThemeSwitcher.svelte';
	import { SITE_NAME } from '#lib/seo.ts';
	import { MAIN_CONTENT_ID, focusMainContent, shouldMoveFocus } from '#lib/focus.ts';
	import { canAnimateNavigation } from '#lib/view-transitions.ts';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	let bare = $derived(page.url.pathname === '/login');
	let inAdmin = $derived(page.url.pathname.startsWith('/admin'));

	// Cross-fade between pages where the browser supports view transitions, and morph the cover photo
	// shared by a card and its entry (see coverTransitionName). Skipped with prefers-reduced-motion.
	onNavigate((navigation) => {
		if (!canAnimateNavigation()) return;
		return new Promise((done) => {
			document.startViewTransition(async () => {
				done();
				await navigation.complete;
			});
		});
	});

	let main: HTMLElement | undefined = $state();

	// After a client-side navigation, start at the new page's heading instead of the top of the document.
	afterNavigate(({ type }) => {
		if (main && shouldMoveFocus(type, document.activeElement, document.body))
			focusMainContent(main);
	});

	// Focus the content without adding #contenido to the URL; without JS the plain fragment link does the same.
	function skipToContent(event: MouseEvent) {
		if (!main) return;
		event.preventDefault();
		focusMainContent(main);
		main.scrollIntoView();
	}

	const navLink =
		'rounded-lg px-3 py-1.5 font-medium text-ink-muted transition-colors duration-200 hover:bg-muted hover:text-ink';
</script>

<div class="flex min-h-dvh flex-col">
	{#if !bare}
		<a
			href="#{MAIN_CONTENT_ID}"
			onclick={skipToContent}
			class="sr-only rounded-lg bg-river-700 px-4 py-2 text-sm font-medium text-white shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
		>
			Saltar al contenido
		</a>
		<header
			class="sticky top-0 z-30 border-b border-line/70 bg-canvas/80 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/70"
		>
			<div class="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
				<a
					href={resolve('/')}
					class="flex items-center gap-2.5 rounded-lg font-display text-lg font-semibold text-ink"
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
								class={[navLink, inAdmin && 'bg-muted text-ink']}
							>
								Admin
							</a>
						{/if}
						<span class="hidden max-w-48 truncate px-2 text-ink-faint md:inline">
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

	<main bind:this={main} id={MAIN_CONTENT_ID} tabindex="-1" class="flex-1">
		{@render children()}
	</main>

	{#if !bare}
		<footer class="mt-16 border-t border-line bg-surface/60">
			<div
				class="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 text-sm text-ink-faint sm:flex-row sm:items-center sm:justify-between sm:px-6"
			>
				<div class="flex items-center gap-2.5">
					<Logo class="size-10 shrink-0" />
					<p>
						<span class="font-display font-semibold text-ink-soft">{SITE_NAME}</span>
						· Pesca a mosca, montaje y río.
					</p>
				</div>
				<a
					href={resolve('/rss.xml')}
					data-sveltekit-reload
					class="font-medium text-ink-muted hover:text-accent"
				>
					RSS
				</a>
			</div>
		</footer>
	{/if}
</div>
