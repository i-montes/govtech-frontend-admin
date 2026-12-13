/*
 * Control de la veeduría (V3–V7): muestra de decisiones de duplicados, muestra
 * de entregas para llamar y bitácora de admins. La API todavía no tiene estas
 * rutas. Los códigos de admin (A-03, V-02) son anónimos; los celulares van
 * enmascarados.
 */

export type DecisionStatus = 'sample' | 'validated' | 'alert';

export interface DuplicateDecisionReview {
	code: string;
	entity: string;
	admin: string;
	merged: boolean;
	status: DecisionStatus;
	/** Caso de la lista de la entidad (A1a) con los dos registros enmascarados. */
	caseCode?: string;
	reason?: string;
}

export const duplicateDecisions: ReadonlyArray<DuplicateDecisionReview> = [
	{
		code: 'D-221',
		entity: 'Alcaldía de Cali',
		admin: 'A-03',
		merged: false,
		status: 'sample',
		caseCode: 'RX-3P9A',
		reason: 'Son familiares que comparten celular; cada uno tiene su propio puesto.',
	},
	{ code: 'D-219', entity: 'Gobierno nacional', admin: 'A-07', merged: true, status: 'validated' },
	{ code: 'D-214', entity: 'Privado', admin: 'A-11', merged: false, status: 'alert' },
	{ code: 'D-208', entity: 'Alcaldía de Cali', admin: 'A-03', merged: true, status: 'validated' },
];

/** Decisiones de duplicados de todas las entidades en el mes. */
export const DECISIONS_THIS_MONTH = 38;

export type CallStatus = 'pending' | 'confirmed' | 'no_answer' | 'mismatch';

export interface SampleDelivery {
	code: string;
	support: string;
	entity: string;
	point: string;
	/** `9 dic` y la fecha larga para el guion. */
	date: string;
	longDate: string;
	phone: string;
	status: CallStatus;
}

export const sampleDeliveries: ReadonlyArray<SampleDelivery> = [
	{ code: 'E-8C21', support: 'Mercado', entity: 'Alcaldía de Cali', point: 'Punto Centro', date: '9 dic', longDate: '9 de diciembre', phone: '··· 4521', status: 'pending' },
	{ code: 'E-7A10', support: 'Kit de trabajo', entity: 'Privado', point: 'Punto Norte', date: '8 dic', longDate: '8 de diciembre', phone: '··· 3307', status: 'confirmed' },
	{ code: 'E-6F02', support: 'Dinero', entity: 'Gobierno nacional', point: 'Billetera', date: '8 dic', longDate: '8 de diciembre', phone: '··· 9914', status: 'no_answer' },
	{ code: 'E-5B77', support: 'Mercado', entity: 'Alcaldía de Cali', point: 'Punto Centro', date: '7 dic', longDate: '7 de diciembre', phone: '··· 1206', status: 'mismatch' },
];

export interface StaticLogEntry {
	at: string;
	admin: string;
	entity: string;
	action: string;
	detail: string;
	href?: string;
}

/** Acciones de otras entidades y de días anteriores (lo de hoy sale de la demo). */
export const pastAdminLog: ReadonlyArray<StaticLogEntry> = [
	{ at: '2026-12-12T16:02:00-05:00', admin: 'A-03', entity: 'Alcaldía de Cali', action: 'Corrigió un dato', detail: 'Monto de E-4D58 · el original sigue visible' },
	{ at: '2026-12-12T14:30:00-05:00', admin: 'A-07 y A-09', entity: 'Gobierno nacional', action: 'Aprobó un pago', detail: 'P-0221 · 3.120 personas, 4 en amarillo' },
	{ at: '2026-12-12T11:15:00-05:00', admin: 'A-07', entity: 'Gobierno nacional', action: 'Creó funcionario', detail: 'F-044 · Punto móvil' },
	{ at: '2026-12-11T10:40:00-05:00', admin: 'A-11', entity: 'Privado', action: 'Decidió duplicado', detail: 'D-214 · no es la misma persona' },
	{ at: '2026-12-10T09:12:00-05:00', admin: 'A-03', entity: 'Alcaldía de Cali', action: 'Respondió alerta', detail: 'E-7F3A', href: '/panel/veeduria/caso?codigo=E-7F3A' },
	{ at: '2026-12-10T08:30:00-05:00', admin: 'A-07', entity: 'Gobierno nacional', action: 'Cambió la tabla', detail: 'Versión 3 · Mercado × Kit de trabajo: verde' },
];

/** Admin de la cuenta de prueba de la entidad y de la veeduría. */
export const DEMO_ENTITY_ADMIN = 'A-03';
export const DEMO_WATCHDOG = 'V-02';
