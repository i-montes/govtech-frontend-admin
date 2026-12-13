import { beforeEach, describe, expect, test } from 'vitest';

import { clearPanelSession, loadPanelSession, savePanelSession } from './session';

const session = {
	token: 'vsp_abc',
	expiresAt: 1_000,
	user: { name: 'Admin Demo', role: 'entidad' as const, entity: { id: 'e1', name: 'Alcaldía de Cali' } },
};

describe('sesión del panel en la pestaña', () => {
	beforeEach(() => sessionStorage.clear());

	test('guarda y recupera la sesión mientras no venza', () => {
		savePanelSession(session);
		expect(loadPanelSession(999)).toEqual(session);
	});

	test('una sesión vencida se borra', () => {
		savePanelSession(session);
		expect(loadPanelSession(1_000)).toBeNull();
		expect(sessionStorage.length).toBe(0);
	});

	test('descarta lo que no es una sesión válida', () => {
		sessionStorage.setItem('veridia-panel-sesion', '{no es json');
		expect(loadPanelSession(0)).toBeNull();
		sessionStorage.setItem('veridia-panel-sesion', JSON.stringify({ ...session, token: 'vso_del_operador' }));
		expect(loadPanelSession(0)).toBeNull();
		expect(sessionStorage.length).toBe(0);
	});

	test('cerrar sesión la borra', () => {
		savePanelSession(session);
		clearPanelSession();
		expect(loadPanelSession(0)).toBeNull();
	});
});
