import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	buildNewEntryEmail,
	chunk,
	escapeHtml,
	sendNewEntryEmails,
	unsubscribeUrl
} from './new-entry-email.ts';

const entry = {
	title: 'Pardón <en> CDC & "más"',
	excerpt: 'Una seca sencilla.',
	url: 'https://blog.test/entries/pardon'
};
const recipient = { email: 'lector@example.com', unsubscribe_token: 'tok-1' };

function fakeSupabase(result: { data: unknown; error: unknown }) {
	const rpc = vi.fn().mockResolvedValue(result);
	return { client: { rpc } as unknown as SupabaseClient, rpc };
}

describe('escapeHtml', () => {
	it('escapes markup characters', () => {
		expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
			'&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;'
		);
	});
});

describe('unsubscribeUrl', () => {
	it('points to the unsubscribe page with the token', () => {
		expect(unsubscribeUrl('https://blog.test', 'a b')).toBe(
			'https://blog.test/avisos/baja?token=a+b'
		);
	});
});

describe('buildNewEntryEmail', () => {
	const email = buildNewEntryEmail(
		entry,
		recipient,
		'Blog <avisos@blog.test>',
		'https://blog.test'
	);

	it('goes to one recipient with the entry title as subject', () => {
		expect(email.to).toEqual(['lector@example.com']);
		expect(email.subject).toBe('Nueva entrada: Pardón <en> CDC & "más"');
	});

	it('escapes the title in the HTML', () => {
		expect(email.html).toContain('Pardón &lt;en&gt; CDC &amp; &quot;más&quot;');
		expect(email.html).not.toContain('<en>');
	});

	it('includes the unsubscribe link in the body and the header', () => {
		const link = 'https://blog.test/avisos/baja?token=tok-1';
		expect(email.text).toContain(link);
		expect(email.html).toContain(link);
		expect(email.headers['List-Unsubscribe']).toBe(`<${link}>`);
	});
});

describe('chunk', () => {
	it('splits into groups of the given size', () => {
		expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
	});
});

describe('sendNewEntryEmails', () => {
	const config = { apiKey: 're_test', from: 'Blog <avisos@blog.test>' };

	it('does nothing when Resend is not configured', async () => {
		const { client, rpc } = fakeSupabase({ data: [], error: null });
		const result = await sendNewEntryEmails(client, 'id', entry, 'https://blog.test', {
			apiKey: undefined,
			from: undefined
		});
		expect(result).toEqual({ sent: 0, error: null });
		expect(rpc).not.toHaveBeenCalled();
	});

	it('sends one email per recipient in a single batch', async () => {
		const { client, rpc } = fakeSupabase({
			data: [recipient, { email: 'otro@example.com', unsubscribe_token: 'tok-2' }],
			error: null
		});
		const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
		const result = await sendNewEntryEmails(client, 'entry-1', entry, 'https://blog.test', {
			...config,
			fetch: fetchMock
		});

		expect(rpc).toHaveBeenCalledWith('claim_new_entry_email_recipients', { p_entry_id: 'entry-1' });
		expect(result).toEqual({ sent: 2, error: null });
		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [url, init] = fetchMock.mock.calls[0];
		expect(url).toBe('https://api.resend.com/emails/batch');
		expect(init.headers.Authorization).toBe('Bearer re_test');
		expect(JSON.parse(init.body)).toHaveLength(2);
	});

	it('sends nothing when the entry was already announced', async () => {
		const { client } = fakeSupabase({ data: [], error: null });
		const fetchMock = vi.fn();
		const result = await sendNewEntryEmails(client, 'id', entry, 'https://blog.test', {
			...config,
			fetch: fetchMock
		});
		expect(result).toEqual({ sent: 0, error: null });
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('reports a Resend error without throwing', async () => {
		const { client } = fakeSupabase({ data: [recipient], error: null });
		const fetchMock = vi.fn().mockResolvedValue(new Response('bad', { status: 422 }));
		const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
		const result = await sendNewEntryEmails(client, 'id', entry, 'https://blog.test', {
			...config,
			fetch: fetchMock
		});
		spy.mockRestore();
		expect(result).toEqual({ sent: 0, error: 'Resend respondió 422' });
	});
});
