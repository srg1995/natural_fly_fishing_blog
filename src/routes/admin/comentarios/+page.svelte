<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
</script>

<Seo title="Comentarios · Admin" noindex />

{#snippet commentItem(comment: (typeof data.pending)[number], pending: boolean)}
	<li class="px-4 py-4">
		<p class="text-sm text-ink-faint">
			<span class="font-semibold text-ink">{comment.author_name}</span>
			· {dateFormat.format(new Date(comment.created_at))}
			{#if comment.entries}
				· en
				<a
					href={resolve('/entries/[slug]', { slug: comment.entries.slug })}
					class="text-ink-soft hover:text-accent hover:underline">{comment.entries.title}</a
				>
			{/if}
		</p>
		<p class="mt-2 text-pretty whitespace-pre-line text-ink-body">{comment.body}</p>
		<div class="mt-3 flex flex-wrap gap-2">
			{#if pending}
				<form method="POST" action="?/aprobar" use:enhance>
					<input type="hidden" name="commentId" value={comment.id} />
					<button type="submit" class="btn btn-primary btn-sm">Aprobar</button>
				</form>
			{/if}
			<form method="POST" action="?/borrar" use:enhance>
				<input type="hidden" name="commentId" value={comment.id} />
				<button type="submit" class="btn btn-secondary btn-sm">
					Borrar<span class="sr-only"> el comentario de {comment.author_name}</span>
				</button>
			</form>
		</div>
		{#if form?.message && form.id === comment.id}
			<p class="mt-2 notice notice-error" role="alert">{form.message}</p>
		{/if}
	</li>
{/snippet}

<main class="mx-auto max-w-5xl px-4 py-10 sm:px-6">
	<h1 class="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
		Comentarios
	</h1>
	<p class="mt-1 text-ink-faint">Los comentarios no se publican hasta que los apruebas.</p>

	<section aria-labelledby="pendientes" class="mt-8">
		<h2 id="pendientes" class="font-semibold text-ink">
			Pendientes ({data.pending.length})
		</h2>
		{#if data.pending.length === 0}
			<p class="mt-3 text-ink-faint">No hay comentarios pendientes.</p>
		{:else}
			<ul class="mt-3 divide-y divide-line overflow-hidden card">
				{#each data.pending as comment (comment.id)}
					{@render commentItem(comment, true)}
				{/each}
			</ul>
		{/if}
	</section>

	<section aria-labelledby="aprobados" class="mt-10">
		<h2 id="aprobados" class="font-semibold text-ink">Aprobados recientemente</h2>
		{#if data.approved.length === 0}
			<p class="mt-3 text-ink-faint">Todavía no hay comentarios aprobados.</p>
		{:else}
			<ul class="mt-3 divide-y divide-line overflow-hidden card">
				{#each data.approved as comment (comment.id)}
					{@render commentItem(comment, false)}
				{/each}
			</ul>
		{/if}
	</section>
</main>
