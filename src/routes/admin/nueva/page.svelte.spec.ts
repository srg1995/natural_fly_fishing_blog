import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { seriousViolations } from '#lib/testing/axe.ts';
import Page from './+page.svelte';

vi.mock('$app/state', async () =>
	(await import('#lib/testing/app-state.ts')).fakeAppState('/admin/nueva')
);
vi.mock('#lib/supabase.ts', () => ({ getBrowserSupabase: () => ({}) }));

describe('new entry form accessibility', () => {
	it('has no serious axe violations', async () => {
		render(Page, { data: {}, form: null, params: {} } as never);
		expect(await seriousViolations()).toEqual([]);
	});

	it('links each error to its field and announces a summary', async () => {
		render(Page, {
			data: {},
			form: {
				mode: 'formulario',
				values: { type: 'montaje_moscas', title: '', slug: 'Mal Slug' },
				errors: { title: 'El título es obligatorio', slug: 'Solo minúsculas, números y guiones' }
			},
			params: {}
		} as never);

		const title = page.getByRole('textbox', { name: /Título/ });
		await expect.element(title).toHaveAttribute('aria-invalid', 'true');
		await expect.element(title).toHaveAccessibleDescription('El título es obligatorio');
		await expect
			.element(page.getByRole('textbox', { name: 'Slug' }))
			.toHaveAccessibleDescription('Solo minúsculas, números y guiones');
		await expect
			.element(page.getByRole('textbox', { name: 'Entradilla' }))
			.not.toHaveAttribute('aria-invalid');
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent('Revisa los 2 campos marcados.');
		expect(await seriousViolations()).toEqual([]);
	});
});
