import { error, fail, type Actions } from '@sveltejs/kit';
import type { Comment } from '#lib/comments.ts';

type ModeratedComment = Comment & { entries: { slug: string; title: string } | null };

// /admin is superadmin-only (hooks), and RLS gives superadmins every comment.
export const load = async ({ locals }) => {
	const select =
		'id, entry_id, user_id, author_name, body, approved, created_at, entries(slug, title)';
	const [pending, approved] = await Promise.all([
		locals.supabase
			.from('comments')
			.select(select)
			.eq('approved', false)
			.order('created_at')
			.overrideTypes<ModeratedComment[], { merge: false }>(),
		locals.supabase
			.from('comments')
			.select(select)
			.eq('approved', true)
			.order('created_at', { ascending: false })
			.limit(20)
			.overrideTypes<ModeratedComment[], { merge: false }>()
	]);

	if (pending.error) error(500, pending.error.message);
	if (approved.error) error(500, approved.error.message);

	return { pending: pending.data, approved: approved.data };
};

export const actions = {
	aprobar: async ({ request, locals }) => {
		const id = String((await request.formData()).get('commentId') ?? '');
		const { data, error: err } = await locals.supabase
			.from('comments')
			.update({ approved: true, approved_at: new Date().toISOString() })
			.eq('id', id)
			.select('id');
		if (err) return fail(500, { id, message: err.message });
		// RLS blocks without an error: it just updates no rows.
		if (!data?.length) return fail(403, { id, message: 'No se ha podido aprobar' });
		return { id, message: null };
	},

	borrar: async ({ request, locals }) => {
		const id = String((await request.formData()).get('commentId') ?? '');
		const { data, error: err } = await locals.supabase
			.from('comments')
			.delete()
			.eq('id', id)
			.select('id');
		if (err) return fail(500, { id, message: err.message });
		if (!data?.length) return fail(403, { id, message: 'No se ha podido borrar' });
		return { id, message: null };
	}
} satisfies Actions;
