<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const links = [
		{ href: resolve('/admin'), label: 'Panel' },
		{ href: resolve('/admin/entradas'), label: 'Entradas' },
		{ href: resolve('/admin/nueva'), label: 'Nueva entrada' },
		{ href: resolve('/admin/comentarios'), label: 'Comentarios' }
	];
</script>

<nav aria-label="Administración" class="border-b border-stone-200 bg-white">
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
							? 'bg-river-50 text-river-800'
							: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
					]}
				>
					{link.label}
				</a>
			</li>
		{/each}
	</ul>
</nav>

{@render children()}
