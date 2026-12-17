import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { seriousViolations } from '#lib/testing/axe.ts';
import Page from './+page.svelte';

vi.mock('$app/state', async () =>
	(await import('#lib/testing/app-state.ts')).fakeAppState('/login')
);

describe('login page accessibility', () => {
	it('has no serious axe violations', async () => {
		render(Page, { data: {}, form: null, params: {} } as never);
		expect(await seriousViolations()).toEqual([]);
	});

	it('has no serious axe violations with an error message', async () => {
		render(Page, {
			data: {},
			form: { message: 'Email o contraseña incorrectos', email: 'a@b.c' },
			params: {}
		} as never);
		const email = page.getByRole('textbox', { name: 'Email' });
		await expect.element(email).toHaveAttribute('aria-invalid', 'true');
		await expect.element(email).toHaveAccessibleDescription('Email o contraseña incorrectos');
		expect(await seriousViolations()).toEqual([]);
	});
});
