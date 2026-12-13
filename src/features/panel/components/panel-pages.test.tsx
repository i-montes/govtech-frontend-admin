import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { navigateTo, replaceWith } from '@/lib/navigation';
import { createDemoPanelAuth, DEMO_PANEL_CODE, demoPanelAccounts, demoPanelAuth, type PanelAuth } from '../auth';
import { getPayment } from '../payments';
import { loadPanelSession, savePanelSession } from '../session';
import { PaymentResultPage, PaymentReviewPage, PaymentsPage } from './panel-pages';
import { PanelShell } from './panel-shell';

vi.mock('@/lib/navigation', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/navigation')>()),
	navigateTo: vi.fn(),
	replaceWith: vi.fn(),
}));

async function signIn(role: keyof typeof demoPanelAccounts) {
	// Una demo nueva: la de la app tiene el límite de 5 por minuto.
	const auth = createDemoPanelAuth();
	const request = await auth.requestCode(demoPanelAccounts[role]);
	if (request.status !== 'sent') throw new Error('sin código');
	const result = await auth.verifyCode({ requestId: request.requestId, code: DEMO_PANEL_CODE });
	if (result.status !== 'ok') throw new Error('sin sesión');
	savePanelSession(result.session);
	return result.session;
}

function at(path: string) {
	window.history.pushState({}, '', path);
}

const YELLOW = 12;

describe('marco del panel', () => {
	beforeEach(() => {
		vi.mocked(navigateTo).mockClear();
		vi.mocked(replaceWith).mockClear();
		sessionStorage.clear();
	});

	test('sin sesión manda al ingreso y recuerda a dónde iba', async () => {
		at('/panel/entidad/pagos');
		render(<PaymentsPage />);

		await waitFor(() => expect(replaceWith).toHaveBeenCalledWith('/panel/ingreso?next=%2Fpanel%2Fentidad%2Fpagos'));
		expect(screen.queryByRole('navigation', { name: 'Panel' })).not.toBeInTheDocument();
	});

	test('la veeduría no ve pantallas de la entidad: va a su bandeja', async () => {
		await signIn('veeduria');
		at('/panel/entidad/pagos');
		render(<PaymentsPage />);

		await waitFor(() => expect(replaceWith).toHaveBeenCalledWith('/panel/veeduria/bandeja'));
		expect(screen.queryByText('Pagos a billetera')).not.toBeInTheDocument();
	});

	test('la entidad ve su menú con la sección actual marcada', async () => {
		await signIn('entidad');
		render(<PaymentsPage />);

		const nav = await screen.findByRole('navigation', { name: 'Panel' });
		expect(within(nav).getByText('Alcaldía de Cali')).toBeInTheDocument();
		expect(within(nav).getByRole('link', { name: 'Pagos' })).toHaveAttribute('aria-current', 'page');
		expect(within(nav).getAllByRole('link').map((l) => l.textContent)).toEqual([
			'Cargar listas',
			'Pagos',
			'Apoyos y puntos',
			'Compatibilidad',
			'Funcionarios',
			'Alertas',
		]);
	});

	test('una sesión que el servidor ya no acepta se borra y vuelve al ingreso', async () => {
		await signIn('entidad');
		const rejecting: PanelAuth = { ...demoPanelAuth, getSession: async () => null };
		at('/panel/entidad/pagos');
		render(
			<PanelShell role="entidad" current="/panel/entidad/pagos" auth={rejecting}>
				contenido
			</PanelShell>,
		);

		await waitFor(() => expect(replaceWith).toHaveBeenCalledWith('/panel/ingreso?next=%2Fpanel%2Fentidad%2Fpagos'));
		expect(loadPanelSession()).toBeNull();
		expect(screen.queryByText('contenido')).not.toBeInTheDocument();
	});

	test('sin conexión lo dice en vez de mostrar el panel', async () => {
		await signIn('entidad');
		const offline: PanelAuth = {
			...demoPanelAuth,
			getSession: async () => {
				throw new ApiError('sin red', 0);
			},
		};
		render(
			<PanelShell role="entidad" current="/panel/entidad/pagos" auth={offline}>
				contenido
			</PanelShell>,
		);

		expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor');
		expect(screen.queryByText('contenido')).not.toBeInTheDocument();
	});

	test('cerrar sesión la borra, la revoca y vuelve al ingreso', async () => {
		const session = await signIn('entidad');
		const user = userEvent.setup();
		render(<PaymentsPage />);
		await user.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));

		await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/panel/ingreso'));
		expect(loadPanelSession()).toBeNull();
		expect(await demoPanelAuth.getSession(session.token)).toBeNull();
	});
});

