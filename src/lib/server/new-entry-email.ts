import type { SupabaseClient } from '@supabase/supabase-js';
import { SITE_NAME } from '#lib/seo.ts';

// Emails readers who asked for it when an entry is published for the first time.
// Who gets it is decided in the database (claim_new_entry_email_recipients): only superadmins can call it,
// it only returns people who can read the entry, and it marks the entry so it is never announced twice.

const RESEND_BATCH_URL = 'https://api.resend.com/emails/batch';
/** Resend accepts at most 100 emails per batch request. */
const BATCH_SIZE = 100;

export interface NewEntryEmailEntry {
	title: string;
	excerpt: string | null;
	/** Absolute URL of the entry. */
	url: string;
}

export interface Recipient {
	email: string;
	unsubscribe_token: string;
}

export interface EmailMessage {
	from: string;
	to: string[];
	subject: string;
	html: string;
	text: string;
	headers: Record<string, string>;
}

export function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

export function unsubscribeUrl(origin: string, token: string) {
	const url = new URL('/avisos/baja', origin);
	url.searchParams.set('token', token);
	return url.href;
}

/** One email per recipient: each carries its own unsubscribe link. */
export function buildNewEntryEmail(
	entry: NewEntryEmailEntry,
	recipient: Recipient,
	from: string,
	origin: string
): EmailMessage {
	const unsubscribe = unsubscribeUrl(origin, recipient.unsubscribe_token);
	const subject = `Nueva entrada: ${entry.title}`;

	const text = [
		`Hay una entrada nueva en ${SITE_NAME}:`,
		'',
		entry.title,
		...(entry.excerpt ? ['', entry.excerpt] : []),
		'',
		`Léela aquí: ${entry.url}`,
		'',
		'—',
		`Recibes este email porque pediste avisos de nuevas entradas. Darte de baja: ${unsubscribe}`
	].join('\n');

	const html = `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px;background:#fafaf9;font-family:system-ui,sans-serif;color:#292524">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px">
<p style="margin:0;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#1d6b61">${escapeHtml(SITE_NAME)}</p>
<h1 style="margin:12px 0 0;font-family:Georgia,serif;font-size:26px;line-height:1.25;color:#1c1917">${escapeHtml(entry.title)}</h1>
${entry.excerpt ? `<p style="margin:16px 0 0;font-size:16px;line-height:1.5;color:#57534e">${escapeHtml(entry.excerpt)}</p>` : ''}
<p style="margin:28px 0 0"><a href="${escapeHtml(entry.url)}" style="display:inline-block;background:#1d6b61;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600">Leer la entrada</a></p>
</div>
<p style="max-width:560px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#57534e">Recibes este email porque pediste avisos de nuevas entradas. <a href="${escapeHtml(unsubscribe)}" style="color:#57534e">Darte de baja</a>.</p>
</body>
</html>`;

	return {
		from,
		to: [recipient.email],
		subject,
		html,
		text,
		// Lets mail clients show their own "unsubscribe" button.
		headers: { 'List-Unsubscribe': `<${unsubscribe}>` }
	};
}

export function chunk<T>(items: T[], size: number): T[][] {
	const chunks: T[][] = [];
	for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
	return chunks;
}

export interface EmailConfig {
	apiKey: string | undefined;
	from: string | undefined;
	fetch?: typeof fetch;
}

/**
 * Announces a newly published entry. Never throws: a failed email must not undo or block the publication,
 * so problems are logged and reported in the result.
 */
export async function sendNewEntryEmails(
	supabase: SupabaseClient,
	entryId: string,
	entry: NewEntryEmailEntry,
	origin: string,
	config: EmailConfig
): Promise<{ sent: number; error: string | null }> {
	// Not configured: do nothing, and leave the entry unclaimed in case it is configured later.
	if (!config.apiKey || !config.from) return { sent: 0, error: null };

	const { data, error } = await supabase.rpc('claim_new_entry_email_recipients', {
		p_entry_id: entryId
	});
	if (error) {
		console.error('[new-entry-email] recipients', error.code, error.message);
		return { sent: 0, error: error.message };
	}

	const recipients = (data ?? []) as Recipient[];
	if (recipients.length === 0) return { sent: 0, error: null };

	const doFetch = config.fetch ?? fetch;
	let sent = 0;
	for (const batch of chunk(recipients, BATCH_SIZE)) {
		const emails = batch.map((recipient) =>
			buildNewEntryEmail(entry, recipient, config.from!, origin)
		);
		try {
			const response = await doFetch(RESEND_BATCH_URL, {
				method: 'POST',
				headers: {
					Authorization: `Bearer ${config.apiKey}`,
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(emails)
			});
			if (!response.ok) {
				const detail = await response.text();
				console.error('[new-entry-email] resend', response.status, detail);
				return { sent, error: `Resend respondió ${response.status}` };
			}
			sent += batch.length;
		} catch (err) {
			console.error('[new-entry-email] resend', err);
			return { sent, error: 'No se pudo contactar con Resend' };
		}
	}
	return { sent, error: null };
}
