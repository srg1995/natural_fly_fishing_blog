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
	RESEND_API_KEY: {
		// Optional: without it no notification emails are sent and publishing works as before.
		schema: (value) => value || undefined,
		description: 'Resend API key (resend.com → API Keys) for new-entry emails. Optional.'
	},
	NEW_ENTRY_EMAIL_FROM: {
		schema: (value) => value || undefined,
		description:
			'Sender of new-entry emails, e.g. "Natural Fly Fishing <avisos@tu-dominio.es>". Its domain must be verified in Resend.'
	}
});
