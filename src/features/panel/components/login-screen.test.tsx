import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { navigateTo } from '@/lib/navigation';
import { panelHandlers } from '@/test/panel-handlers';
import { API_URL, server } from '@/test/server';
import { loadPanelSession } from '../session';
import { LoginScreen } from './login-screen';

vi.mock('@/lib/navigation', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/navigation')>()),
	navigateTo: vi.fn(),
}));

function setup() {
	const user = userEvent.setup();
	render(<LoginScreen />);
	return {
		user,
		email: () => screen.getByLabelText('Correo institucional'),
		code: () => screen.getByLabelText('Código de 6 dígitos'),
		send: () => user.click(screen.getByRole('button', { name: 'Enviar código' })),
		enter: () => user.click(screen.getByRole('button', { name: 'Entrar' })),
	};
}

describe('L0 · ingreso al panel', () => {
	beforeEach(() => {
		vi.mocked(navigateTo).mockClear();
		sessionStorage.clear();
		window.history.pushState({}, '', '/panel/ingreso');
		server.use(...panelHandlers());
	});

	test('muestra la marca como Verídia, con tilde', () => {
		setup();
		expect(screen.getByRole('img', { name: 'Verídia' })).toBeInTheDocument();
		expect(screen.getByText('Las cuentas las crea el operador de Verídia; no hay registro abierto.')).toBeInTheDocument();
	});

	test('debajo del ingreso lleva a la app del funcionario', () => {
		setup();
		expect(screen.getByRole('link', { name: 'Iniciar sesión como funcionario' })).toHaveAttribute('href', '/app/ingreso/');
	});

	test('el primer paso pide solo el correo', () => {
		setup();
		expect(screen.getByLabelText('Correo institucional')).toBeInTheDocument();
		expect(screen.queryByLabelText('Código de 6 dígitos')).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument();
	});

	test('valida el correo antes de pedir el código', async () => {
		const { user, email, send } = setup();
		await user.type(email(), 'admin.demo');
		await send();

		expect(await screen.findByText('Escribe un correo válido, como nombre@cali.gov.co')).toBeInTheDocument();
		expect(screen.queryByLabelText('Código de 6 dígitos')).not.toBeInTheDocument();
	});

	test('pide el código, dice a dónde lo envió y entra a Pagos como entidad', async () => {
		const { user, email, code, send, enter } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await send();

		expect(await screen.findByText(/Te enviamos un código a/)).toHaveTextContent(
			'Te enviamos un código a a*****@cali.gov.co y al celular ***9001.',
		);
		expect(screen.queryByLabelText('Correo institucional')).not.toBeInTheDocument();
		expect(code()).toHaveFocus();
		await user.type(code(), '123456');
		await enter();

		await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/panel/entidad/pagos'));
		expect(loadPanelSession()?.user.role).toBe('entidad');
	});

	test('vuelve a la pantalla pedida en next', async () => {
		window.history.pushState({}, '', '/panel/ingreso?next=%2Fpanel%2Fentidad%2Fpagos%2Fresultado%3Fpago%3DP-0398');
		const { user, email, send, enter } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await send();
		await user.type(await screen.findByLabelText('Código de 6 dígitos'), '123456');
		await enter();

		await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/panel/entidad/pagos/resultado?pago=P-0398'));
	});

	test('el código incompleto no se envía', async () => {
		const { user, email, code, send, enter } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await send();
		await user.type(await screen.findByLabelText('Código de 6 dígitos'), '123');
		await enter();

		expect(await screen.findByText('El código tiene 6 dígitos')).toBeInTheDocument();
		expect(code()).toHaveValue('123');
		expect(navigateTo).not.toHaveBeenCalled();
	});

	test('un código errado dice cuántos intentos quedan y al tercero hay que pedir otro', async () => {
		const { user, email, code, send, enter } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await send();

		for (const left of ['Te quedan 2 intentos.', 'Te queda 1 intento.']) {
			await user.type(await screen.findByLabelText('Código de 6 dígitos'), '000000');
			await enter();
			expect(await screen.findByText(`Correo o código incorrectos. ${left}`)).toBeInTheDocument();
			expect(code()).toHaveValue('');
		}
		await user.type(code(), '000000');
		await enter();

		expect(await screen.findByText('El código ya no sirve. Pide uno nuevo.')).toBeInTheDocument();
		expect(screen.queryByLabelText('Código de 6 dígitos')).not.toBeInTheDocument();
		expect(email()).toHaveValue('admin.demo@cali.gov.co');
		expect(navigateTo).not.toHaveBeenCalled();
	});

	test('cambiar el correo vuelve al primer paso con el correo escrito', async () => {
		const { user, email, send } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await send();
		await user.type(await screen.findByLabelText('Código de 6 dígitos'), '123');

		await user.click(screen.getByRole('button', { name: 'Cambiar correo' }));
		expect(screen.queryByLabelText('Código de 6 dígitos')).not.toBeInTheDocument();
		expect(email()).toHaveValue('admin.demo@cali.gov.co');
		expect(navigateTo).not.toHaveBeenCalled();
	});

	test('la veeduría entra a su bandeja', async () => {
		const { user, email, send, enter } = setup();
		await user.type(email(), 'veeduria.demo@veridia.example');
		await send();
		await user.type(await screen.findByLabelText('Código de 6 dígitos'), '123456');
		await enter();

		await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/panel/veeduria/bandeja'));
		expect(loadPanelSession()?.user).toEqual({ name: 'Veeduría Demo', role: 'veeduria', entity: null });
	});

	test('no muestra accesos de prototipo', () => {
		setup();
		expect(screen.queryByText('Prototipo:')).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: /Entrar como/ })).not.toBeInTheDocument();
	});

	test('sin conexión lo dice', async () => {
		server.use(http.post(`${API_URL}/panel/sesion/codigo`, () => HttpResponse.error()));
		const { user, email, send } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await send();

		expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor');
	});

	test('con demasiados intentos pide esperar un minuto', async () => {
		const { user, email, send } = setup();
		await user.type(email(), 'nadie@cali.gov.co');
		for (let i = 0; i < 5; i++) {
			await send();
			await user.click(await screen.findByRole('button', { name: 'Cambiar correo' }));
		}
		await send();

		expect(await screen.findByText('Demasiados intentos. Espera un minuto y vuelve a intentarlo.')).toBeInTheDocument();
	});
});
