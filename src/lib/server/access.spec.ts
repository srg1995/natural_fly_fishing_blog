import { describe, expect, it, vi } from 'vitest';
import {
	canWriteEntryPage,
	FORBIDDEN_MESSAGE,
	isAdminPath,
	isVerifiedSuperadmin,
	needsMfa,
	parseAssuranceLevel,
	parseUserRole,
	routeAccess,
	safeRedirectTarget,
	superadminOnly
} from './access.ts';

describe('parseUserRole', () => {
	it('keeps the known roles', () => {
		expect(parseUserRole('reader')).toBe('reader');
		expect(parseUserRole('superadmin')).toBe('superadmin');
	});

	it('falls back to reader for anything else', () => {
		for (const value of [undefined, null, '', 'admin', 'SUPERADMIN', ' superadmin', 1, true, {}]) {
			expect(parseUserRole(value)).toBe('reader');
		}
	});
});

describe('isAdminPath', () => {
	it('matches /admin and everything under it', () => {
		expect(isAdminPath('/admin')).toBe(true);
		expect(isAdminPath('/admin/')).toBe(true);
		expect(isAdminPath('/admin/nueva')).toBe(true);
		expect(isAdminPath('/admin/entradas')).toBe(true);
	});

	it('does not match other paths that only start with the same letters', () => {
		expect(isAdminPath('/')).toBe(false);
		expect(isAdminPath('/administracion')).toBe(false);
		expect(isAdminPath('/entries/admin')).toBe(false);
	});
});

describe('routeAccess', () => {
	it('lets anyone read the public pages', () => {
		expect(routeAccess('/', false, null, null)).toBe('allow');
		expect(routeAccess('/entries/ninfa', false, null, null)).toBe('allow');
		expect(routeAccess('/entries/ninfa', true, 'reader', null)).toBe('allow');
	});

	it('sends visitors without a session to the login', () => {
		expect(routeAccess('/admin', false, null, null)).toBe('login');
		expect(routeAccess('/admin/nueva', false, null, null)).toBe('login');
	});

	it('keeps readers out of /admin', () => {
		expect(routeAccess('/admin', true, 'reader', null)).toBe('forbidden');
		expect(routeAccess('/admin/entradas', true, 'reader', null)).toBe('forbidden');
		expect(routeAccess('/admin', true, null, null)).toBe('forbidden');
	});

	it('keeps readers out of /admin even with a second factor', () => {
		expect(routeAccess('/admin', true, 'reader', 'aal2')).toBe('forbidden');
	});

	it('asks superadmins for the second factor before /admin', () => {
		expect(routeAccess('/admin', true, 'superadmin', 'aal1')).toBe('mfa');
		expect(routeAccess('/admin/nueva', true, 'superadmin', null)).toBe('mfa');
	});

	it('lets superadmins with a verified second factor into /admin', () => {
		expect(routeAccess('/admin', true, 'superadmin', 'aal2')).toBe('allow');
		expect(routeAccess('/admin/nueva', true, 'superadmin', 'aal2')).toBe('allow');
	});

	it('does not ask for the second factor outside /admin', () => {
		expect(routeAccess('/', true, 'superadmin', 'aal1')).toBe('allow');
		expect(routeAccess('/mfa', true, 'superadmin', 'aal1')).toBe('allow');
	});
});

describe('parseAssuranceLevel', () => {
	it('keeps aal1 and aal2 and drops anything else', () => {
		expect(parseAssuranceLevel('aal1')).toBe('aal1');
		expect(parseAssuranceLevel('aal2')).toBe('aal2');
		for (const value of [undefined, null, '', 'aal3', 'AAL2', 2]) {
			expect(parseAssuranceLevel(value)).toBeNull();
		}
	});
});

describe('isVerifiedSuperadmin / needsMfa', () => {
	it('only treats a superadmin with aal2 as one', () => {
		expect(isVerifiedSuperadmin({ role: 'superadmin', aal: 'aal2' })).toBe(true);
		expect(isVerifiedSuperadmin({ role: 'superadmin', aal: 'aal1' })).toBe(false);
		expect(isVerifiedSuperadmin({ role: 'reader', aal: 'aal2' })).toBe(false);
		expect(isVerifiedSuperadmin({ role: null, aal: null })).toBe(false);
	});

	it('asks only superadmins without aal2 for the second factor; readers keep the password alone', () => {
		expect(needsMfa({ role: 'superadmin', aal: 'aal1' })).toBe(true);
		expect(needsMfa({ role: 'superadmin', aal: 'aal2' })).toBe(false);
		expect(needsMfa({ role: 'reader', aal: 'aal1' })).toBe(false);
		expect(needsMfa({ role: null, aal: null })).toBe(false);
	});
});

