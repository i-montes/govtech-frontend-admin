import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { LOGIN_LOCK_SECONDS } from './auth';
import { MERCHANT_LOCK_SECONDS, useFuncionarioStore } from './store';

const login = { documentType: 'cc', documentNumber: '1098765432', issueDate: '2010-03-15' } as const;
const store = () => useFuncionarioStore.getState();

beforeEach(() => {
	useFuncionarioStore.setState(useFuncionarioStore.getInitialState(), true);
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
});
afterEach(() => vi.useRealTimers());

describe('navegación', () => {
	test('push apila la pantalla y replace no', () => {
		store().navigate('F02');
		expect(store()).toMatchObject({ screen: 'F02', depth: 1, navMode: 'push' });
		store().navigate('F02b', { replace: true });
		expect(store()).toMatchObject({ screen: 'F02b', depth: 1, navMode: 'replace' });
	});
});

describe('código de inicio de sesión', () => {
	test('el código vence en 5 minutos', () => {
		store().startLogin(login);
		expect(store().codeExpiresAt).toBe(Date.now() + 5 * 60 * 1000);
	});

	test('al tercer fallo bloquea 3 minutos y olvida los datos', () => {
		store().startLogin(login);
		expect(store().failLoginCode()).toBe('retry');
		expect(store().failLoginCode()).toBe('retry');
		expect(store().failLoginCode()).toBe('locked');

		expect(LOGIN_LOCK_SECONDS).toBe(180);
		expect(store().loginLockedUntil).toBe(Date.now() + 180_000);
		expect(store().login).toBeNull();
		expect(store().loginAttempts).toBe(0);
	});
});

describe('PIN', () => {
	test('al tercer fallo borra el PIN y conserva las entregas guardadas', () => {
		store().setPin('4321');
		store().registerDelivery({ supportName: 'Mercado', documentNumber: '1', phone: '3', yellow: false, offline: true });
		store().failPin();
		store().failPin();
		expect(store().failPin()).toBe('locked');
		expect(store().pin).toBeNull();
		expect(store().pending).toHaveLength(1);
	});

	test('bloquear recuerda la pantalla y desbloquear vuelve a ella', () => {
		store().navigate('F06');
		store().lock();
		expect(store()).toMatchObject({ screen: 'F04b', lockedFrom: 'F06' });
		store().unlock();
		expect(store()).toMatchObject({ screen: 'F06', lockedFrom: null, navMode: 'replace' });
	});
});

describe('entregas', () => {
	test('cuenta entregas y amarillos; solo las de sin señal quedan pendientes', () => {
		store().setYellow({ reason: 'otro', otherText: 'Sin cédula física' });
		store().registerDelivery({ supportName: 'Mercado', documentNumber: '1', phone: '3104564521', yellow: true, offline: false });
		expect(store()).toMatchObject({ deliveriesToday: 1, yellowUsed: 1, pending: [] });
		expect(store().yellow).toEqual({ reason: null, otherText: '' });
		expect(store().lastReceipt?.code).toMatch(/^E-[0-9A-F]{4}$/);

		store().registerDelivery({ supportName: 'Mercado', documentNumber: '2', phone: '3', yellow: false, offline: true });
		expect(store()).toMatchObject({ deliveriesToday: 2, yellowUsed: 1 });
		expect(store().pending[0]).toMatchObject({ documentNumber: '2', state: 'sealed' });
	});

	test('el código del comerciante bloquea 2 horas al tercer fallo', () => {
		store().failMerchantCode();
		store().failMerchantCode();
		expect(store().failMerchantCode()).toBe('locked');
		expect(store().merchantLockedUntil).toBe(Date.now() + MERCHANT_LOCK_SECONDS * 1000);
	});
});
