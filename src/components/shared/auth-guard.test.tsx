import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { authHandlers } from '@/test/auth-handlers';
import { server } from '@/test/server';

// El cliente de Better Auth guarda la sesión en estado de módulo: cada prueba carga
// módulos nuevos para empezar sin sesión en caché (como una carga de página real).
async function loadGuard() {
	vi.resetModules();
	const [{ AuthGuard }, { replaceWith }] = await Promise.all([import('./auth-guard'), import('@/lib/navigation')]);
	return { AuthGuard, replaceWith: vi.mocked(replaceWith) };
}

vi.mock('@/lib/navigation', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/navigation')>()),
	replaceWith: vi.fn(),
}));

describe('AuthGuard', () => {
	beforeEach(() => {
		window.history.pushState({}, '', '/usuarios?page=2');
	});

	test('con sesión muestra el contenido', async () => {
		server.use(authHandlers.signedIn());
		const { AuthGuard, replaceWith } = await loadGuard();
		render(<AuthGuard>contenido privado</AuthGuard>);

		expect(await screen.findByText('contenido privado')).toBeInTheDocument();
		expect(replaceWith).not.toHaveBeenCalled();
	});

	test('sin sesión no muestra el contenido y redirige al login con la ruta actual', async () => {
		server.use(authHandlers.signedOut());
		const { AuthGuard, replaceWith } = await loadGuard();
		render(<AuthGuard>contenido privado</AuthGuard>);

		await waitFor(() => expect(replaceWith).toHaveBeenCalledWith('/login?next=%2Fusuarios%3Fpage%3D2'));
		expect(screen.queryByText('contenido privado')).not.toBeInTheDocument();
	});
});
