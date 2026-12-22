import { marked, type Tokens } from 'marked';

/** Markdown inline syntax down to plain text: links keep their label, emphasis and code lose marks. */
function plainText(markdown: string): string {
	return markdown
		.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/[*_`~]+/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * Steps of a fly-tying entry for its HowTo data: the items of the first numbered list in the
 * Markdown text, which is how tying steps are usually written. Empty if there is none.
 */
export function howToSteps(body: string | null): string[] {
	if (!body) return [];
	const list = marked
		.lexer(body)
		.find((token): token is Tokens.List => token.type === 'list' && (token as Tokens.List).ordered);
	return list ? list.items.map((item) => plainText(item.text)).filter(Boolean) : [];
}
