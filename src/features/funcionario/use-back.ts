import { useCallback } from 'react';

import { useFuncionarioStore } from './store';
import type { ScreenId } from './screens';

/**
 * "Volver": usa el historial del navegador si la app apiló pantallas; si se
 * entró por enlace directo, va a `fallback` sin salir de la app.
 */
export function useBack() {
	const depth = useFuncionarioStore((s) => s.depth);
	const navigate = useFuncionarioStore((s) => s.navigate);

	return useCallback(
		(fallback: ScreenId) => {
			if (depth > 0) window.history.back();
			else navigate(fallback, { replace: true });
		},
		[depth, navigate],
	);
}
