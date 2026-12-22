import { summarizeCspReport } from '#lib/server/csp-report.ts';
import type { RequestHandler } from './$types';

/**
 * Collects Content-Security-Policy violation reports and writes one short line per report to the
 * server log (Vercel → Logs), so the policy can be checked in report-only mode before enforcing it.
 */
export const POST: RequestHandler = async ({ request }) => {
	const summary = summarizeCspReport(await request.text());
	if (!summary) return new Response(null, { status: 400 });

	console.warn('[csp]', JSON.stringify(summary));
	return new Response(null, { status: 204 });
};
