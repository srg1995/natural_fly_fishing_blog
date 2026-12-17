import { fail, type Actions } from '@sveltejs/kit';
import { isRateLimitError, parseComment } from '#lib/comments.ts';

// Comment actions live here, outside /entries/[slug], whose form actions are for superadmins only
// (see canWriteEntryPage in hooks). Any signed-in user may comment; RLS checks who and where.

export const actions = {
	crear: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { message: 'Inicia sesión para comentar.' });

		const raw = Object.fromEntries(await request.formData());
		const entryId = String(raw.entryId ?? '');
		const values = { author_name: String(raw.author_name ?? ''), body: String(raw.body ?? '') };
		const parsed = parseComment(raw);
		if (!parsed.ok) return fail(400, { values, errors: parsed.errors, message: null });

		const { error } = await locals.supabase
			.from('comments')
			.insert({ entry_id: entryId, user_id: locals.user.id, ...parsed.value });

		if (error) {
			if (isRateLimitError(error)) {
				return fail(429, {
					values,
					errors: {},
					message:
						'Has enviado varios comentarios seguidos. Espera un minuto y vuelve a intentarlo.'
				});
			}
			console.error('[comentarios] crear', error.code, error.message);
			// RLS rejects comments on entries the user can't see or that aren't published.
			return fail(error.code === '42501' ? 403 : 500, {
				values,
				errors: {},
				message: 'No se ha podido enviar el comentario.'
			});
		}

		return { sent: true };
	},

	borrar: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { message: 'Inicia sesión para borrar comentarios.' });
		const id = String((await request.formData()).get('commentId') ?? '');

		// RLS: the author or a superadmin. A blocked delete affects no rows instead of failing.
		const { data, error } = await locals.supabase
			.from('comments')
			.delete()
			.eq('id', id)
			.select('id');
		if (error) {
			console.error('[comentarios] borrar', error.code, error.message);
			return fail(500, { message: 'No se ha podido borrar el comentario.' });
		}
		if (!data?.length) return fail(403, { message: 'No puedes borrar este comentario.' });

		return { deleted: true };
	}
} satisfies Actions;
