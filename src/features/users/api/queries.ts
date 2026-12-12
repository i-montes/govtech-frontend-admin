import { useApiQuery } from '@/lib/api/swr';
import { usersSchema, userSchema } from '../schemas';

// BORRADOR / EJEMPLO de cómo se organiza una feature.

/** Keys de SWR de la feature. Siempre se construyen aquí, nunca a mano en componentes. */
export const usersKeys = {
	list: '/users',
	detail: (id: string) => `/users/${id}`,
};

export function useUsers() {
	// Polling cada 30 s; se pausa sin conexión y reintenta con backoff (ver defaultQueryConfig).
	return useApiQuery(usersKeys.list, { schema: usersSchema, refreshInterval: 30_000 });
}

export function useUser(id: string | null) {
	return useApiQuery(id ? usersKeys.detail(id) : null, { schema: userSchema });
}
