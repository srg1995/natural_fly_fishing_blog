import { describe, expect, it } from 'vitest';
import { renderEntryMarkdown, sanitizeEntryHtml } from './markdown.ts';

describe('renderEntryMarkdown', () => {
	it('keeps ordinary Markdown formatting', async () => {
		const html = await renderEntryMarkdown(
			'## Montaje\n\nUna **ninfa** con _cobre_ y `tungsteno`.\n\n- [x] Anzuelo\n- [ ] Hilo\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n~~no~~'
		);
		expect(html).toContain('<h2>Montaje</h2>');
		expect(html).toContain('<strong>ninfa</strong>');
		expect(html).toContain('<em>cobre</em>');
		expect(html).toContain('<code>tungsteno</code>');
		expect(html).toContain('<table>');
		expect(html).toContain('<del>no</del>');
		expect(html).toMatch(/<input type="checkbox" disabled(="")? checked(="")? \/?>/);
	});

	it('returns an empty string for an empty body', async () => {
		expect(await renderEntryMarkdown(null)).toBe('');
		expect(await renderEntryMarkdown('')).toBe('');
	});

	it('removes <script> tags and their content', async () => {
		const html = await renderEntryMarkdown(
			'Hola\n\n<script>alert(document.cookie)</script>\n\nAdiós'
		);
		expect(html).not.toMatch(/<script/i);
		expect(html).not.toContain('alert');
		expect(html).toContain('Hola');
		expect(html).toContain('Adiós');
	});

	it('removes event handlers such as onerror=', async () => {
		const html = await renderEntryMarkdown('<img src="https://x.test/a.jpg" onerror="alert(1)">');
		expect(html).not.toMatch(/onerror/i);
		expect(html).toContain('src="https://x.test/a.jpg"');

		expect(await renderEntryMarkdown('<p onclick="alert(1)">x</p>')).toBe('<p>x</p>');
	});

	it('removes javascript: links, in HTML and in Markdown', async () => {
		for (const body of [
			'[clic](javascript:alert(1))',
			'<a href="javascript:alert(1)">clic</a>',
			'<a href="JaVaScRiPt:alert(1)">clic</a>',
			'<a href="&#106;avascript:alert(1)">clic</a>',
			'<a href="data:text/html;base64,PHNjcmlwdD4=">clic</a>'
		]) {
			const html = await renderEntryMarkdown(body);
			expect(html, body).not.toMatch(/javascript:|data:/i);
			expect(html, body).toContain('clic');
		}
	});

	it('removes iframes, styles, forms and other dangerous tags', async () => {
		const html = await renderEntryMarkdown(
			'<iframe src="https://evil.test"></iframe><style>body{display:none}</style><form action="https://evil.test"><input type="password"></form><object data="x"></object>'
		);
		expect(html).not.toMatch(/<(iframe|style|form|object)|type="password"/i);
	});

	it('only allows http(s) images', async () => {
		const html = await renderEntryMarkdown('![x](javascript:alert(1)) ![y](https://x.test/y.jpg)');
		expect(html).not.toContain('javascript:');
		expect(html).toContain('src="https://x.test/y.jpg"');
		expect(html).toContain('loading="lazy"');
	});
});

describe('external links', () => {
	it('open in a new tab with rel="noopener noreferrer"', async () => {
		const html = await renderEntryMarkdown('[río](https://example.com/rio)');
		expect(html).toBe(
			'<p><a href="https://example.com/rio" target="_blank" rel="noopener noreferrer">río</a></p>\n'
		);
	});

	it('internal links stay in the same tab, whatever rel or target the author wrote', () => {
		expect(sanitizeEntryHtml('<a href="/entries/ninfa" target="_blank" rel="opener">ver</a>')).toBe(
			'<a href="/entries/ninfa">ver</a>'
		);
	});

	it('protocol-relative links are dropped', () => {
		expect(sanitizeEntryHtml('<a href="//evil.test">x</a>')).toBe('<a>x</a>');
	});
});
