import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { navigateTo, replaceWith } from '@/lib/navigation';
import { panelHandlers } from '@/test/panel-handlers';
import { server } from '@/test/server';
import { DEMO_PANEL_CODE, demoPanelAccounts, httpPanelAuth } from '../auth';
import { chargeActionFor, getAlert, personalDataViews } from '../oversight';
import { savePanelSession } from '../session';
import { CasePage, ChargePage, InboxPage } from './panel-pages';

vi.mock('@/lib/navigation', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/navigation')>()),
	navigateTo: vi.fn(),
	replaceWith: vi.fn(),
}));

async function signIn(role: keyof typeof demoPanelAccounts) {
	const request = await httpPanelAuth.requestCode(demoPanelAccounts[role]);
	if (request.status !== 'sent') throw new Error('sin código');
	const result = await httpPanelAuth.verifyCode({ requestId: request.requestId, code: DEMO_PANEL_CODE });
	if (result.status !== 'ok') throw new Error('sin sesión');
	savePanelSession(result.session);
}

const at = (path: string) => window.history.pushState({}, '', path);

beforeEach(() => {
	vi.mocked(navigateTo).mockClear();
	vi.mocked(replaceWith).mockClear();
	sessionStorage.clear();
	server.use(...panelHandlers());
});

describe('V1 · bandeja', () => {
	beforeEach(() => signIn('veeduria'));

	test('muestra las cifras, las pestañas y las alertas sin auditar', async () => {
		at('/panel/veeduria/bandeja');
		render(<InboxPage />);

		const table = await screen.findByRole('table', { name: 'Alertas de todas las entidades' });
		expect(within(table).getAllByRole('row')).toHaveLength(10);
		expect(screen.getByText('Abiertas sin respuesta').previousSibling).toHaveTextContent('7');
		expect(screen.getByText('Auditadas este mes').previousSibling).toHaveTextContent('2');
		expect(within(table).getByRole('link', { name: 'E-7F3A' })).toHaveAttribute('href', '/panel/veeduria/caso?codigo=E-7F3A');
		expect(within(table).getByRole('link', { name: 'E-91B0' })).toHaveAttribute('href', '/panel/veeduria/cobro?codigo=E-91B0');
		expect(within(table).queryByRole('link', { name: 'P-7C11' })).not.toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Bitácora de admins' })).toHaveAttribute('href', '/panel/veeduria/bitacora');
	});

	test('los filtros cambian la lista y avisan cuando no queda nada', async () => {
		const user = userEvent.setup();
		render(<InboxPage />);
		await screen.findByRole('table', { name: 'Alertas de todas las entidades' });

		await user.selectOptions(screen.getByLabelText('Estado'), 'audited');
		const table = screen.getByRole('table', { name: 'Alertas de todas las entidades' });
		expect(within(table).getByText('E-5B77')).toBeInTheDocument();
		expect(within(table).queryByText('E-7F3A')).not.toBeInTheDocument();

		await user.selectOptions(screen.getByLabelText('Entidad'), 'Gobierno nacional');
		expect(screen.getByText('No hay alertas con estos filtros.')).toBeInTheDocument();
	});

	test('la entidad no puede abrir la bandeja de la veeduría', async () => {
		sessionStorage.clear();
		await signIn('entidad');
		render(<InboxPage />);
		await waitFor(() => expect(replaceWith).toHaveBeenCalledWith('/panel/entidad/pagos'));
	});
});

