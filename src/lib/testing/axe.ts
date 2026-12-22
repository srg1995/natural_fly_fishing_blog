// Accessibility checks for browser tests (Vitest + Playwright), with axe-core.
import axe from 'axe-core';
// The app's styles (Tailwind, theme colors), so color-contrast is checked against what visitors see.
import '../../routes/layout.css';

/** Impacts that fail a test. Moderate and minor findings are reported by axe but don't block a PR. */
const BLOCKING = new Set(['serious', 'critical']);

/**
 * Runs axe on the rendered document against WCAG 2.1 A and AA and returns the serious and critical
 * violations, one readable line per affected element, so a failing test says what to fix and where.
 */
export async function seriousViolations(context: axe.ElementContext = document): Promise<string[]> {
	const results = await axe.run(context, {
		runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
		resultTypes: ['violations']
	});

	return results.violations
		.filter((violation) => BLOCKING.has(violation.impact ?? ''))
		.flatMap((violation) =>
			violation.nodes.map(
				(node) =>
					`[${violation.impact}] ${violation.id}: ${violation.help} → ${node.target.join(' ')}`
			)
		);
}
