import { z } from 'zod';

export const documentTypes = [
	{ value: 'cc', label: 'Cédula' },
	{ value: 'ppt', label: 'PPT' },
	{ value: 'passport', label: 'Pasaporte' },
] as const;

export const documentTypeSchema = z.enum(['cc', 'ppt', 'passport']);
export type DocumentType = z.infer<typeof documentTypeSchema>;

/** Hoy en formato AAAA-MM-DD (el del input de fecha), en hora local. */
export function todayIso(): string {
	const now = new Date();
	const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
	return local.toISOString().slice(0, 10);
}

export const documentNumberSchema = z
	.string()
	.trim()
	.regex(/^\d{5,12}$/, 'Solo números, entre 5 y 12 dígitos');

export const loginSchema = z.object({
	documentType: documentTypeSchema,
	documentNumber: documentNumberSchema,
	// El input de fecha entrega AAAA-MM-DD; la comparación de texto sirve con ese formato.
	issueDate: z.iso
		.date('Elige la fecha de expedición')
		.refine((value) => value <= todayIso(), 'La fecha no puede ser posterior a hoy'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const searchSchema = z.object({
	documentType: documentTypeSchema,
	documentNumber: documentNumberSchema,
});
export type SearchInput = z.infer<typeof searchSchema>;

/** Apoyo que reparte una entidad o un privado (Mercado, Kit de trabajo…). */
export const supportSchema = z.object({
	id: z.string(),
	name: z.string(),
	provider: z.string(),
});
export type Support = z.infer<typeof supportSchema>;

export const receivedSupportSchema = z.object({
	supportId: z.string(),
	/** Fecha corta tal como se muestra: "5 dic". */
	date: z.string(),
});
export type ReceivedSupport = z.infer<typeof receivedSupportSchema>;

export const personSchema = z.object({
	documentType: documentTypeSchema,
	documentNumber: z.string(),
	fullName: z.string(),
	phone: z.string(),
	received: z.array(receivedSupportSchema),
	/** Temis no está segura de la identidad (nombre y celular parecidos a otro registro). */
	identityDoubt: z.boolean().default(false),
});
export type Person = z.infer<typeof personSchema>;

/** Tabla de compatibilidad versionada: qué apoyos se pueden recibir juntos. */
export const compatibilityTableSchema = z.object({
	version: z.number(),
	rules: z.array(
		z.object({
			a: z.string(),
			b: z.string(),
			compatible: z.boolean(),
		}),
	),
});
export type CompatibilityTable = z.infer<typeof compatibilityTableSchema>;
