import { isVerifiedSuperadmin, needsMfa } from '#lib/server/access.ts';

export const load = ({ locals }) => ({
	user: locals.user ? { email: locals.user.email } : null,
	// Admin controls only show once the second factor is verified; before that, the Admin link leads to it.
	isSuperadmin: isVerifiedSuperadmin(locals),
	needsMfa: needsMfa(locals)
});
