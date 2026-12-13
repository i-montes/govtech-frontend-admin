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

/** F12 · Prerregistro de quien no está en ninguna lista. */
export const preregistrationSchema = z.object({
	consent: z.boolean().refine((value) => value, 'Necesitamos su autorización para guardar los datos'),
	phone: z
		.string()
		.transform((value) => value.replace(/\s/g, ''))
		.pipe(z.string().regex(/^3\d{9}$/, 'Celular de 10 dígitos que empieza por 3')),
	zone: z.string().min(1, 'Elige la comuna o zona'),
	code: z.string().regex(/^\d{4}$/, 'Escribe el código de 4 dígitos'),
});
export type PreregistrationInput = z.input<typeof preregistrationSchema>;
export type Preregistration = z.output<typeof preregistrationSchema>;

export const reportReasons = [
	{ value: 'not-received', label: 'Dice que no recibió ese apoyo' },
	{ value: 'other-person', label: 'Los datos son de otra persona' },
	{ value: 'other', label: 'Otro motivo' },
] as const;

/** F11 · Reportar un error en los datos. Con "Otro motivo" la nota explica cuál. */
export const reportSchema = z
	.object({
		reason: z.enum(['not-received', 'other-person', 'other'], 'Elige qué pasó').nullable(),
		note: z.string().trim().max(200, 'Máximo 200 caracteres'),
	})
	.superRefine((value, ctx) => {
		if (value.reason === null) ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Elige qué pasó' });
		if (value.reason === 'other' && value.note.length < 5) {
			ctx.addIssue({ code: 'custom', path: ['note'], message: 'Cuéntanos el motivo en pocas palabras' });
		}
	});
export type ReportInput = z.input<typeof reportSchema>;
export type Report = z.output<typeof reportSchema>;

/* ---------- Respuestas de la API del operador (docs/api.md) ---------- */

/*
 * Supuestos marcados con "Pendiente backend": la documentación no da esos campos.
 * Están aislados aquí y en data.ts para ajustarlos cuando el backend responda.
 */

/** GET /operador/jornada */
export const workdayResponseSchema = z.object({
	jornada: z.object({
		id: z.string(),
		fecha: z.string(),
		hora_inicio: z.string(),
		hora_fin: z.string(),
		estado: z.string(),
	}),
	punto: z.object({ nombre: z.string(), entidad: z.string(), municipio: z.string() }),
	apoyo: z.object({
		// Pendiente backend: la doc no trae el id del apoyo, y hace falta para cruzarlo con las reglas.
		id: z.string(),
		nombre: z.string(),
		cantidad_por_persona: z.number(),
		unidad: z.string(),
	}),
	tope_amarillos: z.number(),
	amarillos_usados: z.number(),
	entregas_hoy: z.number(),
	compatibilidad_version: z.number(),
});
export type WorkdayResponse = z.infer<typeof workdayResponseSchema>;

/** GET /operador/jornada/lista: solo datos enmascarados. */
export const workdayListResponseSchema = z.object({
	jornada_id: z.string(),
	clave_lista: z.string(),
	version_compatibilidad: z.number(),
	entradas: z.array(
		z.object({
			clave: z.string(),
			nombre_enmascarado: z.string(),
			documento_enmascarado: z.string(),
			// Pendiente backend: la doc no trae el celular; F14, F16 y F17 muestran "··· 4521".
			celular_enmascarado: z.string(),
			// Pendiente backend: la doc no da la forma del historial ni la duda de identidad.
			historial: z.array(z.object({ apoyo_id: z.string(), entidad: z.string(), fecha: z.iso.date() })),
			duda_identidad: z.boolean().default(false),
		}),
	),
});
export type WorkdayListResponse = z.infer<typeof workdayListResponseSchema>;

/** GET /operador/compatibilidad: reglas con dirección (ya recibió → va a recibir). */
export const compatibilityResponseSchema = z.object({
	version: z.number(),
	huella: z.string(),
	apoyos: z.array(z.object({ id: z.string(), nombre: z.string() })),
	// Pendiente backend: valores de `resultado`. Sin regla para un par, el semáforo da amarillo.
	reglas: z.array(
		z.object({ ya_recibio: z.string(), va_a_recibir: z.string(), resultado: z.enum(['compatible', 'incompatible']) }),
	),
});
export type CompatibilityResponse = z.infer<typeof compatibilityResponseSchema>;

/* ---------- Tipos internos de la app ---------- */

export interface Support {
	id: string;
	name: string;
	provider: string;
}

export interface ReceivedSupport {
	supportId: string;
	supportName: string;
	provider: string;
	/** Fecha corta tal como se muestra: "5 dic". */
	date: string;
}

/** Una persona de la lista del punto, tal como queda en el celular (enmascarada). */
export interface ListEntry {
	key: string;
	maskedName: string;
	maskedDocument: string;
	maskedPhone: string;
	received: ReceivedSupport[];
	identityDoubt: boolean;
}

export interface CompatibilityRule {
	received: string;
	delivering: string;
	compatible: boolean;
}

export interface CompatibilityTable {
	version: number;
	rules: CompatibilityRule[];
}

/* ---------- Respuestas de /operador/sesion (docs/api.md, "App del operador") ---------- */

export const operatorCodeResponseSchema = z.object({
	solicitud: z.string(),
	celular: z.string(),
	canal: z.enum(['whatsapp', 'sms']),
	expira_en: z.string(),
	intentos_max: z.number(),
});

/** 200 con sesión, o 202 `pendiente_aprobacion` si el dispositivo aún no está aprobado. */
export const operatorVerifyResponseSchema = z.union([
	z.object({
		token: z.string(),
		expira_en: z.string(),
		usuario: z.object({ nombre: z.string(), entidad: z.string() }),
		jornada: z.object({ id: z.string() }).nullable(),
	}),
	z.object({ estado: z.literal('pendiente_aprobacion') }),
]);

export const operatorInvalidCodeSchema = z.object({ intentos_restantes: z.number() });
