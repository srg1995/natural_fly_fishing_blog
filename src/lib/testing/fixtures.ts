// Sample data for page tests: what the load functions return, without Supabase.
import type { Entry } from '#lib/entries.ts';

// A tiny inline image, so tests don't depend on Storage or the network.
export const SAMPLE_IMAGE_URL =
	'data:image/svg+xml,' +
	encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#5b8c7a"/></svg>'
	);

export function sampleEntry(n: number, extra: Partial<Entry> = {}): Entry {
	return {
		id: `00000000-0000-4000-8000-00000000000${n}`,
		type: (['montaje_moscas', 'entrenamiento', 'campeonato', 'pesca_libre'] as const)[n % 4],
		slug: `entrada-${n}`,
		title: `Entrada de prueba ${n}`,
		excerpt: 'Una seca sencilla para las tardes de mayo.',
		body: '## Materiales\n\nTexto con [un enlace](https://example.com) y una lista:\n\n- Anzuelo del 16\n- Hilo 8/0\n\n> Una cita.',
		youtube_id: null,
		status: 'published',
		visibility: 'public',
		published_at: '2026-05-12T10:00:00Z',
		created_at: '2026-05-12T10:00:00Z',
		updated_at: '2026-05-13T10:00:00Z',
		...extra
	};
}

export const sampleImage = (n: number) => ({
	id: `img-${n}`,
	path: `x/${n}.jpg`,
	position: n,
	url: SAMPLE_IMAGE_URL,
	src: SAMPLE_IMAGE_URL,
	srcset: ''
});
