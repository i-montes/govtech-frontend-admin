import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ApiError } from '@/lib/api/client';
import { QueryStatus } from './query-status';

function setOnline(online: boolean) {
	vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(online);
	act(() => {
		window.dispatchEvent(new Event(online ? 'online' : 'offline'));
	});
}

const renderList = (props: Partial<Parameters<typeof QueryStatus<string[]>>[0]>) =>
	render(
		<QueryStatus<string[]> data={undefined} error={undefined} isLoading={false} {...props}>
			{(items) => <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>}
		</QueryStatus>,
	);

describe('QueryStatus', () => {
	afterEach(() => setOnline(true));

	test('muestra el estado de carga', () => {
		renderList({ isLoading: true, loading: <p>Cargando usuarios</p> });
		expect(screen.getByText('Cargando usuarios')).toBeInTheDocument();
	});

	test('muestra los datos', () => {
		renderList({ data: ['Ana', 'Luis'] });
		expect(screen.getAllByRole('listitem')).toHaveLength(2);
	});

	test('muestra el error y permite reintentar', async () => {
		const onRetry = vi.fn();
		renderList({ error: new ApiError('Servidor caído', 503), onRetry });

		expect(screen.getByText('No se pudo cargar la información')).toBeInTheDocument();
		expect(screen.getByText('Servidor caído')).toBeInTheDocument();
		await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
		expect(onRetry).toHaveBeenCalledOnce();
	});

	test('con datos previos, un error no los oculta', () => {
		renderList({ data: ['Ana'], error: new ApiError('x', 500) });
		expect(screen.getByText('Ana')).toBeInTheDocument();
		expect(screen.queryByText('No se pudo cargar la información')).not.toBeInTheDocument();
	});

	test('avisa cuando se pierde la conexión y conserva los datos', () => {
		renderList({ data: ['Ana'] });
		expect(screen.queryByText('Sin conexión')).not.toBeInTheDocument();

		setOnline(false);
		expect(screen.getByText('Sin conexión')).toBeInTheDocument();
		expect(screen.getByText('Ana')).toBeInTheDocument();

		setOnline(true);
		expect(screen.queryByText('Sin conexión')).not.toBeInTheDocument();
	});
});
