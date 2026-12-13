import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, expect } from 'vitest';
import { server } from './server';

// Se activa al cargar el setup (no en beforeAll) porque algunos clientes, como Better Auth,
// guardan la referencia a `fetch` al importarse.
server.listen({ onUnhandledFrame: 'error' });

// Una request sin handler hace fallar la prueba aunque el código atrape el error de red:
// ninguna prueba debe tocar la red real ni depender de un backend no simulado.
const unhandled: string[] = [];
server.events.on('request:unhandled', ({ request }) => {
	unhandled.push(`${request.method} ${request.url}`);
});

// jsdom no implementa elementFromPoint; input-otp lo usa para detectar gestores de contraseñas.
document.elementFromPoint ??= () => null;
// jsdom tampoco implementa scrollTo (la app sube al inicio al cambiar de pantalla).
window.scrollTo = () => {};
// jsdom no implementa ResizeObserver; Radix lo usa para medir controles como la casilla de verificación.
// jsdom no dibuja en canvas: sin contexto 2D, la firma solo registra que hubo trazo.
HTMLCanvasElement.prototype.getContext = () => null;
globalThis.ResizeObserver ??= class {
	observe() {}
	unobserve() {}
	disconnect() {}
};

afterEach(() => {
	server.resetHandlers();
	cleanup();
	const requests = unhandled.splice(0);
	expect(requests, 'Requests sin handler de MSW').toEqual([]);
});
afterAll(() => server.close());
