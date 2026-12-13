/*
 * Bandeja de la veeduría (V1) y los dos casos con detalle (V2, V2b). La API
 * todavía no tiene estas rutas. Solo datos enmascarados; los datos del
 * comerciante se piden con motivo y son de ejemplo.
 */

export type AlertStatus = 'open' | 'answered' | 'audited';
export type AlertOrigin = 'Comerciante' | 'Sistema';
/** Pantalla de detalle, si el diseño la tiene. */
export type AlertDetail = 'case' | 'charge' | null;

export interface OversightAlert {
	code: string;
	type: string;
	/** Agrupa los tipos para el filtro. */
	kind: string;
	entity: string;
	origin: AlertOrigin;
	status: AlertStatus;
	detail: AlertDetail;
	/** Solo la ve la veeduría (denuncias de cobro). */
	watchdogOnly?: boolean;
}

export const oversightEntities = ['Alcaldía de Cali', 'Gobierno nacional', 'Privado'] as const;

export const oversightAlerts: ReadonlyArray<OversightAlert> = [
	{ code: 'E-7F3A', type: 'Entrega no reconocida', kind: 'Entrega no reconocida', entity: 'Alcaldía de Cali', origin: 'Comerciante', status: 'answered', detail: 'case' },
	{ code: 'E-91B0', type: 'Posible cobro indebido · solo veeduría', kind: 'Posible cobro indebido', entity: 'Gobierno nacional', origin: 'Comerciante', status: 'open', detail: 'charge', watchdogOnly: true },
	{ code: 'P-7C11', type: 'Pago no reconocido: "No me llegó"', kind: 'Pago no reconocido', entity: 'Alcaldía de Cali', origin: 'Comerciante', status: 'open', detail: null },
	{ code: 'P-0412', type: '12 pagos aprobados en amarillo', kind: 'Pagos en amarillo', entity: 'Alcaldía de Cali', origin: 'Sistema', status: 'open', detail: null },
	{ code: 'T-0004', type: 'Cambio en la tabla de compatibilidad (v4)', kind: 'Cambio en la tabla de compatibilidad', entity: 'Gobierno nacional', origin: 'Sistema', status: 'open', detail: null },
	{ code: 'S-1102', type: 'Sin respaldo en censos', kind: 'Sin respaldo en censos', entity: 'Privado', origin: 'Sistema', status: 'open', detail: null },
	{ code: 'S-1104', type: 'Muchos códigos verificados en minutos', kind: 'Muchos códigos verificados', entity: 'Alcaldía de Cali', origin: 'Sistema', status: 'open', detail: null },
	{ code: 'E-4D58', type: 'Sin confirmación tras 72 h', kind: 'Sin confirmación', entity: 'Alcaldía de Cali', origin: 'Sistema', status: 'answered', detail: null },
	{ code: 'E-5B77', type: 'La llamada de la veeduría no coincide', kind: 'Llamada que no coincide', entity: 'Alcaldía de Cali', origin: 'Sistema', status: 'audited', detail: null },
	{ code: 'D-214', type: 'Decisión de duplicado en revisión', kind: 'Decisión de duplicado', entity: 'Privado', origin: 'Sistema', status: 'audited', detail: null },
];

export interface CaseEvent {
	title: string;
	meta: string;
}

/** V2 · E-7F3A, entrega no reconocida. */
export const deliveryCase = {
	code: 'E-7F3A',
	title: 'Entrega no reconocida',
	context: 'Alcaldía de Cali · Punto Centro · 9 dic',
	timeline: [
		{ title: 'Entrega registrada con código verificado', meta: 'Mercado · funcionario F-012 · 9 dic 10:42' },
		{ title: 'WhatsApp de confirmación enviado', meta: '9 dic 10:43' },
		{ title: 'El comerciante respondió “No lo recibí”', meta: '9 dic 18:05 · queda como contradicción: dictó el código en el punto' },
		{ title: 'Respuesta de la entidad', meta: '10 dic 9:12 · “El funcionario dice que entregó; revisaremos la foto del punto”' },
	] satisfies CaseEvent[],
	facts: [
		{ field: 'Código del comerciante', value: 'RX-7K2F · ···· 4567' },
		{ field: 'Funcionario', value: 'F-012 · 38 entregas, 1 sin confirmar' },
		{ field: 'Prueba de presencia', value: 'Código SMS al celular ··· 4521' },
	],
	/** Datos de ejemplo que se muestran solo tras pedirlos con motivo. */
	merchant: { name: 'Ana María Pérez', document: 'Cédula 31.894.567', phone: '300 412 4521' },
} as const;

/** V2b · E-91B0, posible cobro indebido. */
export const chargeCase = {
	code: 'E-91B0',
	title: 'Posible cobro indebido',
	context: 'Gobierno nacional · Mercado · 8 dic · denuncia anónima del comerciante',
	report: 'Respondió “Me pidieron algo a cambio” en el WhatsApp de confirmación.',
	voiceNote: 'Nota de voz · 0:24 · transcripción: “El señor del punto me dijo que le diera diez mil para quedar en la lista”.',
	pattern: [
		{ officer: 'F-031 · Punto móvil', deliveries: 24, chargeReports: 3, notReceived: 2 },
		{ officer: 'F-029 · Punto móvil', deliveries: 31, chargeReports: 0, notReceived: 0 },
	],
} as const;
