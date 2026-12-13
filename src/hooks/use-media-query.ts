import { useSyncExternalStore } from 'react';

/** Puntos de quiebre de Tailwind que usa el panel. */
export const breakpoints = {
	/** Tablas completas en lugar de tarjetas. */
	md: '(min-width: 48rem)',
	/** Menú lateral en lugar de la barra superior. */
	lg: '(min-width: 64rem)',
} as const;

/**
 * true si la pantalla cumple la media query. Sin `matchMedia` (SSR o jsdom)
 * asume escritorio, que es el diseño original del panel.
 */
export function useMediaQuery(query: string) {
	return useSyncExternalStore(
		(callback) => {
			if (typeof window.matchMedia !== 'function') return () => {};
			const list = window.matchMedia(query);
			list.addEventListener('change', callback);
			return () => list.removeEventListener('change', callback);
		},
		() => (typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : true),
		() => true,
	);
}
