import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { demoDocuments } from '@/mocks/workday';

type User = ReturnType<typeof userEvent.setup>;

// auth.ts guarda el token y el simulador del servidor (intentos, límite por minuto) a nivel de módulo:
// cada prueba importa módulos nuevos para no compartir ese estado (AGENTS.md §9).
let useFuncionarioStore: typeof import('../store').useFuncionarioStore;
let FuncionarioApp: typeof import('./funcionario-app').FuncionarioApp;

beforeEach(async () => {
	vi.resetModules();
	({ useFuncionarioStore } = await import('../store'));
	({ FuncionarioApp } = await import('./funcionario-app'));
});

function openAt(hash: string) {
	window.history.replaceState(null, '', `/app${hash}`);
	return render(<FuncionarioApp />);
}

async function fillLogin(user: User, documentNumber = '52880921') {
	await user.type(screen.getByLabelText('Número de documento'), documentNumber);
	await user.type(screen.getByLabelText('Fecha de expedición'), '2011-07-20');
	await user.click(screen.getByRole('button', { name: 'Enviar código' }));
}

async function enterCode(user: User, code: string) {
	await user.type(screen.getByLabelText('Código de 4 dígitos'), code);
	await user.click(screen.getByRole('button', { name: 'Verificar' }));
}

