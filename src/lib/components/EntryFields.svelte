<script lang="ts">
	import {
		ENTRY_STATUSES,
		ENTRY_VISIBILITIES,
		ENTRY_TYPES,
		ENTRY_TYPE_KEYS,
		hasPlace,
		isEntryType,
		type DetailField,
		type EntryType
	} from '#lib/entries.ts';
	import LocationPicker from './LocationPicker.svelte';

	// The entry form's fields, shared by /admin/nueva and the edit page. The <form> and its buttons stay in each page.
	let {
		values,
		errors,
		currentSlug
	}: {
		values: Record<string, string>;
		errors: Record<string, string>;
		/**
		 * Editing an entry: its type is fixed (it decides the detail table) and its slug only changes
		 * when the "change slug" box is ticked, because that breaks existing links.
		 */
		currentSlug?: string;
	} = $props();

	let editing = $derived(currentSlug !== undefined);
	let type: EntryType = $derived(isEntryType(values.type) ? values.type : 'montaje_moscas');
	let changeSlug = $derived(values.cambiar_slug === 'on');

	const inputClass = 'field';
</script>

{#snippet fieldError(name: string)}
	{#if errors[name]}
		<p class="mt-1 text-sm text-red-700">{errors[name]}</p>
	{/if}
{/snippet}

{#snippet detailInput(field: DetailField)}
	<label class={['block', field.kind === 'textarea' && 'sm:col-span-2']}>
		<span class="field-label">
			{field.label}{#if field.required}<span class="text-red-700"> *</span>{/if}
		</span>
		{#if field.kind === 'textarea'}
			<textarea name={field.name} rows="3" value={values[field.name] ?? ''} class={inputClass}
			></textarea>
		{:else}
			<input
				name={field.name}
				type={field.kind === 'date' ? 'date' : field.kind === 'int' ? 'number' : 'text'}
				min={field.min}
				step={field.kind === 'int' ? 1 : undefined}
				required={field.required}
				placeholder={field.kind === 'list'
					? `${field.placeholder ?? ''} (separados por comas)`
					: field.placeholder}
				value={values[field.name] ?? ''}
				class={inputClass}
			/>
		{/if}
		{@render fieldError(field.name)}
	</label>
{/snippet}

<div class="grid gap-4 sm:grid-cols-2">
	<label class="block">
		<span class="text-sm font-medium text-stone-700">Tipo <span class="text-red-700">*</span></span>
		{#if editing}
			<input type="hidden" name="type" value={type} />
			<select disabled class={inputClass} aria-describedby="type-locked">
				<option>{ENTRY_TYPES[type].label}</option>
			</select>
			<span id="type-locked" class="mt-1 block text-sm text-stone-500">
				El tipo no se puede cambiar al editar.
			</span>
		{:else}
			<select
				name="type"
				value={type}
				onchange={(e) => (type = e.currentTarget.value as EntryType)}
				class={inputClass}
			>
				{#each ENTRY_TYPE_KEYS as key (key)}
					<option value={key}>{ENTRY_TYPES[key].label}</option>
				{/each}
			</select>
		{/if}
		{@render fieldError('type')}
	</label>

	<div class="grid grid-cols-2 gap-4">
		<label class="block">
			<span class="field-label">Estado</span>
			<select name="status" value={values.status ?? 'draft'} class={inputClass}>
				{#each Object.entries(ENTRY_STATUSES) as [key, label] (key)}
					<option value={key}>{label}</option>
				{/each}
			</select>
			{@render fieldError('status')}
		</label>

		<label class="block">
			<span class="field-label">Visibilidad</span>
			<select name="visibility" value={values.visibility ?? 'private'} class={inputClass}>
				{#each Object.entries(ENTRY_VISIBILITIES) as [key, label] (key)}
					<option value={key}>{label}</option>
				{/each}
			</select>
			{@render fieldError('visibility')}
		</label>
	</div>

	<label class="block sm:col-span-2">
		<span class="text-sm font-medium text-stone-700"
			>Título <span class="text-red-700">*</span></span
		>
		<input name="title" required value={values.title ?? ''} class={inputClass} />
		{@render fieldError('title')}
	</label>

	<div class="block">
		<label class="block">
			<span class="field-label">Slug</span>
			<input
				name="slug"
				value={values.slug ?? currentSlug ?? ''}
				placeholder="se genera del título"
				readonly={editing && !changeSlug}
				class={[inputClass, editing && !changeSlug && 'bg-stone-100 text-stone-500']}
			/>
		</label>
		{#if editing}
			<label class="mt-2 flex items-center gap-2 text-sm text-stone-600">
				<input type="checkbox" name="cambiar_slug" bind:checked={changeSlug} class="rounded" />
				Cambiar el slug (los enlaces antiguos dejarán de funcionar)
			</label>
		{/if}
		{@render fieldError('slug')}
	</div>

	<label class="block">
		<span class="field-label">Fecha de publicación</span>
		<input
			name="published_at"
			type="date"
			value={values.published_at?.slice(0, 10) ?? ''}
			class={inputClass}
		/>
		<span class="mt-1 block text-sm text-stone-500">
			Con una fecha futura y estado «Publicada», la entrada queda programada: nadie más la ve hasta
			ese día.
		</span>
		{@render fieldError('published_at')}
	</label>

	<label class="block sm:col-span-2">
		<span class="field-label">Entradilla</span>
		<input name="excerpt" value={values.excerpt ?? ''} class={inputClass} />
	</label>

	<label class="block sm:col-span-2">
		<span class="field-label">Etiquetas</span>
		<input
			name="tags"
			value={values.tags ?? ''}
			placeholder="ninfa a la checa, Tajo, trucha común (separadas por comas)"
			class={inputClass}
		/>
		{@render fieldError('tags')}
	</label>

	<label class="block sm:col-span-2">
		<span class="field-label">Vídeo de YouTube</span>
		<input
			name="video"
			type="url"
			value={values.video ?? ''}
			placeholder="https://www.youtube.com/watch?v=…"
			class={inputClass}
		/>
		{@render fieldError('video')}
	</label>
</div>

<fieldset class="rounded-xl border border-river-100 bg-river-50/40 p-4">
	<legend class="px-1 text-sm font-semibold text-stone-900">{ENTRY_TYPES[type].label}</legend>
	<div class="grid gap-4 sm:grid-cols-2">
		{#each ENTRY_TYPES[type].fields as field (field.name)}
			{@render detailInput(field)}
		{/each}
		{#if hasPlace(type)}
			<LocationPicker {values} {errors} />
		{/if}
	</div>
</fieldset>

<label class="block">
	<span class="field-label">Cuerpo (Markdown)</span>
	<textarea name="body" rows="16" value={values.body ?? ''} class={[inputClass, 'font-mono']}
	></textarea>
</label>
