<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const links = [
		{ href: resolve('/admin'), label: 'Panel' },
		{ href: resolve('/admin/entradas'), label: 'Entradas' },
		{ href: resolve('/admin/nueva'), label: 'Nueva entrada' }
	];
</script>

<nav
	aria-label="Administración"
	class="border-b border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900"
>
	<ul class="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 py-2 text-sm sm:px-6">
		{#each links as link (link.href)}
			{@const current = page.url.pathname === link.href}
			<li>
				<a
					href={link.href}
					aria-current={current ? 'page' : undefined}
					class={[
						'block rounded-lg px-3 py-1.5 font-medium whitespace-nowrap transition-colors',
						current
							? 'bg-river-50 text-river-800 dark:bg-river-950/60 dark:text-river-200'
							: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-stone-50'
					]}
				>
					{link.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>

{@render children()}
