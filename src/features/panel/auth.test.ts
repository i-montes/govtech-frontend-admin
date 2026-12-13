import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { API_URL, server } from '@/test/server';
import { createDemoPanelAuth, DEMO_PANEL_CODE, demoPanelAccounts, httpPanelAuth, maskEmail } from './auth';
import { clearPanelSession, savePanelSession } from './session';

async function sent(auth: ReturnType<typeof createDemoPanelAuth>, email: string) {
	const result = await auth.requestCode(email);
	if (result.status !== 'sent') throw new Error('Se esperaba un código enviado');
	return result;
}

describe('demo del ingreso al panel', () => {
	beforeEach(() => clearPanelSession());

	test('enmascara el correo con la primera letra, cinco asteriscos y el dominio', () => {
		expect(maskEmail('admin.demo@cali.gov.co')).toBe('a*****@cali.gov.co');
		expect(maskEmail('x@veridia.example')).toBe('x*****@veridia.example');
	});

	test('responde igual exista o no la cuenta, con un celular falso estable', async () => {
		const auth = createDemoPanelAuth();
		const known = await sent(auth, ' Admin.Demo@Cali.gov.co ');
		const unknownA = await sent(auth, 'nadie@cali.gov.co');
		const unknownB = await sent(auth, 'nadie@cali.gov.co');

		expect(known.sentTo).toEqual({ email: 'a*****@cali.gov.co', phone: '***9001' });
		expect(known.maxAttempts).toBe(3);
		expect(unknownA.sentTo.email).toBe('n*****@cali.gov.co');
		expect(unknownA.sentTo.phone).toMatch(/^\*\*\*\d{4}$/);
		expect(unknownB.sentTo.phone).toBe(unknownA.sentTo.phone);
	});

	test('con el código correcto entra con el rol de la cuenta', async () => {
		const auth = createDemoPanelAuth();
		const entity = await sent(auth, demoPanelAccounts.entidad);
		const result = await auth.verifyCode({ requestId: entity.requestId, code: DEMO_PANEL_CODE });

		expect(result.status).toBe('ok');
		if (result.status !== 'ok') return;
		expect(result.session.token).toMatch(/^vsp_/);
		expect(result.session.user).toEqual({
			name: 'Admin Demo',
			role: 'entidad',
			entity: { id: 'ent-cali', name: 'Alcaldía de Cali' },
		});

		const watchdog = await sent(auth, demoPanelAccounts.veeduria);
		const second = await auth.verifyCode({ requestId: watchdog.requestId, code: DEMO_PANEL_CODE });
		expect(second.status === 'ok' && second.session.user).toEqual({ name: 'Veeduría Demo', role: 'veeduria', entity: null });
	});

	test('3 intentos por código; con 0 el código muere aunque luego sea el correcto', async () => {
		const auth = createDemoPanelAuth();
		const { requestId } = await sent(auth, demoPanelAccounts.entidad);

		expect(await auth.verifyCode({ requestId, code: '000000' })).toEqual({ status: 'invalid', attemptsLeft: 2 });
		expect(await auth.verifyCode({ requestId, code: '000000' })).toEqual({ status: 'invalid', attemptsLeft: 1 });
		expect(await auth.verifyCode({ requestId, code: '000000' })).toEqual({ status: 'invalid', attemptsLeft: 0 });
		expect(await auth.verifyCode({ requestId, code: DEMO_PANEL_CODE })).toEqual({ status: 'invalid', attemptsLeft: 0 });
	});

	test('una cuenta que no existe nunca entra, ni con el código de prueba', async () => {
		const auth = createDemoPanelAuth();
		const { requestId } = await sent(auth, 'nadie@cali.gov.co');

		expect(await auth.verifyCode({ requestId, code: DEMO_PANEL_CODE })).toEqual({ status: 'invalid', attemptsLeft: 2 });
	});

	test('el código vence a los 10 minutos', async () => {
		let now = 0;
		const auth = createDemoPanelAuth(() => now);
		const { requestId } = await sent(auth, demoPanelAccounts.entidad);
		now = 10 * 60 * 1000;

		expect((await auth.verifyCode({ requestId, code: DEMO_PANEL_CODE })).status).toBe('invalid');
	});

	test('más de 5 pedidos o verificaciones por minuto da límite y luego se libera', async () => {
		let now = 0;
		const auth = createDemoPanelAuth(() => now);
		for (let i = 0; i < 5; i++) expect((await auth.requestCode('a@b.co')).status).toBe('sent');

		expect(await auth.requestCode('a@b.co')).toEqual({ status: 'rate-limited', retryAfterSeconds: 60 });
		now = 60 * 1000;
		expect((await auth.requestCode('a@b.co')).status).toBe('sent');
	});

	test('la sesión vale hasta cerrarla, también tras recargar la página', async () => {
		const auth = createDemoPanelAuth();
		const { requestId } = await sent(auth, demoPanelAccounts.entidad);
		const result = await auth.verifyCode({ requestId, code: DEMO_PANEL_CODE });
		if (result.status !== 'ok') throw new Error('Se esperaba sesión');
		savePanelSession(result.session);

		expect((await auth.getSession(result.session.token))?.user.role).toBe('entidad');
		// Otra página: una demo nueva solo conoce la sesión guardada en la pestaña.
		const reloaded = createDemoPanelAuth();
		expect((await reloaded.getSession(result.session.token))?.user.role).toBe('entidad');
		expect(await reloaded.getSession('vsp_inventado')).toBeNull();

		await reloaded.closeSession(result.session.token);
		expect(await reloaded.getSession(result.session.token)).toBeNull();
	});
});

