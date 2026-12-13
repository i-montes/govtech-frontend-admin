import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { demoDocuments } from '@/mocks/workday';
import { http, HttpResponse } from 'msw';
import { operatorHandlers } from '@/test/operator-handlers';
import { API_URL, server } from '@/test/server';
import { createMockAuth, getDeviceId, getSession, httpOfficerAuth, setSession, type RequestCodeResult } from './auth';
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

describe('dispositivo de prueba (PUBLIC_DEMO_DEVICE_ID)', () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.resetModules();
	});

	test('con la variable, la app se presenta como el dispositivo aprobado de la demo', async () => {
		vi.stubEnv('PUBLIC_DEMO_DEVICE_ID', deviceId);
		vi.resetModules();
		const auth = await import('./auth');
		localStorage.setItem('veridia-dispositivo', 'otro-id-de-este-navegador-123');
		expect(auth.getDeviceId()).toBe(deviceId);
	});

	test('vacía, cada navegador usa su propio id', async () => {
		vi.stubEnv('PUBLIC_DEMO_DEVICE_ID', '');
		vi.resetModules();
		const auth = await import('./auth');
		localStorage.clear();
		expect(auth.getDeviceId()).not.toBe(deviceId);
	});
});

describe('backend real (httpOfficerAuth)', () => {
	beforeEach(() => server.use(...operatorHandlers()));
	afterEach(() => setSession(null));

	test('pide y verifica el código con la forma de la API', async () => {
		const request = sent(await httpOfficerAuth.requestCode(login));
		expect(request).toMatchObject({ maskedPhone: '***4521', channel: 'whatsapp', maxAttempts: 3 });
		expect(await httpOfficerAuth.verifyCode({ requestId: request.requestId, code: '1111', deviceId })).toEqual({
			status: 'invalid',
			attemptsLeft: 2,
		});
		const ok = await httpOfficerAuth.verifyCode({ requestId: request.requestId, code: '1234', deviceId });
		expect(ok).toMatchObject({ status: 'ok', session: { token: expect.stringMatching(/^vso_/), workdayId: 'jornada-demo' } });
	});

	test('un dispositivo sin aprobar (202) no abre sesión', async () => {
		const { requestId } = sent(await httpOfficerAuth.requestCode({ ...login, documentNumber: demoDocuments.pendingDevice }));
		expect(await httpOfficerAuth.verifyCode({ requestId, code: '1234', deviceId })).toEqual({ status: 'pending-approval' });
	});

	test('el límite por minuto (429) pide esperar 60 segundos', async () => {
		server.use(
			http.post(`${API_URL}/operador/sesion/codigo`, () =>
				HttpResponse.json({ error: { codigo: 'limite_sesion' } }, { status: 429 }),
			),
		);
		expect(await httpOfficerAuth.requestCode(login)).toEqual({ status: 'rate-limited', retryAfterSeconds: 60 });
	});

	test('una respuesta que no cumple el schema es un error, no una sesión', async () => {
		server.use(http.post(`${API_URL}/operador/sesion/verificar`, () => HttpResponse.json({ token: 123 })));
		await expect(httpOfficerAuth.verifyCode({ requestId: 'x', code: '1234', deviceId })).rejects.toThrow();
	});

	test('cerrar borra el token local; un 401 cuenta como ya cerrada y un 500 se informa', async () => {
		const session = { token: 'vso_abc', expiresAt: Date.now() + 1000, user: { name: 'A', entity: 'B' }, workdayId: null };
		setSession(session);
		await expect(httpOfficerAuth.closeSession()).resolves.toBeUndefined();
		expect(getSession()).toBeNull();

		setSession({ ...session, token: 'malo' });
		await expect(httpOfficerAuth.closeSession()).resolves.toBeUndefined();

		server.use(http.post(`${API_URL}/operador/sesion/cerrar`, () => new HttpResponse(null, { status: 500 })));
		setSession(session);
		await expect(httpOfficerAuth.closeSession()).rejects.toThrow();
		expect(getSession()).toBeNull();
	});
});
