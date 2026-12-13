import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { z } from 'zod';
import { API_URL, server } from '@/test/server';
import { ApiError, apiFetch } from './client';

describe('apiFetch', () => {
	test('antepone PUBLIC_API_URL, envía cookies y devuelve el JSON', async () => {
		server.use(http.get(`${API_URL}/items`, () => HttpResponse.json([{ id: 1 }])));
		// Espía sin reemplazar: MSW en Node no conserva `credentials` en la request interceptada.
		const fetchSpy = vi.spyOn(globalThis, 'fetch');

		await expect(apiFetch('/items')).resolves.toEqual([{ id: 1 }]);
		const [url, init] = fetchSpy.mock.calls[0]!;
		expect(String(url)).toBe(`${API_URL}/items`);
		expect(init?.credentials).toBe('include');
	});

	test('permite no enviar cookies en las rutas con token Bearer', async () => {
		server.use(http.get(`${API_URL}/panel/sesion`, () => HttpResponse.json({ ok: true })));
		const fetchSpy = vi.spyOn(globalThis, 'fetch');

		await apiFetch('/panel/sesion', { credentials: 'omit', headers: { Authorization: 'Bearer vsp_x' } });
		const [, init] = fetchSpy.mock.calls[0]!;
		expect(init?.credentials).toBe('omit');
		expect(new Headers(init?.headers).get('authorization')).toBe('Bearer vsp_x');
	});

	test('serializa el body como JSON', async () => {
		server.use(
			http.post(`${API_URL}/items`, async ({ request }) => {
				expect(request.headers.get('content-type')).toBe('application/json');
				return HttpResponse.json({ received: await request.json() }, { status: 201 });
			}),
		);

		await expect(apiFetch('/items', { method: 'POST', body: { name: 'a' } })).resolves.toEqual({
			received: { name: 'a' },
		});
	});

	test('valida la respuesta con el schema', async () => {
		server.use(http.get(`${API_URL}/user`, () => HttpResponse.json({ id: 'u1', extra: true })));

		await expect(apiFetch('/user', { schema: z.object({ id: z.string() }) })).resolves.toEqual({ id: 'u1' });
	});

	test('falla si la respuesta no cumple el schema', async () => {
		server.use(http.get(`${API_URL}/user`, () => HttpResponse.json({ id: 123 })));

		await expect(apiFetch('/user', { schema: z.object({ id: z.string() }) })).rejects.toBeInstanceOf(z.ZodError);
	});

	test('convierte un error HTTP en ApiError con el mensaje del backend', async () => {
		server.use(http.get(`${API_URL}/secret`, () => HttpResponse.json({ message: 'No autorizado' }, { status: 401 })));

		const error = await apiFetch('/secret').catch((e: unknown) => e);
		expect(error).toBeInstanceOf(ApiError);
		expect(error).toMatchObject({ status: 401, message: 'No autorizado', isUnauthorized: true });
	});

	test('usa un mensaje genérico si el error no trae body', async () => {
		server.use(http.get(`${API_URL}/boom`, () => new HttpResponse(null, { status: 500 })));

		await expect(apiFetch('/boom')).rejects.toMatchObject({ status: 500, message: 'Error 500' });
	});

	test('un fallo de red es ApiError con status 0', async () => {
		server.use(http.get(`${API_URL}/down`, () => HttpResponse.error()));

		const error = await apiFetch('/down').catch((e: unknown) => e);
		expect(error).toMatchObject({ status: 0, isNetworkError: true });
	});

	test('204 devuelve undefined', async () => {
		server.use(http.delete(`${API_URL}/items/1`, () => new HttpResponse(null, { status: 204 })));

		await expect(apiFetch('/items/1', { method: 'DELETE' })).resolves.toBeUndefined();
	});
});
