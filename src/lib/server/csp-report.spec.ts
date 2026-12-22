import { describe, expect, it } from 'vitest';
import { MAX_CSP_REPORT_BYTES, summarizeCspReport } from './csp-report.ts';

const report = (fields: Record<string, unknown>) => JSON.stringify({ 'csp-report': fields });

describe('summarizeCspReport', () => {
	it('keeps the directive and strips query strings from URLs', () => {
		expect(
			summarizeCspReport(
				report({
					'document-uri': 'https://example.com/entries/rio?token=secret',
					'effective-directive': 'script-src-elem',
					'violated-directive': 'script-src',
					'blocked-uri': 'https://evil.example/x.js?a=1',
					'source-file': 'https://example.com/_app/immutable/start.js',
					'line-number': 12,
					disposition: 'report'
				})
			)
		).toEqual({
			disposition: 'report',
			directive: 'script-src-elem',
			blocked: 'https://evil.example/x.js',
			page: 'https://example.com/entries/rio',
			source: 'https://example.com/_app/immutable/start.js',
			line: 12
		});
	});

	it('keeps keywords such as inline as they are', () => {
		expect(summarizeCspReport(report({ 'blocked-uri': 'inline' }))?.blocked).toBe('inline');
	});

	it('reduces non-http URLs to their scheme', () => {
		expect(
			summarizeCspReport(report({ 'blocked-uri': 'data:text/html;base64,AAAA' }))?.blocked
		).toBe('data:');
	});

	it('rejects bodies that are not CSP reports', () => {
		expect(summarizeCspReport('not json')).toBeNull();
		expect(summarizeCspReport('null')).toBeNull();
		expect(summarizeCspReport(JSON.stringify({ other: 1 }))).toBeNull();
		expect(summarizeCspReport(report({ x: 'y'.repeat(MAX_CSP_REPORT_BYTES) }))).toBeNull();
	});
});