describe('canWriteEntryPage', () => {
	const anon = { role: null, aal: null } as const;
	const reader = { role: 'reader', aal: 'aal1' } as const;
	const admin = { role: 'superadmin', aal: 'aal2' } as const;
	const adminWithoutMfa = { role: 'superadmin', aal: 'aal1' } as const;

	it('lets anyone read entry pages', () => {
		for (const method of ['GET', 'HEAD', 'OPTIONS', 'get']) {
			expect(canWriteEntryPage(method, '/entries/ninfa', anon)).toBe(true);
			expect(canWriteEntryPage(method, '/entries/ninfa', reader)).toBe(true);
		}
	});

	it('rejects writes to entry pages from visitors without a session', () => {
		for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'post']) {
			expect(canWriteEntryPage(method, '/entries/ninfa', anon)).toBe(false);
		}
		expect(canWriteEntryPage('POST', '/entries', anon)).toBe(false);
	});

	it('rejects writes to entry pages from readers', () => {
		expect(canWriteEntryPage('POST', '/entries/ninfa', reader)).toBe(false);
		expect(canWriteEntryPage('DELETE', '/entries/ninfa', reader)).toBe(false);
	});

	it('rejects writes to entry pages from superadmins without the second factor', () => {
		expect(canWriteEntryPage('POST', '/entries/ninfa', adminWithoutMfa)).toBe(false);
	});

	it('lets superadmins with the second factor write to entry pages', () => {
		expect(canWriteEntryPage('POST', '/entries/ninfa', admin)).toBe(true);
	});

	it('leaves writes elsewhere to their own rules (login, logout, /admin)', () => {
		expect(canWriteEntryPage('POST', '/login', anon)).toBe(true);
		expect(canWriteEntryPage('POST', '/logout', reader)).toBe(true);
		expect(canWriteEntryPage('POST', '/entriesx', anon)).toBe(true);
	});
});

describe('safeRedirectTarget', () => {
	it('keeps same-origin relative paths', () => {
		expect(safeRedirectTarget('/admin')).toBe('/admin');
		expect(safeRedirectTarget('/entries/ninfa?x=1#fotos')).toBe('/entries/ninfa?x=1#fotos');
	});

	it('falls back to the home page for anything that could leave the site', () => {
		for (const value of [
			null,
			undefined,
			'',
			'admin',
			'https://evil.com',
			'//evil.com',
			'/\\evil.com',
			'/\tevil.com',
			'/ /evil.com',
			'/admin\n'
		]) {
			expect(safeRedirectTarget(value)).toBe('/');
		}
	});
});

describe('superadminOnly', () => {
	const run = (role: App.Locals['role'], aal: App.Locals['aal'] = role ? 'aal2' : null) => {
		const action = vi.fn(async () => ({ message: null }));
		const guarded = superadminOnly(action);
		return { action, result: guarded({ locals: { role, aal } as App.Locals }) };
	};

	it('rejects visitors without a session before running the action', async () => {
		const { action, result } = run(null);
		expect(await result).toMatchObject({ status: 403, data: { message: FORBIDDEN_MESSAGE } });
		expect(action).not.toHaveBeenCalled();
	});

	it('rejects readers before running the action', async () => {
		const { action, result } = run('reader');
		expect(await result).toMatchObject({ status: 403, data: { message: FORBIDDEN_MESSAGE } });
		expect(action).not.toHaveBeenCalled();
	});

	it('rejects superadmins without the second factor before running the action', async () => {
		const { action, result } = run('superadmin', 'aal1');
		expect(await result).toMatchObject({ status: 403, data: { message: FORBIDDEN_MESSAGE } });
		expect(action).not.toHaveBeenCalled();
	});

	it('runs the action for superadmins with the second factor', async () => {
		const { action, result } = run('superadmin');
		expect(await result).toEqual({ message: null });
		expect(action).toHaveBeenCalledOnce();
	});
});
