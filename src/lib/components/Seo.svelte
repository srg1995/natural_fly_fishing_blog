<script lang="ts">
	import { page } from '$app/state';
	import {
		SITE_DESCRIPTION,
		SITE_NAME,
		SITE_TITLE,
		jsonLdScript,
		structuredData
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
	}

	let {
		title,
		description = SITE_DESCRIPTION,
		type = 'website',
		noindex = false,
		publishedTime = null,
		modifiedTime = null,
		canonicalPath
	}: Props = $props();

	let fullTitle = $derived(title ? `${title} · ${SITE_NAME}` : SITE_TITLE);
	// By default query strings (redirects, unknown params) don't make different pages.
	let canonical = $derived(new URL(canonicalPath ?? page.url.pathname, page.url.origin).href);
	let jsonLd = $derived(
		jsonLdScript(
			type === 'article'
				? structuredData(canonical, {
						title: title ?? SITE_TITLE,
						description,
						url: canonical,
						publishedTime,
						modifiedTime
					})
				: structuredData(canonical)
		)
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
	{#if type === 'article' && publishedTime}
		<meta property="article:published_time" content={publishedTime} />
	{/if}
	{#if type === 'article' && modifiedTime}
		<meta property="article:modified_time" content={modifiedTime} />
	{/if}
	<meta name="twitter:card" content="summary" />
	<link rel="alternate" type="application/rss+xml" title={SITE_TITLE} href="/rss.xml" />
	{#if !noindex}
		<!-- Built from escaped JSON (see jsonLdScript), safe to inject. -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html jsonLd}
	{/if}
</svelte:head>
