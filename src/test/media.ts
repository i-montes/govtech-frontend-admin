import { vi } from 'vitest';

/**
 * Simula el ancho de pantalla: jsdom no implementa matchMedia. `width` en px; las
 * queries del panel son `(min-width: Nrem)` con 1rem = 16px.
 */
export function setScreenWidth(width: number) {
	vi.stubGlobal('matchMedia', (query: string) => {
		const rem = Number(/min-width:\s*([\d.]+)rem/.exec(query)?.[1] ?? 0);
		return {
			matches: width >= rem * 16,
			media: query,
			addEventListener: () => {},
			removeEventListener: () => {},
		};
	});
}
