import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { navigateTo } from '@/lib/navigation';
import { createDemoPanelAuth } from '../auth';
import { loadPanelSession } from '../session';
import { LoginScreen } from './login-screen';

vi.mock('@/lib/navigation', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/navigation')>()),
	navigateTo: vi.fn(),
}));

function setup() {
	const user = userEvent.setup();
	render(<LoginScreen auth={createDemoPanelAuth()} />);
	return {
		user,
		email: () => screen.getByLabelText('Correo institucional'),
		code: () => screen.getByLabelText('Código de 6 dígitos'),
		enter: () => user.click(screen.getByRole('button', { name: 'Entrar' })),
	};
}

describe('L0 · ingreso al panel', () => {
	beforeEach(() => {
		vi.mocked(navigateTo).mockClear();
		sessionStorage.clear();
		window.history.pushState({}, '', '/panel/ingreso');
	});

	test('valida el correo antes de pedir el código', async () => {
		const { user, email, code, enter } = setup();
		await user.type(email(), 'admin.demo');
		await enter();

		expect(await screen.findByText('Escribe un correo válido, como nombre@cali.gov.co')).toBeInTheDocument();
		expect(code()).toBeDisabled();
	});

	test('pide el código, dice a dónde lo envió y entra a Pagos como entidad', async () => {
		const { user, email, code, enter } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await enter();

		expect(await screen.findByText('Te lo enviamos a a*****@cali.gov.co y al celular ***9001.')).toBeInTheDocument();
		await user.type(code(), '123456');
		await enter();

		await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/panel/entidad/pagos'));
		expect(loadPanelSession()?.user.role).toBe('entidad');
	});

	test('vuelve a la pantalla pedida en next', async () => {
		window.history.pushState({}, '', '/panel/ingreso?next=%2Fpanel%2Fentidad%2Fpagos%2Fresultado%3Fpago%3DP-0398');
		const { user, email, enter } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await enter();
		await user.type(await screen.findByLabelText('Código de 6 dígitos'), '123456');
		await enter();

		await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/panel/entidad/pagos/resultado?pago=P-0398'));
	});

	test('el código incompleto no se envía', async () => {
		const { user, email, code, enter } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await enter();
		await user.type(await screen.findByLabelText('Código de 6 dígitos'), '123');
		await enter();

		expect(await screen.findByText('El código tiene 6 dígitos')).toBeInTheDocument();
		expect(code()).toHaveValue('123');
		expect(navigateTo).not.toHaveBeenCalled();
	});

	test('un código errado dice cuántos intentos quedan y al tercero hay que pedir otro', async () => {
		const { user, email, code, enter } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await enter();

		for (const left of ['Te quedan 2 intentos.', 'Te queda 1 intento.']) {
			await user.type(await screen.findByLabelText('Código de 6 dígitos'), '000000');
			await enter();
			expect(await screen.findByText(`Correo o código incorrectos. ${left}`)).toBeInTheDocument();
			expect(code()).toHaveValue('');
		}
		await user.type(code(), '000000');
		await enter();

		expect(await screen.findByText('El código ya no sirve. Presiona Entrar para pedir uno nuevo.')).toBeInTheDocument();
		expect(code()).toBeDisabled();
		expect(navigateTo).not.toHaveBeenCalled();
	});

	test('cambiar el correo invalida el código pedido', async () => {
		const { user, email, code, enter } = setup();
		await user.type(email(), 'admin.demo@cali.gov.co');
		await enter();
		await waitFor(() => expect(code()).toBeEnabled());

		await user.type(email(), 'x');
		expect(code()).toBeDisabled();
	});

	test('los accesos de prototipo entran con cada cuenta de prueba', async () => {
		const { user } = setup();
		await user.click(screen.getByRole('button', { name: 'Entrar como veeduría' }));

		await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/panel/veeduria/bandeja'));
		expect(loadPanelSession()?.user).toEqual({ name: 'Veeduría Demo', role: 'veeduria', entity: null });
	});

	test('con demasiados intentos pide esperar un minuto', async () => {
		const { user, email, enter } = setup();
		await user.type(email(), 'nadie@cali.gov.co');
		for (let i = 0; i < 5; i++) {
			await enter();
			await user.type(email(), 'x');
		}
		await enter();

		expect(await screen.findByText('Demasiados intentos. Espera un minuto y vuelve a intentarlo.')).toBeInTheDocument();
	});
});
