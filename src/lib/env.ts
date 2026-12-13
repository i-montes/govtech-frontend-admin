import { z } from 'zod';

/**
 * Variables de entorno públicas, validadas al cargar el módulo.
 * Solo variables con prefijo PUBLIC_: se incrustan en el bundle del navegador.
 */
const envSchema = z.object({
	PUBLIC_API_URL: z.url(),
	/**
	 * Ingreso al panel: `api` llama al backend real; `demo` responde en el navegador
	 * con la forma de la API (cuentas de prueba, código 123456), para presentar sin red.
	 */
	PUBLIC_PANEL_AUTH: z.enum(["demo", "api"]).default("api"),
	/**
	 * Ingreso de la app del funcionario: `api` llama a /operador del backend; `demo`
	 * responde en el navegador (cualquier documento, código 1234), para presentar sin red.
	 */
	PUBLIC_OPERADOR_AUTH: z.enum(["demo", "api"]).default("api"),
	/**
	 * Solo para la demo: id de un dispositivo ya aprobado en el backend
	 * (`demo-dispositivo-00000000000001`). Con valor, la app se presenta como ese
	 * dispositivo; vacío, usa su propio id y espera aprobación, como en producción.
	 */
	PUBLIC_DEMO_DEVICE_ID: z
		.union([z.literal(""), z.string().regex(/^[A-Za-z0-9_-]{22,64}$/)])
		.optional()
		.transform((value) => value || undefined),
});

export const env = envSchema.parse({
	PUBLIC_API_URL: import.meta.env.PUBLIC_API_URL,
	PUBLIC_PANEL_AUTH: import.meta.env.PUBLIC_PANEL_AUTH,
	PUBLIC_OPERADOR_AUTH: import.meta.env.PUBLIC_OPERADOR_AUTH,
	PUBLIC_DEMO_DEVICE_ID: import.meta.env.PUBLIC_DEMO_DEVICE_ID,
});
