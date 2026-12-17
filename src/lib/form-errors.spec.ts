import { describe, expect, it } from 'vitest';
import { errorId, errorSummary, fieldErrorAttributes } from './form-errors.ts';

describe('fieldErrorAttributes', () => {
	it('marks a field with an error and points to the message', () => {
		expect(fieldErrorAttributes({ title: 'Falta el título' }, 'title')).toEqual({
			'aria-invalid': 'true',
			'aria-describedby': errorId('title')
		});
	});

	it('adds nothing to valid fields', () => {
		expect(fieldErrorAttributes({ title: 'Falta el título' }, 'slug')).toEqual({});
		expect(fieldErrorAttributes({ title: '' }, 'title')).toEqual({});
		expect(fieldErrorAttributes(null, 'title')).toEqual({});
	});
});

describe('errorSummary', () => {
	it('counts the fields with errors', () => {
		expect(errorSummary({ title: 'x' })).toBe('Revisa el campo marcado.');
		expect(errorSummary({ title: 'x', slug: 'y', video: undefined })).toBe(
			'Revisa los 2 campos marcados.'
		);
	});

	it('is null without errors', () => {
		expect(errorSummary({})).toBeNull();
		expect(errorSummary(undefined)).toBeNull();
	});
});
