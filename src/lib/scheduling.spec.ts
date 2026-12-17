import { describe, expect, it } from 'vitest';
import { isScheduled, liveFilter } from './scheduling.ts';

const now = new Date('2026-12-17T12:00:00Z');

describe('isScheduled', () => {
	it('is true only for published entries with a future date', () => {
		expect(isScheduled({ status: 'published', published_at: '2026-12-20' }, now)).toBe(true);
		expect(isScheduled({ status: 'published', published_at: '2026-12-01' }, now)).toBe(false);
		expect(isScheduled({ status: 'published', published_at: null }, now)).toBe(false);
		expect(isScheduled({ status: 'draft', published_at: '2026-12-20' }, now)).toBe(false);
	});
});

describe('liveFilter', () => {
	it('keeps entries without a date or with a past one', () => {
		expect(liveFilter(now)).toBe('published_at.is.null,published_at.lte.2026-12-17T12:00:00.000Z');
	});
});
