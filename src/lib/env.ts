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
});

export const env = envSchema.parse({
	PUBLIC_API_URL: import.meta.env.PUBLIC_API_URL,
	PUBLIC_PANEL_AUTH: import.meta.env.PUBLIC_PANEL_AUTH,
});
