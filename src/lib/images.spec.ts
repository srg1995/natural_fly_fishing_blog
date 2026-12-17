import { describe, expect, it } from 'vitest';
import { MAX_UPLOAD_BYTES, uploadErrorMessage } from './images.ts';

// Errors as local Supabase Storage returns them for each rejection.
describe('uploadErrorMessage', () => {
	it('explains the size limit', () => {
		const message = uploadErrorMessage('rio.jpg', {
			message: 'The object exceeded the maximum allowed size',
			statusCode: '413',
			code: 'EntityTooLarge'
		});
		expect(message).toBe('«rio.jpg» pesa demasiado: el máximo son 5 MB.');
		expect(MAX_UPLOAD_BYTES).toBe(5 * 1024 * 1024);
	});

	it('explains the allowed formats', () => {
		expect(
			uploadErrorMessage('rio.png', {
				message: 'mime type image/png is not supported',
				statusCode: '415',
				code: 'InvalidMimeType'
			})
		).toBe('«rio.png» no tiene un formato admitido: solo JPEG o WebP.');
	});

	it('explains a rejection by RLS (no permission or no such entry)', () => {
		expect(
			uploadErrorMessage('rio.jpg', {
				message: 'new row violates row-level security policy',
				statusCode: '403',
				code: 'AccessDenied'
			})
		).toMatch(/no tienes permiso o la entrada ya no existe/);
	});

	it('falls back to the message from Storage', () => {
		expect(uploadErrorMessage('rio.jpg', { message: 'Network down' })).toBe(
			'Error subiendo «rio.jpg»: Network down'
		);
	});
});
