import { describe, expect, it } from 'vitest';
import {
	entryToFormValues,
	keepPublishedTime,
	parseEntryInput,
	slugify,
	toFormValues
} from './entry-input.ts';

describe('slugify', () => {
	it('strips accents and punctuation', () => {
		expect(slugify('  Pardón en CDC: ¡mayo!  ')).toBe('pardon-en-cdc-mayo');
	});
});

describe('parseEntryInput', () => {
	const flyTying = {
		type: 'montaje_moscas',
		title: 'Pardón en CDC',
		fly_name: 'Pardón CDC',
		hook_size: 16,
		materials: 'hilo 8/0,  CDC , '
	};

	it('builds the entry and its detail row', () => {
		const result = parseEntryInput({ ...flyTying, body: '# Hola\n' });
		expect(result.ok).toBe(true);
		if (!result.ok) return;

		expect(result.value.entry).toMatchObject({
			type: 'montaje_moscas',
			slug: 'pardon-en-cdc',
			status: 'draft',
			visibility: 'private',
			published_at: null,
			body: '# Hola\n',
			youtube_id: null
		});
		expect(result.value.detailTable).toBe('fly_tyings');
		expect(result.value.detail).toEqual({
			fly_name: 'Pardón CDC',
			fly_pattern: null,
			hook_size: '16',
			target_species: null,
			materials: ['hilo 8/0', 'CDC']
		});
	});

	it('sets published_at when publishing without a date', () => {
		const result = parseEntryInput({ ...flyTying, status: 'published' });
		expect(result.ok && result.value.entry.published_at).toBeTruthy();
	});

	it('reports missing and invalid fields', () => {
		const result = parseEntryInput({
			type: 'campeonato',
			title: '',
			event_date: '2026-13-45',
			position: '0',
			participants: 'muchos'
		});
		expect(result).toEqual({
			ok: false,
			errors: {
				title: 'Obligatorio',
				slug: expect.any(String),
				competition_name: 'Obligatorio',
				event_date: 'Fecha no válida (AAAA-MM-DD)',
				position: 'Debe ser 1 o más',
				participants: 'Debe ser un número entero'
			}
		});
	});

	it('rejects unknown types, statuses and visibilities', () => {
		const result = parseEntryInput({
			type: 'pesca_nocturna',
			title: 'x',
			status: 'archived',
			visibility: 'secreta'
		});
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(Object.keys(result.errors)).toEqual(['type', 'status', 'visibility']);
	});

	it('stores only the id of a YouTube link', () => {
		const result = parseEntryInput({ ...flyTying, video: 'https://youtu.be/dQw4w9WgXcQ?si=x' });
		expect(result.ok && result.value.entry.youtube_id).toBe('dQw4w9WgXcQ');
	});

	it('rejects video links that are not YouTube', () => {
		const result = parseEntryInput({ ...flyTying, video: 'https://vimeo.com/123' });
		expect(result).toEqual({ ok: false, errors: { video: 'No es un enlace de YouTube válido' } });
	});

	it('accepts public entries', () => {
		const result = parseEntryInput({ ...flyTying, status: 'published', visibility: 'public' });
		expect(result.ok && result.value.entry.visibility).toBe('public');
	});

	it('converts integers and keeps fish_count 0', () => {
		const result = parseEntryInput({
			type: 'pesca_libre',
			title: 'Tarde en el Tormes',
			fishing_date: '2026-05-01',
			fish_count: '0',
			species: ['trucha', 'barbo']
		});
		expect(result.ok && result.value.detail).toMatchObject({
			fishing_date: '2026-05-01',
			fish_count: 0,
			species: ['trucha', 'barbo']
		});
	});
});

describe('toFormValues', () => {
	it('flattens lists and dates into strings', () => {
		expect(
			toFormValues({ materials: ['a', 'b'], hook_size: 14, date: new Date('2026-05-12'), x: null })
		).toEqual({ materials: 'a, b', hook_size: '14', date: '2026-05-12' });
	});
});

describe('editing an entry', () => {
	const stored = {
		type: 'montaje_moscas' as const,
		slug: 'pardon-en-cdc',
		title: 'Pardón en CDC',
		excerpt: null,
		body: '# Hola\n',
		youtube_id: 'dQw4w9WgXcQ',
		status: 'published' as const,
		visibility: 'public' as const,
		published_at: '2026-05-12T18:30:00+00:00'
	};
	const detail = {
		entry_id: 'x',
		fly_name: 'Pardón CDC',
		fly_pattern: null,
		hook_size: '16',
		target_species: null,
		materials: ['hilo 8/0', 'CDC']
	};

	it('prefills the form from the entry and its detail row', () => {
		expect(entryToFormValues(stored, detail, ['Seca', 'Tajo'])).toEqual({
			type: 'montaje_moscas',
			slug: 'pardon-en-cdc',
			title: 'Pardón en CDC',
			body: '# Hola\n',
			video: 'https://youtu.be/dQw4w9WgXcQ',
			status: 'published',
			visibility: 'public',
			published_at: '2026-05-12T18:30:00+00:00',
			fly_name: 'Pardón CDC',
			hook_size: '16',
			materials: 'hilo 8/0, CDC',
			tags: 'Seca, Tajo'
		});
	});

	it('round-trips: the prefilled form parses back to the same entry', () => {
		const result = parseEntryInput(entryToFormValues(stored, detail), { keepSlug: stored.slug });
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.entry).toEqual(stored);
		expect(result.value.tags).toEqual([]);
		expect(result.value.detail).toEqual({ ...detail, entry_id: undefined, hook_size: '16' });
	});

	it('keeps the slug when the title changes unless asked otherwise', () => {
		const values = { ...entryToFormValues(stored, detail), title: 'Pardón nuevo', slug: '' };
		const kept = parseEntryInput(values, { keepSlug: stored.slug });
		expect(kept.ok && kept.value.entry.slug).toBe('pardon-en-cdc');

		const changed = parseEntryInput(values);
		expect(changed.ok && changed.value.entry.slug).toBe('pardon-nuevo');
	});

	it('keeps the stored time if the day of publication did not change', () => {
		expect(keepPublishedTime('2026-05-12', stored.published_at)).toBe(stored.published_at);
		expect(keepPublishedTime('2026-05-13', stored.published_at)).toBe('2026-05-13');
		expect(keepPublishedTime('2026-05-13', null)).toBe('2026-05-13');
		expect(keepPublishedTime(null, stored.published_at)).toBeNull();
	});
});

describe('tags in the entry input', () => {
	it('parses tags from the form and from Markdown lists', () => {
		const base = { type: 'montaje_moscas', title: 'x', fly_name: 'x' };
		const fromForm = parseEntryInput({ ...base, tags: 'Seca, Tajo' });
		expect(fromForm.ok && fromForm.value.tags.map((tag) => tag.slug)).toEqual(['seca', 'tajo']);
		const fromMarkdown = parseEntryInput({ ...base, tags: ['Seca'] });
		expect(fromMarkdown.ok && fromMarkdown.value.tags).toEqual([{ slug: 'seca', name: 'Seca' }]);
	});

	it('reports invalid tags as a field error', () => {
		const result = parseEntryInput({
			type: 'montaje_moscas',
			title: 'x',
			fly_name: 'x',
			tags: 'x'.repeat(50)
		});
		expect(result.ok === false && result.errors.tags).toMatch(/caracteres/);
	});
});
