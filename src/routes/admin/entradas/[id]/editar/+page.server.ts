import { error, fail, redirect, type Actions } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { ENTRY_COLUMNS, ENTRY_TYPES, type EntryWithDetails } from '#lib/entries.ts';
import { IMAGES_BUCKET } from '#lib/images.ts';
import {
	entryToFormValues,
	keepPublishedTime,
	parseEntryInput,
	toFormValues
} from '#lib/server/entry-input.ts';
import { saveEntryTags } from '#lib/server/tags.ts';

// /admin is guarded in hooks (superadmin only), which covers this page's load and actions. RLS checks it again.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function entryId(id: string | undefined): string {
	// A malformed id would make Postgres fail with 22P02 (a 500); it's just an entry that doesn't exist.
	if (!id || !UUID_RE.test(id)) error(404, 'Entrada no encontrada');
	return id;
}

export const load = async ({ params, locals }) => {
	const id = entryId(params.id);
	const { data: entry, error: err } = await locals.supabase
		.from('entries')
		.select(
			`${ENTRY_COLUMNS}, fly_tyings(*), training_sessions(*), championships(*), free_fishing_days(*), entry_tags(tags(name))`
		)
		.eq('id', id)
		.maybeSingle<EntryWithDetails & { entry_tags: { tags: { name: string } | null }[] }>();

	if (err) error(500, err.message);
	if (!entry) error(404, 'Entrada no encontrada');

	return {
		entry: { id: entry.id, slug: entry.slug, title: entry.title },
		values: entryToFormValues(
			entry,
			entry[ENTRY_TYPES[entry.type].table],
			entry.entry_tags.flatMap((link) => (link.tags ? [link.tags.name] : []))
		)
	};
};

export const actions = {
	guardar: async ({ params, request, locals }) => {
		const id = entryId(params.id);
		const raw = Object.fromEntries(await request.formData());
		const values = toFormValues(raw);

		const { data: current, error: readError } = await locals.supabase
			.from('entries')
			.select('type, slug, published_at')
			.eq('id', id)
			.maybeSingle();
		if (readError) return fail(500, { values, message: readError.message });
		if (!current) error(404, 'Entrada no encontrada');

		// The type decides the detail table, so it can't change here (see EntryFields).
		raw.type = current.type;
		const parsed = parseEntryInput(raw, {
			keepSlug: raw.cambiar_slug === 'on' ? undefined : current.slug
		});
		if (!parsed.ok) return fail(400, { values, errors: parsed.errors });

		const { entry, detailTable, detail, tags } = parsed.value;
		entry.published_at = keepPublishedTime(entry.published_at, current.published_at);

		const { data: updated, error: updateError } = await locals.supabase
			.from('entries')
			.update(entry)
			.eq('id', id)
			.select('id, slug');

		if (updateError) {
			if (updateError.code === '23505') {
				return fail(400, { values, errors: { slug: 'Ya existe una entrada con este slug' } });
			}
			return fail(500, { values, message: updateError.message });
		}
		// RLS blocks without an error: it just updates no rows.
		if (!updated?.length) return fail(403, { values, message: 'No tienes permiso para editarla' });

		// Upsert also covers an entry that, for whatever reason, was left without its detail row.
		const { data: savedDetail, error: detailError } = await locals.supabase
			.from(detailTable)
			.upsert({ entry_id: id, ...detail })
			.select('entry_id');
		if (detailError) {
			return fail(500, {
				values,
				message: `Se ha guardado la entrada, pero no los datos de ${ENTRY_TYPES[entry.type].label.toLowerCase()}: ${detailError.message}`
			});
		}
		if (!savedDetail?.length) {
			return fail(403, { values, message: 'No tienes permiso para editar los detalles' });
		}

		const tagsError = await saveEntryTags(locals.supabase, id, tags);
		if (tagsError) {
			return fail(500, {
				values,
				message: `Se ha guardado la entrada, pero no las etiquetas: ${tagsError}`
			});
		}

		redirect(303, resolve('/entries/[slug]', { slug: updated[0].slug as string }));
	},

	borrar: async ({ params, locals }) => {
		const id = entryId(params.id);

		// Photos first: Storage only lets us read (and so delete) files of entries that still exist.
		const [{ data: images, error: imagesError }, { data: files, error: listError }] =
			await Promise.all([
				locals.supabase.from('entry_images').select('path').eq('entry_id', id),
				// Also catches files whose entry_images row was never written (an upload cut halfway).
				locals.supabase.storage.from(IMAGES_BUCKET).list(id, { limit: 1000 })
			]);
		if (imagesError) return fail(500, { message: imagesError.message });
		if (listError) return fail(500, { message: listError.message });

		const paths = new Set([
			...(images ?? []).map((image) => image.path as string),
			// Entries without an id are subfolders, not files.
			...(files ?? []).filter((file) => file.id).map((file) => `${id}/${file.name}`)
		]);
		if (paths.size > 0) {
			const { error: storageError } = await locals.supabase.storage
				.from(IMAGES_BUCKET)
				.remove([...paths]);
			if (storageError) return fail(500, { message: storageError.message });
		}

		// Detail rows and entry_images go with it (on delete cascade).
		const { data: deleted, error: deleteError } = await locals.supabase
			.from('entries')
			.delete()
			.eq('id', id)
			.select('id');
		if (deleteError) return fail(500, { message: deleteError.message });
		// RLS blocks without an error: it just deletes no rows.
		if (!deleted?.length) return fail(403, { message: 'No tienes permiso para borrarla' });

		redirect(303, resolve('/admin/entradas'));
	}
} satisfies Actions;
