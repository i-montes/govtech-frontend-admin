import type { z } from 'zod';
import { env } from '@/lib/env';

/** Error HTTP del backend. `status` 0 = fallo de red (sin respuesta). */
export class ApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
		readonly body?: unknown,
	) {
		super(message);
		this.name = 'ApiError';
	}

	get isNetworkError() {
		return this.status === 0;
	}

	get isUnauthorized() {
		return this.status === 401;
	}
}

type ApiRequestOptions<T> = Omit<RequestInit, 'body'> & {
	/** Se serializa como JSON. */
	body?: unknown;
	/** Si se da, la respuesta se valida y se tipa con este schema. */
	schema?: z.ZodType<T>;
};

/**
 * Único punto de salida HTTP hacia el backend. Nunca uses `fetch` directo en componentes.
 * - Antepone PUBLIC_API_URL y envía cookies (`credentials: 'include'`) para la sesión de Better Auth.
 *   Las rutas con token Bearer (panel, operador) pasan `credentials: 'omit'`.
 * - Convierte respuestas no-2xx y fallos de red en `ApiError`.
 */
export async function apiFetch<T = unknown>(path: string, options: ApiRequestOptions<T> = {}): Promise<T> {
	const { body, schema, headers, ...init } = options;

	let response: Response;
	try {
		response = await fetch(new URL(path, env.PUBLIC_API_URL), {
			credentials: 'include',
			...init,
			headers: {
				Accept: 'application/json',
				...(body !== undefined && { 'Content-Type': 'application/json' }),
				...headers,
			},
			body: body !== undefined ? JSON.stringify(body) : undefined,
		});
	} catch (cause) {
		throw new ApiError('No se pudo conectar con el servidor', 0, cause);
	}

	const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined);

	if (!response.ok) {
		const message =
			data && typeof data === 'object' && 'message' in data && typeof data.message === 'string'
				? data.message
				: `Error ${response.status}`;
		throw new ApiError(message, response.status, data);
	}

	return schema ? schema.parse(data) : (data as T);
}
