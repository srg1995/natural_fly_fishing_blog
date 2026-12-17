<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { AUTHOR_NAME_MAX_LENGTH, COMMENT_MAX_LENGTH, type Comment } from '#lib/comments.ts';

	// Comments of an entry. Bodies are plain text rendered as text (never {@html}); line breaks are kept
	// with whitespace-pre-line. The actions live in /comentarios, so readers can post from any entry.
	let {
		entryId,
		comments,
		userId,
		isSuperadmin
	}: {
		entryId: string;
		comments: Comment[];
		userId: string | null;
		isSuperadmin: boolean;
	} = $props();

	const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeStyle: 'short' });
	const ids = $props.id();

	let values = $state({ author_name: '', body: '' });
	let errors: { author_name?: string; body?: string } = $state({});
	let message: string | null = $state(null);
	let notice: string | null = $state(null);
	let pending = $state(false);

	let approvedCount = $derived(comments.filter((comment) => comment.approved).length);
</script>

<section aria-labelledby="{ids}-title" class="mt-14 border-t border-stone-200 pt-10">
	<h2 id="{ids}-title" class="font-display text-2xl font-semibold text-stone-900">
		Comentarios
		{#if approvedCount}<span class="text-stone-500">({approvedCount})</span>{/if}
	</h2>

	{#if comments.length === 0}
		<p class="mt-3 text-stone-600">Todavía no hay comentarios.</p>
	{:else}
		<ul class="mt-6 space-y-4">
			{#each comments as comment (comment.id)}
				<li class={['card p-4', !comment.approved && 'border-dashed']}>
					<div class="flex flex-wrap items-baseline justify-between gap-2">
						<p class="text-sm">
							<span class="font-semibold text-stone-900">{comment.author_name}</span>
							<time datetime={comment.created_at} class="text-stone-500">
								· {dateFormat.format(new Date(comment.created_at))}
							</time>
						</p>
						{#if !comment.approved}
							<span
								class="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800"
							>
								Pendiente de aprobación
							</span>
						{/if}
					</div>
					<p class="mt-2 text-pretty whitespace-pre-line text-stone-700">{comment.body}</p>
					{#if comment.user_id === userId || isSuperadmin}
						<form
							method="POST"
							action="/comentarios?/borrar"
							use:enhance={() =>
								async ({ result }) => {
									if (result.type === 'success') await invalidateAll();
									else if (result.type === 'failure')
										message = String(result.data?.message ?? 'No se ha podido borrar.');
								}}
							class="mt-2"
						>
							<input type="hidden" name="commentId" value={comment.id} />
							<button type="submit" class="text-sm font-medium text-red-700 hover:underline">
								Borrar<span class="sr-only"> el comentario de {comment.author_name}</span>
							</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#if userId}
		<form
			method="POST"
			action="/comentarios?/crear"
			novalidate
			use:enhance={() => {
				pending = true;
				message = null;
				notice = null;
				return async ({ result, formElement }) => {
					pending = false;
					if (result.type === 'success') {
						errors = {};
						values = { author_name: values.author_name, body: '' };
						formElement.querySelector('textarea')?.focus();
						notice = 'Comentario enviado. Se publicará cuando lo apruebe el autor del blog.';
						await invalidateAll();
					} else if (result.type === 'failure') {
						errors = (result.data?.errors as typeof errors) ?? {};
						message = (result.data?.message as string | null) ?? null;
					} else if (result.type === 'error') {
						message = 'No se ha podido enviar el comentario.';
					}
				};
			}}
			class="mt-8 space-y-4 card p-5"
		>
			<h3 class="font-semibold text-stone-900">Deja un comentario</h3>
			<input type="hidden" name="entryId" value={entryId} />
			<label class="block">
				<span class="field-label">Nombre</span>
				<input
					name="author_name"
					bind:value={values.author_name}
					maxlength={AUTHOR_NAME_MAX_LENGTH}
					autocomplete="nickname"
					required
					aria-invalid={errors.author_name ? 'true' : undefined}
					aria-describedby={errors.author_name ? `${ids}-name-error` : undefined}
					class="field"
				/>
				{#if errors.author_name}
					<span id="{ids}-name-error" class="mt-1 block text-sm text-red-700">
						{errors.author_name}
					</span>
				{/if}
			</label>
			<label class="block">
				<span class="field-label">Comentario</span>
				<textarea
					name="body"
					rows="4"
					bind:value={values.body}
					maxlength={COMMENT_MAX_LENGTH}
					required
					aria-invalid={errors.body ? 'true' : undefined}
					aria-describedby="{ids}-body-help{errors.body ? ` ${ids}-body-error` : ''}"
					class="field"></textarea>
				<span id="{ids}-body-help" class="mt-1 block text-sm text-stone-500">
					Texto sin formato. Los comentarios se revisan antes de publicarse.
					{values.body.length}/{COMMENT_MAX_LENGTH}
				</span>
				{#if errors.body}
					<span id="{ids}-body-error" class="mt-1 block text-sm text-red-700">{errors.body}</span>
				{/if}
			</label>
			<div aria-live="polite">
				{#if message}
					<p class="notice notice-error">{message}</p>
				{:else if notice}
					<p class="notice notice-success">{notice}</p>
				{/if}
			</div>
			<button type="submit" disabled={pending} class="btn btn-primary">
				{pending ? 'Enviando…' : 'Enviar comentario'}
			</button>
		</form>
	{:else}
		<p class="mt-8 text-stone-600">
			<a href={resolve(`/login?redirectTo=${encodeURIComponent(page.url.pathname)}`)} class="link"
				>Entra</a
			> para dejar un comentario.
		</p>
	{/if}
</section>
