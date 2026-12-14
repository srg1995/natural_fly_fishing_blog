// Site-wide SEO metadata. The description is what search engines show under the title,
// so it stays within the ~160 characters Google displays before truncating.

import type { EntryType } from '#lib/entries.ts';

export const SITE_NAME = 'Natural Fly Fishing';

export const SITE_TITLE = `${SITE_NAME} · Blog de pesca a mosca`;

export const SITE_DESCRIPTION =
	'Blog de pesca a mosca: montaje de moscas paso a paso, entrenamientos de lance, crónicas de campeonatos y jornadas de pesca de truchas en río.';

/** Descriptions of the home page filtered by entry type (`/?tipo=…`). */
export const TYPE_DESCRIPTIONS: Record<EntryType, string> = {
	montaje_moscas:
		'Montaje de moscas para pesca a mosca: secas, ninfas y streamers paso a paso, con sus materiales, tamaños de anzuelo y especie objetivo.',
	entrenamiento:
		'Entrenamientos de pesca a mosca: sesiones de lance, lectura de agua y nudos, con el lugar, la duración y lo aprendido en cada jornada.',
	campeonato:
		'Crónicas de campeonatos de pesca a mosca: competiciones, escenarios, puestos y resultados de cada prueba en la que he participado.',
	pesca_libre:
		'Jornadas de pesca libre a mosca en ríos y embalses: lugares, técnicas, especies, capturas y condiciones del agua y del tiempo.'
};

/** Recommended maximum length of a meta description before search engines truncate it. */
export const DESCRIPTION_MAX_LENGTH = 160;

/**
 * Builds a meta description from free text (e.g. an entry excerpt): collapses whitespace and
 * cuts it at a word boundary so it fits in the search result snippet. Falls back to the site
 * description when there is no text.
 */
export function metaDescription(text: string | null | undefined): string {
	const clean = (text ?? '').replace(/\s+/g, ' ').trim();
	if (!clean) return SITE_DESCRIPTION;
	if (clean.length <= DESCRIPTION_MAX_LENGTH) return clean;

	const cut = clean.slice(0, DESCRIPTION_MAX_LENGTH - 1);
	const lastSpace = cut.lastIndexOf(' ');
	return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(/[\s.,;:]+$/, '')}…`;
}

export interface ArticleInfo {
	title: string;
	description: string;
	url: string;
	publishedTime: string | null;
	modifiedTime: string | null;
}

/**
 * Structured data (schema.org JSON-LD) so search engines understand the page: the blog itself
 * on listing pages, a BlogPosting on entries.
 */
export function structuredData(url: string, article?: ArticleInfo): Record<string, unknown> {
	if (!article) {
		return {
			'@context': 'https://schema.org',
			'@type': 'WebSite',
			name: SITE_NAME,
			description: SITE_DESCRIPTION,
			url: new URL('/', url).href,
			inLanguage: 'es-ES'
		};
	}
	return {
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: article.title,
		description: article.description,
		url: article.url,
		mainEntityOfPage: article.url,
		inLanguage: 'es-ES',
		...(article.publishedTime && { datePublished: article.publishedTime }),
		...(article.modifiedTime && { dateModified: article.modifiedTime }),
		isPartOf: { '@type': 'Blog', name: SITE_NAME, url: new URL('/', url).href }
	};
}

/**
 * Serializes JSON-LD for a <script> tag. `<` is escaped so text from an entry can never
 * close the script element early.
 */
export function jsonLdScript(data: Record<string, unknown>): string {
	const json = JSON.stringify(data).replace(/</g, '\\u003c');
	return `<script type="application/ld+json">${json}</script>`;
}