describe('V2 · entrega no reconocida', () => {
	beforeEach(async () => {
		await signIn('veeduria');
		at('/panel/veeduria/caso?codigo=E-7F3A');
	});

	test('cerrar como auditada exige la nota y la suma a la línea de tiempo', async () => {
		const user = userEvent.setup();
		render(<CasePage />);
		await screen.findByRole('heading', { name: 'E-7F3A · Entrega no reconocida' });

		await user.click(screen.getByRole('button', { name: 'Cerrar como auditada' }));
		expect(screen.getByText('Escribe la nota de auditoría (mínimo 10 caracteres)')).toBeInTheDocument();
		expect(getAlert('E-7F3A')!.status).toBe('answered');

		await user.type(screen.getByLabelText('Nota de auditoría'), 'Revisé la foto del punto');
		await user.click(screen.getByRole('button', { name: 'Cerrar como auditada' }));

		expect(await screen.findByRole('status')).toHaveTextContent('Cerraste el caso como auditado.');
		expect(screen.getByText('Cerrada como auditada por la veeduría')).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Cerrar como auditada' })).not.toBeInTheDocument();
		expect(getAlert('E-7F3A')!.status).toBe('audited');
	});

	test('pedir más información deja el caso abierto', async () => {
		const user = userEvent.setup();
		render(<CasePage />);
		await user.type(await screen.findByLabelText('Nota de auditoría'), 'Falta la foto del punto');
		await user.click(screen.getByRole('button', { name: 'Pedir más información a la entidad' }));

		expect(await screen.findByRole('status')).toHaveTextContent('Pediste más información a la entidad.');
		expect(getAlert('E-7F3A')!.status).toBe('open');
	});

	test('los datos del comerciante solo se ven con un motivo, que queda registrado', async () => {
		const user = userEvent.setup();
		render(<CasePage />);
		expect(await screen.findByText(/Los datos personales están ocultos/)).toBeInTheDocument();
		expect(screen.queryByText(/Ana María Pérez/)).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Ver datos del comerciante' }));
		await user.click(screen.getByRole('button', { name: 'Ver datos' }));
		expect(screen.getByText('Escribe para qué necesitas los datos (mínimo 10 caracteres)')).toBeInTheDocument();
		expect(personalDataViews()).toEqual([]);

		await user.type(screen.getByLabelText('Motivo para ver los datos'), 'Confirmar el celular');
		await user.click(screen.getByRole('button', { name: 'Ver datos' }));
		expect(screen.getByText(/Ana María Pérez/)).toBeInTheDocument();
		expect(personalDataViews()).toMatchObject([{ code: 'E-7F3A', reason: 'Confirmar el celular' }]);
	});

	test('un código que no es un caso muestra que no existe', async () => {
		at('/panel/veeduria/caso?codigo=P-7C11');
		render(<CasePage />);
		expect(await screen.findByRole('heading', { name: 'No encontramos ese caso' })).toBeInTheDocument();
	});
});

describe('V2b · posible cobro indebido', () => {
	beforeEach(async () => {
		await signIn('veeduria');
		at('/panel/veeduria/cobro?codigo=E-91B0');
	});

	test('guarda la acción elegida con su nota', async () => {
		const user = userEvent.setup();
		render(<ChargePage />);
		expect(await screen.findByText('Solo la ve la veeduría.')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Guardar' }));
		expect(screen.getByText('Escribe la nota de auditoría (mínimo 10 caracteres)')).toBeInTheDocument();
		expect(chargeActionFor('E-91B0')).toBeNull();

		await user.click(screen.getByRole('radio', { name: 'Remitir a control' }));
		await user.type(screen.getByLabelText('Nota de auditoría'), 'Remito a Procuraduría');
		await user.click(screen.getByRole('button', { name: 'Guardar' }));

		expect(await screen.findByRole('status')).toHaveTextContent('Guardado: Remitir a control');
		expect(chargeActionFor('E-91B0')).toMatchObject({ action: 'refer', note: 'Remito a Procuraduría' });
		expect(getAlert('E-91B0')!.status).toBe('audited');
	});

	test('la entidad no puede ver la denuncia', async () => {
		sessionStorage.clear();
		await signIn('entidad');
		render(<ChargePage />);
		await waitFor(() => expect(replaceWith).toHaveBeenCalledWith('/panel/entidad/pagos'));
		expect(screen.queryByText('Solo la ve la veeduría.')).not.toBeInTheDocument();
	});
});
