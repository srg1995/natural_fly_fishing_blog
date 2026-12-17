// Query strings of the home page: ?tipo= (type filter), ?q= (search) and ?pagina= (pagination) combine freely.

export const PAGE_SIZE = 12;

export interface HomeParams {
	tipo?: string | null;
	q?: string | null;
	pagina?: number | null;
}

/** "?tipo=…&q=…&pagina=…", or "" for the plain home page. Page 1 is never written: it's the same page. */
export function homeQuery({ tipo, q, pagina }: HomeParams): '' | `?${string}` {
	const params = [
		tipo && `tipo=${encodeURIComponent(tipo)}`,
		q && `q=${encodeURIComponent(q)}`,
		pagina && pagina > 1 && `pagina=${pagina}`
	].filter(Boolean);
	return params.length ? `?${params.join('&')}` : '';
}

/** ?pagina=N as a page number; anything missing or invalid is page 1. */
export function parsePage(value: string | null) {
	if (!value || !/^\d{1,6}$/.test(value)) return 1;
	return Math.max(1, Number(value));
}

/** Row range for PostgREST's .range(from, to), both ends included. */
export function pageRange(page: number) {
	const from = (page - 1) * PAGE_SIZE;
	return { from, to: from + PAGE_SIZE - 1 };
}
