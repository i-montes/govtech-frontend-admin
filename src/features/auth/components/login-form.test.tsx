import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { navigateTo } from '@/lib/navigation';
import { authHandlers } from '@/test/auth-handlers';
import { API_URL, server } from '@/test/server';
import { LoginForm } from './login-form';

vi.mock('@/lib/navigation', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/navigation')>()),
	navigateTo: vi.fn(),
}));

async function fillAndSubmit(email: string, password: string) {
	const user = userEvent.setup();
	if (email) await user.type(screen.getByLabelText('Correo'), email);
	if (password) await user.type(screen.getByLabelText('Contraseña'), password);
	await user.click(screen.getByRole('button', { name: 'Ingresar' }));
}

describe('LoginForm', () => {
	beforeEach(() => {
		vi.mocked(navigateTo).mockClear();
		window.history.pushState({}, '', '/login');
		server.use(authHandlers.signedOut());
	});

	test('valida los campos sin llamar al backend', async () => {
		render(<LoginForm />);
		await fillAndSubmit('no-es-correo', '123');

		expect(await screen.findByText('Correo no válido')).toBeInTheDocument();
		expect(screen.getByText('Mínimo 8 caracteres')).toBeInTheDocument();
		expect(screen.getByLabelText('Correo')).toHaveAttribute('aria-invalid', 'true');
		// Sin handler de sign-in: si se llamara al backend, MSW haría fallar la prueba.
	});

	test('envía las credenciales y redirige a la ruta de `next`', async () => {
		let body: unknown;
		server.use(
			http.post(`${API_URL}/api/auth/sign-in/email`, async ({ request }) => {
				body = await request.json();
				return HttpResponse.json({ redirect: false, token: 't', user: { id: 'u1' } });
			}),
		);
		window.history.pushState({}, '', '/login?next=%2Fusuarios');
		render(<LoginForm />);

		await fillAndSubmit('ana@gov.co', 'contraseña-segura');

		await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/usuarios'));
		expect(body).toMatchObject({ email: 'ana@gov.co', password: 'contraseña-segura' });
	});

	test('no redirige a otro dominio aunque venga en `next`', async () => {
		server.use(authHandlers.signInOk());
		window.history.pushState({}, '', '/login?next=%2F%2Fevil.com');
		render(<LoginForm />);

		await fillAndSubmit('ana@gov.co', 'contraseña-segura');

		await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/'));
	});

	test('muestra el error del servidor y no redirige', async () => {
		server.use(authHandlers.signInFails('Correo o contraseña incorrectos'));
		render(<LoginForm />);

		await fillAndSubmit('ana@gov.co', 'contraseña-mala');

		expect(await screen.findByText('Correo o contraseña incorrectos')).toBeInTheDocument();
		expect(navigateTo).not.toHaveBeenCalled();
		expect(screen.getByRole('button', { name: 'Ingresar' })).toBeEnabled();
	});
});
