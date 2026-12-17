<script lang="ts">
	import { page } from '$app/state';
	import {
		SITE_DESCRIPTION,
		SITE_NAME,
		SITE_TITLE,
		breadcrumbData,
		howToData,
		jsonLdScript,
		structuredData,
		type Breadcrumb
	} from '#lib/seo.ts';

	interface Props {
		/** Page title; omitted on the home page, which uses the site title. */
		title?: string;
		description?: string;
		type?: 'website' | 'article';
		/** Keep the page out of search results (private entries, admin, login). */
		noindex?: boolean;
		publishedTime?: string | null;
		modifiedTime?: string | null;
		/** Canonical path with its query, for pages where the query makes a distinct page. */
		canonicalPath?: string;
		/** Page-specific share image (path or URL, 1200×630); without it the square site badge is used. */
		image?: { src: string; alt: string };
		/** Trail from the home page to this page (paths or URLs), for BreadcrumbList data. */
		breadcrumbs?: Breadcrumb[];
		/** Fly-tying entries: what is tied, its materials and steps, for HowTo data. */
		howTo?: { name: string; supplies: string[]; steps: string[] };
	}

	let {
		title,
		description = SITE_DESCRIPTION,
		type = 'website',
		noindex = false,
		publishedTime = null,
		modifiedTime = null,
		canonicalPath,
		image,
		breadcrumbs = [],
		howTo
	}: Props = $props();

	// Own 1200×630 image → large card. The site's square badge fits the small `summary` card better.
	let share = $derived(
		image
			? {
					url: new URL(image.src, page.url.origin).href,
					width: 1200,
					height: 630,
					alt: image.alt,
					card: 'summary_large_image'
				}
			: {
					url: new URL('/og-image.jpg', page.url.origin).href,
					width: 600,
					height: 600,
					alt: `Logo de ${SITE_NAME}: una trucha saltando en el río`,
					card: 'summary'
				}
	);
	let fullTitle = $derived(title ? `${title} · ${SITE_NAME}` : SITE_TITLE);
	// By default query strings (redirects, unknown params) don't make different pages.
	let canonical = $derived(new URL(canonicalPath ?? page.url.pathname, page.url.origin).href);
	let absolute = (path: string) => new URL(path, page.url.origin).href;
	// Only a page's own image is public and stable; the site badge says nothing about an entry.
	let articleImage = $derived(image ? share.url : null);
	let jsonLd = $derived(
		[
			type === 'article'
				? structuredData(canonical, {
						title: title ?? SITE_TITLE,
						description,
						url: canonical,
						publishedTime,
						modifiedTime,
						image: articleImage
					})
				: structuredData(canonical),
			breadcrumbs.length > 0
				? breadcrumbData(breadcrumbs.map((b) => ({ name: b.name, url: absolute(b.url) })))
				: null,
			howTo ? howToData({ ...howTo, description, url: canonical, image: articleImage }) : null
		]
			.filter((data) => data !== null)
			.map(jsonLdScript)
			.join('')
	);
</script>

<svelte:head>
	<title>{fullTitle}</title>
	<meta name="description" content={description} />
	{#if noindex}
		<meta name="robots" content="noindex, nofollow" />
	{:else}
		<link rel="canonical" href={canonical} />
	{/if}

	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:locale" content="es_ES" />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={title ?? SITE_TITLE} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:image" content={share.url} />
	<meta property="og:image:width" content={String(share.width)} />
	<meta property="og:image:height" content={String(share.height)} />
	<meta property="og:image:alt" content={share.alt} />
	{#if type === 'article' && publishedTime}
		<meta property="article:published_time" content={publishedTime} />
	{/if}
	{#if type === 'article' && modifiedTime}
		<meta property="article:modified_time" content={modifiedTime} />
	{/if}
	<meta name="twitter:card" content={share.card} />
	<link rel="alternate" type="application/rss+xml" title={SITE_TITLE} href="/rss.xml" />
	{#if !noindex}
		<!-- Built from escaped JSON (see jsonLdScript), safe to inject. -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html jsonLd}
	{/if}
</svelte:head>
