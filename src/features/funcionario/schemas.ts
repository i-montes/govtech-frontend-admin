import { z } from 'zod';

export const documentTypes = [
	{ value: 'CC', label: 'Cédula' },
	{ value: 'PPT', label: 'PPT' },
	{ value: 'PA', label: 'Pasaporte' },
] as const;

/** Mismos códigos que la API del operador (`tipo_documento`). */
export const documentTypeSchema = z.enum(['CC', 'PPT', 'PA']);
export type DocumentType = z.infer<typeof documentTypeSchema>;

/** Hoy en formato AAAA-MM-DD (el del input de fecha), en hora local. */
export function todayIso(): string {
	const now = new Date();
	const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
	return local.toISOString().slice(0, 10);
}

/*
 * Reglas de la API (POST /operador/sesion/codigo): en cédula solo dígitos; en PPT y
 * pasaporte, de 3 a 20 letras o números. Para cédula también se limita a 20.
 */
const documentNumberRules: Record<DocumentType, { pattern: RegExp; message: string }> = {
	CC: { pattern: /^\d{3,20}$/, message: 'Solo números, entre 3 y 20 dígitos' },
	PPT: { pattern: /^[A-Za-z0-9]{3,20}$/, message: 'Entre 3 y 20 letras o números, sin espacios' },
	PA: { pattern: /^[A-Za-z0-9]{3,20}$/, message: 'Entre 3 y 20 letras o números, sin espacios' },
};

const documentFields = {
	documentType: documentTypeSchema,
	documentNumber: z.string().trim().toUpperCase(),
};

interface DocumentValue {
	documentType: DocumentType;
	documentNumber: string;
}

/** Regla del número según el tipo. Corre aunque otro campo (la fecha) tenga error, para mostrar todos a la vez. */
function withDocumentRule<T extends z.ZodType<DocumentValue>>(schema: T) {
	return schema.check(
		z.superRefine(
			(value: DocumentValue, ctx) => {
				const rule = documentNumberRules[value.documentType];
				if (!rule.pattern.test(value.documentNumber)) {
					ctx.addIssue({ code: 'custom', path: ['documentNumber'], message: rule.message });
				}
			},
			{ when: ({ value }) => isDocumentValue(value) },
		),
	);
}

function isDocumentValue(value: unknown): value is DocumentValue {
	return (
		typeof value === 'object' &&
		value !== null &&
		'documentNumber' in value &&
		typeof value.documentNumber === 'string' &&
		'documentType' in value &&
		documentTypeSchema.safeParse(value.documentType).success
	);
}

export const loginSchema = withDocumentRule(
	z.object({
		...documentFields,
		// El input de fecha entrega AAAA-MM-DD; la comparación de texto sirve con ese formato.
		issueDate: z.iso
			.date('Elige la fecha de expedición')
			.refine((value) => value <= todayIso(), 'La fecha no puede ser posterior a hoy'),
	}),
);
export type LoginInput = z.infer<typeof loginSchema>;

export const searchSchema = withDocumentRule(z.object(documentFields));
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
