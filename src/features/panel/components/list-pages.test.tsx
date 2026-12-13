import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { navigateTo, replaceWith } from '@/lib/navigation';
import { panelHandlers } from '@/test/panel-handlers';
import { server } from '@/test/server';
import { DEMO_PANEL_CODE, demoPanelAccounts, httpPanelAuth } from '../auth';
import { decideDuplicate, loadList } from '../list';
import { savePanelSession } from '../session';
import { DuplicatePage, ListPage } from './panel-pages';

vi.mock('@/lib/navigation', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/navigation')>()),
	navigateTo: vi.fn(),
	replaceWith: vi.fn(),
}));

async function signIn() {
	const request = await httpPanelAuth.requestCode(demoPanelAccounts.entidad);
	if (request.status !== 'sent') throw new Error('sin código');
	const result = await httpPanelAuth.verifyCode({ requestId: request.requestId, code: DEMO_PANEL_CODE });
	if (result.status !== 'ok') throw new Error('sin sesión');
	savePanelSession(result.session);
}

const at = (path: string) => window.history.pushState({}, '', path);

beforeEach(async () => {
	vi.mocked(navigateTo).mockClear();
	vi.mocked(replaceWith).mockClear();
	sessionStorage.clear();
	server.use(...panelHandlers());
	await signIn();
});

describe('A1 · cargar lista', () => {
	test('muestra el archivo procesado y los duplicados con su acción', async () => {
		at('/panel/entidad/lista');
		render(<ListPage />);

		expect(await screen.findByText('censo_comerciantes_cali.xlsx')).toBeInTheDocument();
		expect(screen.getByText('Posibles duplicados', { selector: 'span' }).previousSibling).toHaveTextContent('4');
		const table = screen.getByRole('table', { name: 'Posibles duplicados por revisar' });
		const first = within(table).getAllByRole('row')[1]!;
		expect(within(first).getByText('Unificado')).toBeInTheDocument();
		expect(within(table).getByRole('link', { name: 'Revisar RX-3P9A' })).toHaveAttribute(
			'href',
			'/panel/entidad/lista/duplicado?codigo=RX-3P9A',
		);
		expect(screen.getByRole('button', { name: 'Publicar lista (3 por revisar)' })).toBeDisabled();
	});

	test('sube un archivo nuevo y rechaza los que no son Excel ni CSV', async () => {
		const user = userEvent.setup({ applyAccept: false });
		render(<ListPage />);
		const input = await screen.findByLabelText('Archivo de la lista');

		await user.upload(input, new File(['x'], 'foto.pdf', { type: 'application/pdf' }));
		expect(screen.getByRole('alert')).toHaveTextContent('Sube el archivo en Excel o CSV (.xlsx, .xls, .csv).');
		expect(screen.getByText('censo_comerciantes_cali.xlsx')).toBeInTheDocument();

		await user.upload(input, new File(['a,b'], 'censo_diciembre.csv', { type: 'text/csv' }));
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
		expect(screen.getByText('censo_diciembre.csv')).toBeInTheDocument();
		expect(loadList().file.name).toBe('censo_diciembre.csv');
	});

	test('con los duplicados decididos se publica la lista', async () => {
		decideDuplicate('RX-3P9A', 'distinct', 'Familiares que comparten celular');
		decideDuplicate('RX-8M1C', 'merge', 'Es la misma persona');
		decideDuplicate('RX-5T2B', 'distinct', 'Celular de la asociación');
		const user = userEvent.setup();
		render(<ListPage />);

		expect(await screen.findAllByText('Son distintas')).toHaveLength(2);
		await user.click(screen.getByRole('button', { name: 'Publicar lista' }));

		expect(screen.getByText(/^Lista publicada hoy/)).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: /Publicar lista/ })).not.toBeInTheDocument();
		expect(loadList().publishedAt).not.toBeNull();
	});
});

describe('A1a · revisar posible duplicado', () => {
	test('compara los dos registros enmascarados', async () => {
		at('/panel/entidad/lista/duplicado?codigo=RX-3P9A');
		render(<DuplicatePage />);

		expect(
			await screen.findByRole('heading', { name: 'RX-3P9A · Posible duplicado, certeza media' }),
		).toBeInTheDocument();
		expect(screen.getByText('Temis: 61% · coinciden nombre y celular. Decide si son la misma persona.')).toBeInTheDocument();
		const ours = screen.getByRole('heading', { name: 'Tu lista · Alcaldía de Cali' }).closest('section')!;
		expect(within(ours).getByText('Cédula ···· 1290')).toBeInTheDocument();
		const theirs = screen.getByRole('heading', { name: 'Ya registrado · Privado' }).closest('section')!;
		expect(within(theirs).getByText('PPT ···· 3301')).toBeInTheDocument();
	});

	test('exige el motivo, guarda la decisión y vuelve a la lista', async () => {
		at('/panel/entidad/lista/duplicado?codigo=RX-8M1C');
		const user = userEvent.setup();
		render(<DuplicatePage />);

		await user.click(await screen.findByRole('button', { name: 'Guardar decisión' }));
		expect(await screen.findByText('Escribe el motivo de tu decisión (mínimo 10 caracteres)')).toBeInTheDocument();
		expect(navigateTo).not.toHaveBeenCalled();

		await user.click(screen.getByRole('radio', { name: 'Sí, unificar' }));
		await user.type(screen.getByLabelText('Motivo'), 'Mismo puesto y misma persona');
		await user.click(screen.getByRole('button', { name: 'Guardar decisión' }));

		await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/panel/entidad/lista'));
		expect(loadList().decisions['RX-8M1C']).toEqual({ decision: 'merge', reason: 'Mismo puesto y misma persona' });
	});

	test('una decisión ya tomada no se vuelve a tomar', async () => {
		decideDuplicate('RX-3P9A', 'distinct', 'Familiares que comparten celular');
		at('/panel/entidad/lista/duplicado?codigo=RX-3P9A');
		render(<DuplicatePage />);

		expect(
			await screen.findByText('Ya decidiste: No, son distintas. Motivo: “Familiares que comparten celular”'),
		).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Guardar decisión' })).not.toBeInTheDocument();
	});

	test('el de certeza alta o un código desconocido no se revisa', async () => {
		at('/panel/entidad/lista/duplicado?codigo=RX-7K2F');
		render(<DuplicatePage />);

		expect(await screen.findByRole('heading', { name: 'No encontramos ese posible duplicado' })).toBeInTheDocument();
	});
});