describe('inicio de sesión del funcionario', () => {
	test('valida el documento y la fecha antes de pedir el código', async () => {
		const user = userEvent.setup();
		openAt('#F01');

		await user.click(screen.getByRole('button', { name: 'Enviar código' }));

		expect(await screen.findByText('Solo números, entre 3 y 20 dígitos')).toBeInTheDocument();
		expect(screen.getByText('Elige la fecha de expedición')).toBeInTheDocument();
		expect(screen.getByLabelText('Fecha de expedición')).toHaveAttribute('type', 'date');
		expect(window.location.hash).toBe('#F01');
	});

	test('el pasaporte acepta letras', async () => {
		const user = userEvent.setup();
		openAt('#F01');

		await user.click(screen.getByRole('radio', { name: 'Pasaporte' }));
		await fillLogin(user, 'AB12345');

		expect(await screen.findByRole('heading', { name: 'Ingresa el código' })).toBeInTheDocument();
		expect(useFuncionarioStore.getState().login).toMatchObject({ documentType: 'PA', documentNumber: 'AB12345' });
	});

	test('con el código 1234 llega a la jornada, y el PIN la desbloquea', async () => {
		const user = userEvent.setup();
		openAt('#F01');

		await fillLogin(user);
		await screen.findByRole('heading', { name: 'Ingresa el código' });
		expect(screen.getByText('Lo enviamos al celular ***4521')).toBeInTheDocument();
		expect(screen.getByText('Por WhatsApp')).toBeInTheDocument();
		expect(window.location.hash).toBe('#F02');

		await enterCode(user, '9999');
		expect(await screen.findByText('Datos incorrectos')).toBeInTheDocument();
		expect(window.location.hash).toBe('#F02b');

		await enterCode(user, '1234');
		await screen.findByRole('heading', { name: 'Crea tu PIN' });

		await user.type(screen.getByLabelText('PIN de 4 dígitos'), '4321');
		await user.type(screen.getByLabelText('Confirma el PIN'), '4322');
		expect(screen.getByText('Los PIN no coinciden')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Guardar PIN' })).toBeDisabled();

		await user.clear(screen.getByLabelText('Confirma el PIN'));
		await user.type(screen.getByLabelText('Confirma el PIN'), '4321');
		await user.click(screen.getByRole('button', { name: 'Guardar PIN' }));

		await screen.findByRole('heading', { name: 'Preparando tu jornada' });
		const start = screen.getByRole('button', { name: 'Empezar jornada' });
		expect(start).toBeDisabled();
		await vi.waitFor(() => expect(start).toBeEnabled(), { timeout: 4000 });
		await user.click(start);

		expect(await screen.findByRole('heading', { name: /Hoy entregas/ })).toBeInTheDocument();
		expect(window.location.hash).toBe('#F06');

		await user.click(screen.getByRole('button', { name: 'Bloquear app' }));
		await screen.findByRole('heading', { name: 'Ingresa tu PIN' });

		await user.type(screen.getByLabelText('PIN de 4 dígitos'), '1111');
		await user.click(screen.getByRole('button', { name: 'Desbloquear' }));
		expect(await screen.findByText('Intento 2 de 3')).toBeInTheDocument();

		await user.type(screen.getByLabelText('PIN de 4 dígitos'), '4321');
		await user.click(screen.getByRole('button', { name: 'Desbloquear' }));
		expect(await screen.findByRole('heading', { name: /Hoy entregas/ })).toBeInTheDocument();
	}, 15_000);

	test('al tercer código errado el código muere: vuelve a F01 con aviso y sus datos', async () => {
		const user = userEvent.setup();
		openAt('#F01');
		await fillLogin(user);
		await screen.findByRole('heading', { name: 'Ingresa el código' });

		await enterCode(user, '1111');
		await screen.findByText('Datos incorrectos');
		await enterCode(user, '2222');
		expect(await screen.findByText(/Intento 3 de 3\. Por seguridad no decimos cuál dato falló/)).toBeInTheDocument();
		await enterCode(user, '3333');

		expect(await screen.findByText('El código ya no sirve. Revisa tus datos y pide uno nuevo.')).toBeInTheDocument();
		expect(window.location.hash).toBe('#F01');
		expect(screen.getByLabelText('Número de documento')).toHaveValue('52880921');

		// Pedir uno nuevo funciona de inmediato: no hay bloqueo por códigos errados.
		await user.click(screen.getByRole('button', { name: 'Enviar código' }));
		expect(await screen.findByRole('heading', { name: 'Ingresa el código' })).toBeInTheDocument();
	});

	test('con más de 5 intentos por minuto hace esperar en F02c', async () => {
		const user = userEvent.setup();
		openAt('#F01');
		await fillLogin(user);
		await screen.findByRole('heading', { name: 'Ingresa el código' });

		await enterCode(user, '1111');
		await screen.findByText('Datos incorrectos');
		await enterCode(user, '2222');
		await screen.findByText(/Intento 3 de 3/);
		await enterCode(user, '3333');
		await screen.findByText('El código ya no sirve. Revisa tus datos y pide uno nuevo.');

		// Sexta llamada del minuto (1 pedido + 3 verificaciones + este pedido = 5, el siguiente excede).
		await user.click(screen.getByRole('button', { name: 'Enviar código' }));
		await screen.findByRole('heading', { name: 'Ingresa el código' });
		await enterCode(user, '4444');

		expect(await screen.findByText('Demasiados intentos')).toBeInTheDocument();
		expect(window.location.hash).toBe('#F02c');
		expect(screen.getByRole('button', { name: 'Volver al inicio' })).toBeDisabled();
		expect(screen.getByRole('timer')).toHaveTextContent(/00:5\d|01:00/);
	});

	test('un celular sin aprobar muestra la espera y permite pedir otro código', async () => {
		const user = userEvent.setup();
		openAt('#F01');
		await fillLogin(user, demoDocuments.pendingDevice);
		await screen.findByRole('heading', { name: 'Ingresa el código' });
		await enterCode(user, '1234');

		expect(await screen.findByText('Este celular espera aprobación')).toBeInTheDocument();
		expect(window.location.hash).toBe('#F03');
		expect(useFuncionarioStore.getState().authenticated).toBe(false);

		await user.click(screen.getByRole('button', { name: 'Pedir otro código' }));
		expect(await screen.findByRole('heading', { name: 'Ingresa el código' })).toBeInTheDocument();
	});

	test('sin sesión no deja ver pantallas internas', () => {
		openAt('#F01');
		act(() => useFuncionarioStore.getState().navigate('F06'));

		expect(useFuncionarioStore.getState().screen).toBe('F01');
		expect(screen.getByRole('button', { name: 'Enviar código' })).toBeInTheDocument();
	});
});

describe('bloqueo automático', () => {
	test('se bloquea a los 3 minutos sin uso', () => {
		vi.useFakeTimers();
		try {
			openAt('#F06');
			expect(screen.getByRole('heading', { name: /Hoy entregas/ })).toBeInTheDocument();

			act(() => vi.advanceTimersByTime(3 * 60 * 1000 - 1000));
			expect(useFuncionarioStore.getState().screen).toBe('F06');

			act(() => vi.advanceTimersByTime(1000));
			expect(screen.getByRole('heading', { name: 'Ingresa tu PIN' })).toBeInTheDocument();
		} finally {
			vi.useRealTimers();
		}
	});

	test('se bloquea al salir de la app', () => {
		openAt('#F06');
		const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

		act(() => {
			document.dispatchEvent(new Event('visibilitychange'));
		});

		expect(screen.getByRole('heading', { name: 'Ingresa tu PIN' })).toBeInTheDocument();
		visibility.mockRestore();
	});
});
