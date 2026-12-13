import { act, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { Revalidator, RevalidatorOptions } from 'swr';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { z } from 'zod';
import { renderWithSWR } from '@/test/render';
import { API_URL, server } from '@/test/server';
import { ApiError } from './client';
import { defaultQueryConfig, useApiQuery } from './swr';

function retry(error: unknown, retryCount: number) {
	const revalidate = vi.fn<Revalidator>();
	const opts = { retryCount, dedupe: true } as Required<RevalidatorOptions>;
	defaultQueryConfig.onErrorRetry!(error, '/key', {} as never, revalidate, opts);
	return revalidate;
}

describe('política de reintentos', () => {
	afterEach(() => vi.useRealTimers());

	test.each([400, 401, 403, 404, 422])('no reintenta un %i', (status) => {
		vi.useFakeTimers();
		const revalidate = retry(new ApiError('x', status), 1);
		vi.runAllTimers();
		expect(revalidate).not.toHaveBeenCalled();
	});

	test.each([0, 408, 429, 500, 503])('reintenta un %i', (status) => {
		vi.useFakeTimers();
		const revalidate = retry(new ApiError('x', status), 1);
		vi.runAllTimers();
		expect(revalidate).toHaveBeenCalledWith({ retryCount: 1, dedupe: true });
	});

	test('la espera crece de forma exponencial con tope de 30 s', () => {
		vi.useFakeTimers();
		const cases: Array<[retryCount: number, delayMs: number]> = [
			[1, 1_000],
			[2, 2_000],
			[3, 4_000],
			[5, 16_000],
		];
		for (const [retryCount, delayMs] of cases) {
			const revalidate = retry(new ApiError('x', 500), retryCount);
			vi.advanceTimersByTime(delayMs - 1);
			expect(revalidate).not.toHaveBeenCalled();
			vi.advanceTimersByTime(1);
			expect(revalidate).toHaveBeenCalledOnce();
		}
	});

	test('hace hasta 5 reintentos', () => {
		vi.useFakeTimers();
		const fifth = retry(new ApiError('x', 500), 5);
		vi.runAllTimers();
		expect(fifth).toHaveBeenCalledOnce();

		const revalidate = retry(new ApiError('x', 500), 6);
		vi.runAllTimers();
		expect(revalidate).not.toHaveBeenCalled();
	});

	test('pausa el polling sin conexión y reconsulta al reconectar', () => {
		expect(defaultQueryConfig.refreshWhenOffline).toBe(false);
		expect(defaultQueryConfig.revalidateOnReconnect).toBe(true);
	});
});

const itemSchema = z.object({ name: z.string() });

function Item({ path = '/item' }: { path?: string | null }) {
	const { data, error, isLoading } = useApiQuery(path, { schema: itemSchema });
	if (error) return <p>error {error.status}</p>;
	if (isLoading) return <p>cargando</p>;
	return <p>{data?.name ?? 'sin consulta'}</p>;
}

describe('useApiQuery', () => {
	test('muestra los datos validados', async () => {
		server.use(http.get(`${API_URL}/item`, () => HttpResponse.json({ name: 'Ítem 1' })));
		renderWithSWR(<Item />);

		expect(screen.getByText('cargando')).toBeInTheDocument();
		expect(await screen.findByText('Ítem 1')).toBeInTheDocument();
	});

	test('un 404 se reporta sin reintentar', async () => {
		let calls = 0;
		server.use(
			http.get(`${API_URL}/item`, () => {
				calls++;
				return HttpResponse.json({ message: 'No existe' }, { status: 404 });
			}),
		);
		renderWithSWR(<Item />);

		expect(await screen.findByText('error 404')).toBeInTheDocument();
		// El primer reintento (si lo hubiera) ocurre a 1 s.
		await act(() => new Promise((r) => setTimeout(r, 1_500)));
		expect(calls).toBe(1);
	});

	test('un 500 se reintenta y se recupera', async () => {
		let calls = 0;
		server.use(
			http.get(`${API_URL}/item`, () => {
				calls++;
				return calls === 1 ? new HttpResponse(null, { status: 500 }) : HttpResponse.json({ name: 'Recuperado' });
			}),
		);
		renderWithSWR(<Item />);

		// Primer reintento a 1 s.
		expect(await screen.findByText('Recuperado', {}, { timeout: 1_800 })).toBeInTheDocument();
		expect(calls).toBe(2);
	});

	test('key null no hace ninguna request', async () => {
		renderWithSWR(<Item path={null} />);
		// onUnhandledFrame: 'error' haría fallar la prueba si se hiciera una request.
		await waitFor(() => expect(screen.getByText('sin consulta')).toBeInTheDocument());
	});
});
