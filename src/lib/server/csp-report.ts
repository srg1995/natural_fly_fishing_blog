// Browsers send reports as application/csp-report (report-uri); a real report is never this large.
export const MAX_CSP_REPORT_BYTES = 8 * 1024;

interface CspReport {
	'document-uri'?: string;
	'violated-directive'?: string;
	'effective-directive'?: string;
	'blocked-uri'?: string;
	'source-file'?: string;
	'line-number'?: number;
	disposition?: string;
}

export interface CspReportSummary {
	disposition?: string;
	directive?: string;
	blocked?: string;
	page?: string;
	source?: string;
	line?: number;
}

// Origin and path only: query strings may carry tokens or search terms.
function withoutQuery(value: unknown) {
	if (typeof value !== 'string' || !value) return undefined;
	if (!URL.canParse(value)) return value.slice(0, 200); // keywords such as "inline" or "eval"
	const url = new URL(value);
	return url.protocol === 'http:' || url.protocol === 'https:'
		? url.origin + url.pathname
		: url.protocol;
}

/** Short, query-free summary of a CSP violation report body, or null if it is not one. */
export function summarizeCspReport(body: string): CspReportSummary | null {
	if (body.length > MAX_CSP_REPORT_BYTES) return null;

	let report: unknown;
	try {
		report = (JSON.parse(body) as { 'csp-report'?: unknown })?.['csp-report'];
	} catch {
		return null;
	}
	if (!report || typeof report !== 'object') return null;

	const r = report as CspReport;
	return {
		disposition: typeof r.disposition === 'string' ? r.disposition : undefined,
		directive: String(r['effective-directive'] ?? r['violated-directive'] ?? '') || undefined,
		blocked: withoutQuery(r['blocked-uri']),
		page: withoutQuery(r['document-uri']),
		source: withoutQuery(r['source-file']),
		line: typeof r['line-number'] === 'number' ? r['line-number'] : undefined
	};
}
