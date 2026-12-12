import { createAuthClient } from 'better-auth/react';
import { env } from '@/lib/env';

/**
 * Cliente de Better Auth. El servidor de Better Auth vive en el backend
 * (PUBLIC_API_URL + /api/auth). Este proyecto NO instancia `betterAuth()`.
 *
 * Requisitos del backend: incluir el origen de este frontend en `trustedOrigins`
 * y permitir CORS con credenciales.
 */
export const authClient = createAuthClient({
	baseURL: env.PUBLIC_API_URL,
});

export const { useSession, signIn, signOut } = authClient;

export type Session = typeof authClient.$Infer.Session;
