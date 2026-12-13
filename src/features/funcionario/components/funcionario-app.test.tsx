import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { useFuncionarioStore } from '../store';
import { FuncionarioApp } from './funcionario-app';

function openAt(hash: string) {
	window.history.replaceState(null, '', `/app${hash}`);
	return render(<FuncionarioApp />);
}

async function fillLogin(user: ReturnType<typeof userEvent.setup>) {
	await user.type(screen.getByLabelText('Número de documento'), '52880921');
	await user.type(screen.getByLabelText('Fecha de expedición'), '2011-07-20');
	await user.click(screen.getByRole('button', { name: 'Enviar código' }));
	await screen.findByRole('heading', { name: 'Ingresa el código' });
}

async function enterCode(user: ReturnType<typeof userEvent.setup>, code: string) {
	await user.type(screen.getByLabelText('Código de 4 dígitos'), code);
	await user.click(screen.getByRole('button', { name: 'Verificar' }));
}

beforeEach(() => {
	useFuncionarioStore.setState(useFuncionarioStore.getInitialState(), true);
});

describe('inicio de sesión del funcionario', () => {
	test('valida el documento y la fecha antes de pedir el código', async () => {
		const user = userEvent.setup();
		openAt('#F01');

		await user.click(screen.getByRole('button', { name: 'Enviar código' }));

		expect(await screen.findByText('Solo números, entre 5 y 12 dígitos')).toBeInTheDocument();
		expect(screen.getByText('Elige la fecha de expedición')).toBeInTheDocument();
		expect(screen.getByLabelText('Fecha de expedición')).toHaveAttribute('type', 'date');
		expect(window.location.hash).toBe('#F01');
	});

	test('con cualquier documento y el código 1234 llega a la jornada, y el PIN la desbloquea', async () => {
		const user = userEvent.setup();
		openAt('#F01');

		await fillLogin(user);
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

	test('al tercer código errado bloquea, y volver a intentar sigue bloqueado', async () => {
		const user = userEvent.setup();
		openAt('#F01');
		await fillLogin(user);

		await enterCode(user, '1111');
		await screen.findByText('Datos incorrectos');
		await enterCode(user, '2222');
		expect(await screen.findByText('Intento 3 de 3. Por seguridad no decimos cuál dato falló.', { exact: false })).toBeInTheDocument();
		await enterCode(user, '3333');

		expect(await screen.findByText('Fallaste 3 veces')).toBeInTheDocument();
		expect(window.location.hash).toBe('#F02c');
		expect(useFuncionarioStore.getState().loginLockedUntil - Date.now()).toBeGreaterThan(170_000);

		// Mientras dura el bloqueo, enviar los datos otra vez lleva de nuevo a F02c.
		act(() => useFuncionarioStore.getState().navigate('F01', { replace: true }));
		await user.type(screen.getByLabelText('Número de documento'), '52880921');
		await user.type(screen.getByLabelText('Fecha de expedición'), '2011-07-20');
		await user.click(screen.getByRole('button', { name: 'Enviar código' }));
		expect(await screen.findByText('Fallaste 3 veces')).toBeInTheDocument();
	});

	test('sin datos de inicio de sesión no deja ver pantallas internas', () => {
		useFuncionarioStore.setState({ login: null });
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
