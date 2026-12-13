import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { demoDocuments } from '@/mocks/workday';
import { createMockAuth, getDeviceId, type RequestCodeResult } from './auth';
import type { LoginInput } from './schemas';

const login: LoginInput = { documentType: 'CC', documentNumber: '52880921', issueDate: '2011-07-20' };
const deviceId = 'demo-dispositivo-00000000000001';

function sent(result: RequestCodeResult) {
	if (result.status !== 'sent') throw new Error('Se esperaba un código enviado');
	return result;
}

describe('inicio de sesión de prueba (misma forma que la API)', () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date(2026, 11, 12, 9, 0));
	});
	afterEach(() => vi.useRealTimers());

	test('envía el código con celular enmascarado, canal y vencimiento a 5 minutos', async () => {
		const request = sent(await createMockAuth().requestCode(login));
		expect(request).toMatchObject({ maskedPhone: '***4521', channel: 'whatsapp', maxAttempts: 3 });
		expect(request.expiresAt).toBe(Date.now() + 5 * 60 * 1000);
		expect(request.requestId).toMatch(/^[0-9a-f]{16}$/);
	});

	test('acepta 1234 y abre una sesión con token vso_', async () => {
		const auth = createMockAuth();
		const { requestId } = sent(await auth.requestCode(login));
		const result = await auth.verifyCode({ requestId, code: '1234', deviceId });
		expect(result.status === 'ok' && result.session.token).toMatch(/^vso_/);
	});

	test('cuenta los intentos y al tercero el código ya no sirve, aunque sea el correcto', async () => {
		const auth = createMockAuth();
		const { requestId } = sent(await auth.requestCode(login));
		expect(await auth.verifyCode({ requestId, code: '1111', deviceId })).toEqual({ status: 'invalid', attemptsLeft: 2 });
		expect(await auth.verifyCode({ requestId, code: '2222', deviceId })).toEqual({ status: 'invalid', attemptsLeft: 1 });
		expect(await auth.verifyCode({ requestId, code: '3333', deviceId })).toEqual({ status: 'invalid', attemptsLeft: 0 });
		expect(await auth.verifyCode({ requestId, code: '1234', deviceId })).toEqual({ status: 'invalid', attemptsLeft: 0 });
	});

	test('un código vencido es incorrecto', async () => {
		const auth = createMockAuth();
		const { requestId } = sent(await auth.requestCode(login));
		vi.setSystemTime(Date.now() + 5 * 60 * 1000);
		expect(await auth.verifyCode({ requestId, code: '1234', deviceId })).toEqual({ status: 'invalid', attemptsLeft: 2 });
	});

	test('un celular nuevo queda pendiente de aprobación', async () => {
		const auth = createMockAuth();
		const { requestId } = sent(await auth.requestCode({ ...login, documentNumber: demoDocuments.pendingDevice }));
		expect(await auth.verifyCode({ requestId, code: '1234', deviceId })).toEqual({ status: 'pending-approval' });
	});

	test('más de 5 pedidos o verificaciones por minuto obligan a esperar', async () => {
		const auth = createMockAuth();
		for (let i = 0; i < 5; i++) expect((await auth.requestCode(login)).status).toBe('sent');

		vi.setSystemTime(Date.now() + 20_000);
		expect(await auth.requestCode(login)).toEqual({ status: 'rate-limited', retryAfterSeconds: 40 });

		vi.setSystemTime(Date.now() + 40_000);
		expect((await auth.requestCode(login)).status).toBe('sent');
	});
});

describe('id de instalación', () => {
	beforeEach(() => localStorage.clear());

	test('se crea una vez con el formato de la API y se reutiliza', () => {
		const id = getDeviceId();
		expect(id).toMatch(/^[A-Za-z0-9_-]{22,64}$/);
		expect(getDeviceId()).toBe(id);
	});

	test('reemplaza un valor guardado que no cumple el formato', () => {
		localStorage.setItem('veridia-dispositivo', 'corto');
		expect(getDeviceId()).not.toBe('corto');
	});
});