describe('ingreso al panel contra el backend', () => {
	const user = { nombre: 'Admin Demo', rol: 'funcionario', entidad: { id: 'e1', nombre: 'Alcaldía de Cali', nit: '1' } };

	test('pide el código con el correo y sin cookies', async () => {
		server.use(
			http.post(`${API_URL}/panel/sesion/codigo`, async ({ request }) => {
				expect(await request.json()).toEqual({ correo: 'admin.demo@cali.gov.co' });
				return HttpResponse.json(
					{
						solicitud: 's1',
						enviado_a: { correo: 'a*****@cali.gov.co', celular: '***9001' },
						expira_en: '2026-12-12T15:10:00.000Z',
						intentos_max: 3,
					},
					{ status: 202 },
				);
			}),
		);

		expect(await httpPanelAuth.requestCode('admin.demo@cali.gov.co')).toEqual({
			status: 'sent',
			requestId: 's1',
			sentTo: { email: 'a*****@cali.gov.co', phone: '***9001' },
			expiresAt: Date.parse('2026-12-12T15:10:00.000Z'),
			maxAttempts: 3,
		});
	});

	test('traduce el rol funcionario del backend a entidad', async () => {
		server.use(
			http.post(`${API_URL}/panel/sesion/verificar`, async ({ request }) => {
				expect(await request.json()).toEqual({ solicitud: 's1', codigo: '123456' });
				return HttpResponse.json({ token: 'vsp_abc', expira_en: '2026-12-12T23:00:00.000Z', usuario: user });
			}),
		);

		const result = await httpPanelAuth.verifyCode({ requestId: 's1', code: '123456' });
		expect(result).toEqual({
			status: 'ok',
			session: {
				token: 'vsp_abc',
				expiresAt: Date.parse('2026-12-12T23:00:00.000Z'),
				user: { name: 'Admin Demo', role: 'entidad', entity: { id: 'e1', name: 'Alcaldía de Cali' } },
			},
		});
	});

	test('un 401 codigo_invalido devuelve los intentos restantes', async () => {
		server.use(
			http.post(`${API_URL}/panel/sesion/verificar`, () =>
				HttpResponse.json(
					{ error: { codigo: 'codigo_invalido', mensaje: 'Correo o código incorrectos.' }, intentos_restantes: 1 },
					{ status: 401 },
				),
			),
		);

		expect(await httpPanelAuth.verifyCode({ requestId: 's1', code: '000000' })).toEqual({
			status: 'invalid',
			attemptsLeft: 1,
		});
	});

	test('un 429 limite_sesion pide esperar un minuto', async () => {
		server.use(
			http.post(`${API_URL}/panel/sesion/codigo`, () =>
				HttpResponse.json({ error: { codigo: 'limite_sesion' } }, { status: 429 }),
			),
		);

		expect(await httpPanelAuth.requestCode('a@b.co')).toEqual({ status: 'rate-limited', retryAfterSeconds: 60 });
	});

	test('consulta y cierra la sesión con el token Bearer', async () => {
		server.use(
			http.get(`${API_URL}/panel/sesion`, ({ request }) => {
				if (request.headers.get('authorization') !== 'Bearer vsp_abc') {
					return HttpResponse.json({ error: { codigo: 'sesion_invalida' } }, { status: 401 });
				}
				return HttpResponse.json({ usuario: { ...user, rol: 'veeduria', entidad: null }, expira_en: '2026-12-12T23:00:00.000Z' });
			}),
			http.post(`${API_URL}/panel/sesion/cerrar`, ({ request }) => {
				expect(request.headers.get('authorization')).toBe('Bearer vsp_abc');
				return new HttpResponse(null, { status: 204 });
			}),
		);

		expect(await httpPanelAuth.getSession('vsp_abc')).toEqual({
			user: { name: 'Admin Demo', role: 'veeduria', entity: null },
			expiresAt: Date.parse('2026-12-12T23:00:00.000Z'),
		});
		expect(await httpPanelAuth.getSession('vsp_otro')).toBeNull();
		await expect(httpPanelAuth.closeSession('vsp_abc')).resolves.toBeUndefined();
	});

	test('sin red lanza un error de red', async () => {
		server.use(http.post(`${API_URL}/panel/sesion/codigo`, () => HttpResponse.error()));

		const error = await httpPanelAuth.requestCode('a@b.co').catch((e: unknown) => e);
		expect(error).toBeInstanceOf(ApiError);
		expect(error instanceof ApiError && error.isNetworkError).toBe(true);
	});
});
