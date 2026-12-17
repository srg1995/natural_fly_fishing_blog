import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: {
		public: true,
		static: true,
		description: 'Supabase project URL (Project Settings → API)'
	},
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: {
		public: true,
		static: true,
		description:
			'Supabase publishable (or legacy anon) key — safe to expose, access is enforced by RLS'
	},
	SUPABASE_SECRET_KEY: {
		description:
			'Supabase secret (or legacy service_role) key, server only: sends reader invitations from /admin. Optional: without it, invitations are disabled',
		// Optional: the rest of the app works without it, and CI builds don't have it.
		schema: (value) => value?.trim() || undefined
	}
});
