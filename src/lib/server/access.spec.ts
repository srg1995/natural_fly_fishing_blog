import { describe, expect, it, vi } from 'vitest';
import {
	canWriteEntryPage,
	FORBIDDEN_MESSAGE,
	isAdminPath,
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
		expect(isAdminPath('/entradas/admin')).toBe(false);
	});
});

describe('routeAccess', () => {
	it('lets anyone read the public pages', () => {
		expect(routeAccess('/', false, null)).toBe('allow');
		expect(routeAccess('/entradas/ninfa', false, null)).toBe('allow');
		expect(routeAccess('/entradas/ninfa', true, 'reader')).toBe('allow');
	});

	it('sends visitors without a session to the login', () => {
		expect(routeAccess('/admin', false, null)).toBe('login');
		expect(routeAccess('/admin/nueva', false, null)).toBe('login');
	});

	it('keeps readers out of /admin', () => {
		expect(routeAccess('/admin', true, 'reader')).toBe('forbidden');
		expect(routeAccess('/admin/entradas', true, 'reader')).toBe('forbidden');
		expect(routeAccess('/admin', true, null)).toBe('forbidden');
	});

	it('lets superadmins into /admin', () => {
		expect(routeAccess('/admin', true, 'superadmin')).toBe('allow');
		expect(routeAccess('/admin/nueva', true, 'superadmin')).toBe('allow');
	});
});

describe('canWriteEntryPage', () => {
	it('lets anyone read entry pages', () => {
		for (const method of ['GET', 'HEAD', 'OPTIONS', 'get']) {
			expect(canWriteEntryPage(method, '/entradas/ninfa', null)).toBe(true);
			expect(canWriteEntryPage(method, '/entradas/ninfa', 'reader')).toBe(true);
		}
	});

	it('rejects writes to entry pages from visitors without a session', () => {
		for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'post']) {
			expect(canWriteEntryPage(method, '/entradas/ninfa', null)).toBe(false);
		}
		expect(canWriteEntryPage('POST', '/entradas', null)).toBe(false);
	});

	it('rejects writes to entry pages from readers', () => {
		expect(canWriteEntryPage('POST', '/entradas/ninfa', 'reader')).toBe(false);
		// The old path is redirected, but stays guarded too.
		expect(canWriteEntryPage('POST', '/entries/ninfa', 'reader')).toBe(false);
		expect(canWriteEntryPage('DELETE', '/entradas/ninfa', 'reader')).toBe(false);
	});

	it('lets superadmins write to entry pages', () => {
		expect(canWriteEntryPage('POST', '/entradas/ninfa', 'superadmin')).toBe(true);
	});

	it('leaves writes elsewhere to their own rules (login, logout, /admin)', () => {
		expect(canWriteEntryPage('POST', '/login', null)).toBe(true);
		expect(canWriteEntryPage('POST', '/logout', 'reader')).toBe(true);
		expect(canWriteEntryPage('POST', '/entriesx', null)).toBe(true);
	});
});

describe('safeRedirectTarget', () => {
	it('keeps same-origin relative paths', () => {
		expect(safeRedirectTarget('/admin')).toBe('/admin');
		expect(safeRedirectTarget('/entradas/ninfa?x=1#fotos')).toBe('/entradas/ninfa?x=1#fotos');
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
	const run = (role: App.Locals['role']) => {
		const action = vi.fn(async () => ({ message: null }));
		const guarded = superadminOnly(action);
		return { action, result: guarded({ locals: { role } as App.Locals }) };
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

	it('runs the action for superadmins', async () => {
		const { action, result } = run('superadmin');
		expect(await result).toEqual({ message: null });
		expect(action).toHaveBeenCalledOnce();
	});
});