describe('pagos a billetera', () => {
	beforeEach(async () => {
		vi.mocked(navigateTo).mockClear();
		vi.mocked(replaceWith).mockClear();
		sessionStorage.clear();
		await signIn('entidad');
	});

	test('A2 lista los pagos y "Revisar con el semáforo" abre el pago por revisar', async () => {
		const user = userEvent.setup();
		render(<PaymentsPage />);

		const table = await screen.findByRole('table', { name: 'Pagos de la entidad' });
		const rows = within(table).getAllByRole('row').slice(1);
		expect(rows.map((r) => within(r).getAllByRole('cell')[2]?.textContent)).toEqual(['Por revisar', 'Pagado', 'Pagado']);
		expect(within(table).getByRole('link', { name: /P-0398/ })).toHaveAttribute(
			'href',
			'/panel/entidad/pagos/resultado?pago=P-0398',
		);
		expect(screen.getByLabelText('Monto por persona')).toHaveValue('$500.000 · lo fija la entidad');

		await user.click(screen.getByRole('button', { name: 'Revisar con el semáforo' }));
		expect(navigateTo).toHaveBeenCalledWith('/panel/entidad/pagos/revisar?pago=P-0412');
	});

	test('A2a filtra por resultado y no deja enviar hasta decidir cada amarillo', async () => {
		at('/panel/entidad/pagos/revisar?pago=P-0412');
		const user = userEvent.setup();
		render(<PaymentReviewPage />);

		expect(await screen.findByRole('heading', { name: 'Revisar antes de pagar · P-0412' })).toBeInTheDocument();
		const send = screen.getByRole('button', { name: 'Enviar a segundo admin' });
		expect(send).toBeDisabled();
		expect(screen.getByRole('status')).toHaveTextContent(`Faltan ${YELLOW} amarillos por decidir`);

		await user.click(screen.getByRole('radio', { name: 'Rojo (3)' }));
		expect(screen.getByText('RX-7K2F · ···· 4567')).toBeInTheDocument();
		expect(screen.getAllByText('Rojo · SMS enviado')).toHaveLength(3);
		expect(screen.queryByRole('button', { name: /Pagar con alerta/ })).not.toBeInTheDocument();

		await user.click(screen.getByRole('radio', { name: `Amarillo (${YELLOW})` }));
		const pay = screen.getAllByRole('button', { name: /^Pagar con alerta/ });
		expect(pay).toHaveLength(YELLOW);
		for (const button of pay.slice(1)) await user.click(button);
		await user.click(screen.getByRole('button', { name: 'No pagar · RX-3P9A' }));

		expect(screen.getByRole('button', { name: 'No pagar · RX-3P9A' })).toHaveAttribute('aria-pressed', 'true');
		expect(screen.queryByRole('status')).not.toBeInTheDocument();
		await user.click(send);

		expect(navigateTo).toHaveBeenCalledWith('/panel/entidad/pagos/resultado?pago=P-0412');
		expect(getPayment('P-0412')).toMatchObject({ status: 'paid', decisions: { 'RX-3P9A': 'skip', 'RX-8M1C': 'pay' } });
	});

	test('A2b muestra lo pagado con alerta según las decisiones', async () => {
		at('/panel/entidad/pagos/revisar?pago=P-0412');
		const user = userEvent.setup();
		const review = render(<PaymentReviewPage />);
		for (const button of await screen.findAllByRole('button', { name: /^Pagar con alerta/ })) await user.click(button);
		await user.click(screen.getByRole('button', { name: 'Enviar a segundo admin' }));
		review.unmount();

		at('/panel/entidad/pagos/resultado?pago=P-0412');
		render(<PaymentResultPage />);

		expect(await screen.findByRole('heading', { name: 'Resultado · P-0412' })).toBeInTheDocument();
		expect(screen.getByText('Con alerta').previousSibling).toHaveTextContent(String(YELLOW));
		expect(screen.getAllByText('Pagado · con alerta')).toHaveLength(YELLOW);
		expect(screen.getByText('Fallidos (billetera inactiva)').previousSibling).toHaveTextContent('4');
	});

	test('un pago ya pagado no se vuelve a revisar: va a su resultado', async () => {
		at('/panel/entidad/pagos/revisar?pago=P-0398');
		render(<PaymentReviewPage />);

		await waitFor(() => expect(replaceWith).toHaveBeenCalledWith('/panel/entidad/pagos/resultado?pago=P-0398'));
	});

	test('un pago que no existe lo dice', async () => {
		at('/panel/entidad/pagos/resultado?pago=P-9999');
		render(<PaymentResultPage />);

		expect(await screen.findByRole('heading', { name: 'No encontramos ese pago' })).toBeInTheDocument();
	});
});
