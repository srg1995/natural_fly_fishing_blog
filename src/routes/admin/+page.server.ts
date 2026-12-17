import { error, fail, type Actions } from '@sveltejs/kit';
import { confirmUrl, normalizeEmail } from '#lib/server/auth-links.ts';
import { createAdminSupabase } from '#lib/server/supabase-admin.ts';
import {
	computeEntryStats,
	computeUserStats,
	recentActivity,
	type DashboardEntry,
	type UserStatsRow
} from '#lib/server/dashboard.ts';

// /admin is restricted to superadmins in hooks.server.ts; RLS applies the same rule to every query here.
export const load = async ({ locals }) => {
	const [entriesResult, imagesResult, usersResult] = await Promise.all([
		locals.supabase
			.from('entries')
			.select('id, slug, title, type, status, visibility, published_at, created_at, updated_at')
			.overrideTypes<DashboardEntry[], { merge: false }>(),
		locals.supabase.from('entry_images').select('id', { count: 'exact', head: true }),
		locals.supabase.rpc('admin_user_stats')
	]);

	if (entriesResult.error) error(500, entriesResult.error.message);
	const entries = entriesResult.data;

	return {
		entries: computeEntryStats(entries),
		activity: recentActivity(entries),
		images: imagesResult.error ? null : (imagesResult.count ?? 0),
		// null when the admin_user_stats migration hasn't been applied yet: the page says so instead of failing.
		users: usersResult.error ? null : computeUserStats((usersResult.data ?? []) as UserStatsRow[]),
		canInvite: createAdminSupabase() !== null
	};
};

// Answer for every invitation, sent or not: it never says whether the email already had an account.
const INVITE_SENT =
	'Si el email no tenía cuenta, le llegará una invitación para elegir su contraseña.';

export const actions = {
	// hooks.server.ts only lets superadmins reach /admin (pages and actions); checked again here because
	// this action uses the secret key, which skips RLS.
	invitar: async ({ request, locals, url }) => {
		if (locals.role !== 'superadmin') return fail(403, { inviteError: 'No tienes permiso' });

		const email = normalizeEmail((await request.formData()).get('email'));
		if (!email) return fail(400, { inviteError: 'Escribe un email válido.' });

		const admin = createAdminSupabase();
		if (!admin) {
			return fail(503, { inviteError: 'Falta SUPABASE_SECRET_KEY en el servidor.' });
		}

		// New users get a profile with the 'reader' role (trigger on auth.users), so nothing else to do.
		const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
			redirectTo: confirmUrl(url.origin)
		});
		// An existing account fails with email_exists: logged, but answered like a sent invitation.
		if (inviteError && inviteError.code !== 'email_exists') {
			console.error('[invite]', inviteError.status, inviteError.code, inviteError.message);
			if (inviteError.status === 429 || inviteError.code === 'over_email_send_rate_limit') {
				return fail(429, { inviteError: 'Demasiados emails seguidos. Espera un poco.' });
			}
			// Says nothing about the address: an existing account never gets here.
			return fail(502, {
				inviteError: 'No se ha podido enviar la invitación. Revisa el SMTP de Supabase.'
			});
		}

		return { inviteMessage: INVITE_SENT };
	}
} satisfies Actions;
