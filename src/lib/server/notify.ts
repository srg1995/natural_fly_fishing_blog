import type { SupabaseClient } from '@supabase/supabase-js';
import { NEW_ENTRY_EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';
import { sendNewEntryEmails } from '#lib/server/new-entry-email.ts';

/**
 * Emails subscribers about an entry that has just been published for the first time.
 * Awaited by the caller (serverless functions stop once the response is sent), but never throws.
 */
export async function notifyNewEntry(
	supabase: SupabaseClient,
	entry: { id: string; slug: string; title: string; excerpt: string | null },
	origin: string
) {
	const url = new URL(`/entries/${encodeURIComponent(entry.slug)}`, origin).href;
	return sendNewEntryEmails(
		supabase,
		entry.id,
		{ title: entry.title, excerpt: entry.excerpt, url },
		origin,
		{ apiKey: RESEND_API_KEY, from: NEW_ENTRY_EMAIL_FROM }
	);
}
