import { fail, redirect, type Actions } from '@sveltejs/kit';

// The signed-in user's own settings. RLS only lets each user see and change their own subscription.
export const load = async ({ locals, url }) => {
	if (!locals.user) redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);

	const { data, error } = await locals.supabase
		.from('new_entry_email_subscriptions')
		.select('user_id')
		.eq('user_id', locals.user.id)
		.maybeSingle();
	if (error) console.error('[cuenta]', error.code, error.message);

	return {
		email: locals.user.email ?? null,
		// null when it couldn't be read (e.g. the migration isn't applied yet): the page says so.
		subscribed: error ? null : Boolean(data)
	};
};

export const actions = {
	avisos: async ({ request, locals }) => {
		if (!locals.user) return fail(401, { message: 'Inicia sesión para cambiar tus avisos.' });
		const wanted = (await request.formData()).get('avisos') === 'on';

		const query = wanted
			? locals.supabase
					.from('new_entry_email_subscriptions')
					.upsert({ user_id: locals.user.id }, { onConflict: 'user_id', ignoreDuplicates: true })
			: locals.supabase
					.from('new_entry_email_subscriptions')
					.delete()
					.eq('user_id', locals.user.id);

		const { error } = await query;
		if (error) {
			console.error('[cuenta] avisos', error.code, error.message);
			return fail(500, { message: 'No se ha podido guardar. Inténtalo de nuevo.' });
		}
		return {
			message: null,
			saved: wanted ? 'Te avisaremos de las nuevas entradas.' : 'Ya no recibirás avisos.'
		};
	}
} satisfies Actions;
