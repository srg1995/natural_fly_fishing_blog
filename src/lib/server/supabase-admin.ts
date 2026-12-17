import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$app/env/public';
import { SUPABASE_SECRET_KEY } from '$app/env/private';

/**
 * Supabase client with the secret key: bypasses RLS and can use the Auth admin API.
 * Server only (this module can't be imported from the browser), and only for actions that already
 * checked the caller is a superadmin. null when SUPABASE_SECRET_KEY isn't configured.
 */
export function createAdminSupabase() {
	if (!SUPABASE_SECRET_KEY) return null;
	return createClient(PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, {
		auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
	});
}
