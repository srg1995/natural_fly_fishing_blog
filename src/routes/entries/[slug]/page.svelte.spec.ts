import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { seriousViolations } from '#lib/testing/axe.ts';
import { sampleEntry, sampleImage } from '#lib/testing/fixtures.ts';
import Page from './+page.svelte';

vi.mock('$app/state', async () =>
	(await import('#lib/testing/app-state.ts')).fakeAppState('/entries/entrada-1')
);

// The photo uploader creates a browser Supabase client, which reads the app's env vars.
vi.mock('#lib/supabase.ts', () => ({ getBrowserSupabase: () => ({}) }));

const html =
	'<h2>Materiales</h2><p>Texto con <a href="https://example.com">un enlace</a>.</p><ul><li>Anzuelo del 16</li></ul><blockquote><p>Una cita.</p></blockquote>';

function pageData(isSuperadmin: boolean, images = [0, 1, 2].map(sampleImage)) {
	return {
		entry: sampleEntry(1, {
			youtube_id: 'dQw4w9WgXcQ',
			visibility: isSuperadmin ? 'private' : 'public'
		}),
		images,
		nextImagePosition: images.length,
		detail: { fly_name: 'Pardón CDC', hook_size: '16', materials: ['CDC', 'Hilo 8/0'] },
		html,
		user: isSuperadmin ? { email: 'admin@example.com' } : null,
		isSuperadmin
	};
}

describe('entry page accessibility', () => {
	it('has no serious axe violations for visitors', async () => {
		render(Page, { data: pageData(false), form: null, params: { slug: 'entrada-1' } } as never);
		await expect
			.element(page.getByTitle('Vídeo de YouTube: Entrada de prueba 1'))
			.toBeInTheDocument();
		expect(await seriousViolations()).toEqual([]);
	});

	it('has no serious axe violations with a single photo', async () => {
		render(Page, {
			data: pageData(false, [sampleImage(0)]),
			form: null,
			params: { slug: 'entrada-1' }
		} as never);
		expect(await seriousViolations()).toEqual([]);
	});

	it('has no serious axe violations with the superadmin tools', async () => {
		render(Page, {
			data: pageData(true),
			form: { videoError: 'No es un enlace de YouTube válido', video: 'x' },
			params: { slug: 'entrada-1' }
		} as never);
		await expect
			.element(page.getByRole('textbox', { name: /Enlace de YouTube/ }))
			.toHaveAccessibleDescription('No es un enlace de YouTube válido');
		expect(await seriousViolations()).toEqual([]);
	});
});
