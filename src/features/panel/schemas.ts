import { z } from 'zod';

/* ---------- Formulario de ingreso (L0) ---------- */

export const panelEmailSchema = z
	.string()
	.trim()
	.toLowerCase()
	.pipe(z.email('Escribe un correo válido, como nombre@cali.gov.co'));

export const panelCodeSchema = z.string().regex(/^\d{6}$/, 'El código tiene 6 dígitos');

/* ---------- Respuestas de /panel (docs/api.md, "Panel") ---------- */

export const codeRequestResponseSchema = z.object({
	solicitud: z.string(),
	enviado_a: z.object({ correo: z.string(), celular: z.string() }),
	expira_en: z.string(),
	intentos_max: z.number(),
});

const apiUserSchema = z.object({
	nombre: z.string(),
	rol: z.enum(['funcionario', 'veeduria']),
	entidad: z.object({ id: z.string(), nombre: z.string(), nit: z.string() }).nullable(),
});

export const verifyResponseSchema = z.object({
	token: z.string(),
	expira_en: z.string(),
	usuario: apiUserSchema,
});

export const sessionResponseSchema = z.object({
	usuario: apiUserSchema,
	expira_en: z.string(),
});

/** Cuerpo de un 401 `codigo_invalido`. */
export const invalidCodeBodySchema = z.object({ intentos_restantes: z.number() });

export type ApiPanelUser = z.infer<typeof apiUserSchema>;
