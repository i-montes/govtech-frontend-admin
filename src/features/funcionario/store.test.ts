import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { CodeRequest } from './auth';
import { MERCHANT_LOCK_SECONDS, useFuncionarioStore } from './store';

const login = { documentType: 'CC', documentNumber: '1098765432', issueDate: '2010-03-15' } as const;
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
	const request: CodeRequest = {
		requestId: 'abc',
		maskedPhone: '***4521',
		channel: 'whatsapp',
		expiresAt: 0,
		maxAttempts: 3,
	};

	test('guarda la solicitud con los intentos del servidor y borra el aviso anterior', () => {
		useFuncionarioStore.setState({ loginNotice: 'code-dead' });
		store().codeSent(login, request);
		expect(store()).toMatchObject({ login, codeRequest: request, attemptsLeft: 3, loginNotice: null });
	});

	test('sin intentos restantes el código muere y F01 muestra el aviso', () => {
		store().codeSent(login, request);
		expect(store().codeRejected(2)).toBe('retry');
		expect(store().attemptsLeft).toBe(2);
		expect(store().codeRejected(0)).toBe('dead');
		expect(store()).toMatchObject({ codeRequest: null, loginNotice: 'code-dead', login });
	});

	test('el límite por minuto guarda hasta cuándo esperar', () => {
		store().rateLimit(60);
		expect(store().rateLimitedUntil).toBe(Date.now() + 60_000);
	});
});

describe('PIN', () => {
	test('al tercer fallo borra el PIN y conserva las entregas guardadas', () => {
		store().setPin('4321');
		store().registerDelivery({ supportName: 'Mercado', maskedDocument: '···· 0001', maskedPhone: '··· 0003', yellow: false, offline: true });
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
		store().registerDelivery({ supportName: 'Mercado', maskedDocument: '···· 0001', maskedPhone: '··· 4521', yellow: true, offline: false });
		expect(store()).toMatchObject({ deliveriesToday: 1, yellowUsed: 1, pending: [] });
		expect(store().yellow).toEqual({ reason: null, otherText: '' });
		expect(store().lastReceipt?.code).toMatch(/^E-[0-9A-F]{4}$/);

		store().registerDelivery({ supportName: 'Mercado', maskedDocument: '···· 0002', maskedPhone: '··· 0003', yellow: false, offline: true });
		expect(store()).toMatchObject({ deliveriesToday: 2, yellowUsed: 1 });
		expect(store().pending[0]).toMatchObject({ maskedDocument: '···· 0002', state: 'sealed' });
	});

	test('el código del comerciante bloquea 2 horas solo a ese comerciante, al tercer fallo', () => {
		expect(store().failMerchantCode('a')).toBe('retry');
		store().failMerchantCode('a');
		expect(store().failMerchantCode('a')).toBe('locked');
		expect(store().merchantLocks).toEqual({ a: Date.now() + MERCHANT_LOCK_SECONDS * 1000 });
		expect(store().merchantAttempts).toBe(0);
	});

	test('verificar habilita el registro y registrar o buscar otra persona lo quita', () => {
		store().merchantVerified('a');
		expect(store().verifiedKey).toBe('a');
		store().registerDelivery({ supportName: 'Mercado', maskedDocument: '···· 0001', maskedPhone: '··· 0003', yellow: false, offline: false });
		expect(store().verifiedKey).toBeNull();

		store().merchantVerified('a');
		store().setLookup({ documentType: 'CC', documentNumber: '12345', entryKey: null });
		expect(store().verifiedKey).toBeNull();
	});
});
