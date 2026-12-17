import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

/**
 * Allow-list for the HTML that Markdown produces (GitHub-flavoured: tables, task lists,
 * strikethrough). Anything else, <script>, <iframe>, <style>, event handlers (onerror=…) or
 * javascript: links included, is stripped. Videos are not part of the body: they have their own field.
 */
const OPTIONS: sanitizeHtml.IOptions = {
	allowedTags: [
		...sanitizeHtml.defaults.allowedTags,
		'img',
		'del',
		'input' // task list checkboxes ("- [x] …")
	],
	allowedAttributes: {
		a: ['href', 'title', 'rel', 'target'],
		img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
		input: ['type', 'checked', 'disabled'],
		code: ['class'], // language-xxx from fenced code blocks
		th: ['align', 'colspan', 'rowspan'],
		td: ['align', 'colspan', 'rowspan'],
		ol: ['start']
	},
	allowedClasses: { code: ['language-*'] },
	allowedSchemes: ['http', 'https', 'mailto'],
	allowedSchemesByTag: { img: ['http', 'https'] },
	allowProtocolRelative: false,
	disallowedTagsMode: 'discard',
	transformTags: {
		a: (tagName, attribs) => {
			// Absolute links leave the site: open them in a new tab without giving it access to this one.
			if (/^https?:\/\//i.test(attribs.href ?? '')) {
				return {
					tagName,
					attribs: { ...attribs, target: '_blank', rel: 'noopener noreferrer' }
				};
			}
			const rest = { ...attribs };
			delete rest.target;
			delete rest.rel;
			return { tagName, attribs: rest };
		},
		// Only read-only checkboxes, as Markdown task lists render them.
		input: (tagName, attribs) => ({
			tagName,
			attribs:
				attribs.type === 'checkbox'
					? { type: 'checkbox', disabled: '', ...('checked' in attribs ? { checked: '' } : {}) }
					: {}
		}),
		img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: 'lazy' } })
	},
	exclusiveFilter: (frame) => frame.tag === 'input' && frame.attribs.type !== 'checkbox'
};

/** Sanitizes HTML from Markdown (or pasted into it) against the allow-list above. */
export function sanitizeEntryHtml(html: string) {
	return sanitizeHtml(html, OPTIONS);
}

/**
 * Converts an entry body (Markdown) to HTML that is safe to render with {@html}. Only superadmins
 * write entries, but a stolen account or an imported Markdown file could carry scripts for every reader.
 */
export async function renderEntryMarkdown(body: string | null | undefined) {
	if (!body) return '';
	return sanitizeEntryHtml(await marked.parse(body));
}
