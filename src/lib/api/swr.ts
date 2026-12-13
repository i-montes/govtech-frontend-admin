import useSWR, { mutate, type SWRConfiguration, type SWRResponse } from 'swr';
import useSWRMutation, { type SWRMutationConfiguration } from 'swr/mutation';
import type { z } from 'zod';
import { ApiError, apiFetch } from './client';

const MAX_RETRIES = 5;

/**
 * Política por defecto de todas las consultas.
 * Se aplica en los hooks (no con <SWRConfig>) porque cada isla de Astro es un árbol
 * de React separado; la caché de SWR es global y sí se comparte entre islas.
 */
export const defaultQueryConfig: SWRConfiguration = {
	revalidateOnFocus: true,
	// Al recuperar la conexión, vuelve a consultar.
	revalidateOnReconnect: true,
	// Sin conexión no se hace polling; se reanuda solo al volver la red.
	refreshWhenOffline: false,
	refreshWhenHidden: false,
	dedupingInterval: 2_000,
	// Reintentos con backoff exponencial, solo para errores recuperables.
	// SWR pasa `retryCount` ya contando este reintento: 1 en el primero.
	onErrorRetry: (error, _key, _config, revalidate, opts) => {
		if (error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429) {
			return; // 4xx: reintentar no lo arregla.
		}
		if (opts.retryCount > MAX_RETRIES) return;
		const delay = Math.min(1_000 * 2 ** (opts.retryCount - 1), 30_000);
		setTimeout(() => revalidate(opts), delay);
	},
};

export type QueryOptions<T> = SWRConfiguration<T, ApiError> & {
	schema?: z.ZodType<T>;
};

/**
 * Consulta GET al backend.
 * - `path` null => no consulta (dependiente / deshabilitada).
 * - Para consultar periódicamente: `{ refreshInterval: 30_000 }`.
 * - Estados: `isLoading` (primera carga), `isValidating` (refrescando), `error`.
 *   Para "sin conexión" combinar con `useOnlineStatus()`.
 */
export function useApiQuery<T>(path: string | null, options: QueryOptions<T> = {}): SWRResponse<T, ApiError> {
	const { schema, ...config } = options;
	return useSWR<T, ApiError>(path, (p: string) => apiFetch<T>(p, { schema }), {
		...defaultQueryConfig,
		...config,
	});
}

type MutationMethod = 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Escritura al backend. Tras éxito, invalida las keys que se pasen en `revalidate`.
 * Ej: useApiMutation<User, NewUser>('/users', 'POST', { revalidate: [usersKeys.list] })
 */
export function useApiMutation<TData, TArg = void>(
	path: string,
	method: MutationMethod,
	options: SWRMutationConfiguration<TData, ApiError, string, TArg> & {
		schema?: z.ZodType<TData>;
		revalidate?: string[];
	} = {},
) {
	const { schema, revalidate = [], ...config } = options;
	return useSWRMutation<TData, ApiError, string, TArg>(
		path,
		(p, { arg }) => apiFetch<TData>(p, { method, body: arg, schema }),
		{
			...config,
			onSuccess: async (data, key, cfg) => {
				await Promise.all(revalidate.map((k) => mutate(k)));
				config.onSuccess?.(data, key, cfg);
			},
		},
	);
}
