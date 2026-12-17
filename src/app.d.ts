import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import type { UserRole } from '#lib/entries.ts';
import type { AssuranceLevel } from '#lib/server/access.ts';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			supabase: SupabaseClient;
			safeGetSession: () => Promise<{ session: Session | null; user: User | null }>;
			session: Session | null;
			user: User | null;
			role: UserRole | null;
			/** aal2 once a TOTP code was verified in this session; null without a session. */
			aal: AssuranceLevel | null;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
