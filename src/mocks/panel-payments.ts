/*
 * Pagos a billetera de la Alcaldía de Cali, para la demo del panel (A2, A2a, A2b).
 * La API todavía no tiene estas rutas. Solo datos enmascarados: código anónimo
 * (RX-…), últimos 4 del documento y últimos 4 de la billetera.
 */

export type ReviewGroup = 'yellow' | 'red' | 'wallet';

export interface ReviewRow {
	code: string;
	/** `···· 1290` */
	maskedDocument: string;
	reason: string;
	/** `Nequi ···4521` */
	wallet: string;
	group: ReviewGroup;
}

export interface GreenSample {
	code: string;
	maskedDocument: string;
	wallet: string;
}

export interface PaymentSeed {
	id: string;
	/** ISO de creación. */
	createdOn: string;
	support: string;
	/** Pesos por persona. */
	amount: number;
	people: number;
	status: 'review' | 'paid';
	/** Para los ya pagados: % que confirmó por WhatsApp. */
	confirmedPercent?: number;
	paidAt?: string;
}

export const AMOUNT_PER_PERSON = 500_000;
export const COMPATIBILITY_VERSION = 3;
export const LIST_FILE = 'censo_comerciantes_cali.xlsx';

const yellowReasons = [
	'Ya tiene un kit; falta la regla de compatibilidad',
	'Temis duda: celular parecido a otro registro',
] as const;

const yellowCodes: ReadonlyArray<[string, string, string]> = [
	['RX-3P9A', '1290', 'Nequi ···4521'],
	['RX-8M1C', '8833', 'Daviplata ···0917'],
	['RX-2D4H', '3471', 'Nequi ···6602'],
	['RX-6K1W', '9058', 'Nequi ···1184'],
	['RX-9B3T', '2216', 'Daviplata ···5530'],
	['RX-4N7Q', '7742', 'Nequi ···3019'],
	['RX-1F8Z', '6385', 'Nequi ···8871'],
	['RX-7V2C', '0493', 'Daviplata ···2245'],
	['RX-5J6M', '5127', 'Nequi ···7730'],
	['RX-0H9R', '8610', 'Nequi ···4096'],
	['RX-3W5E', '1954', 'Daviplata ···6618'],
	['RX-8Q2L', '4302', 'Nequi ···9157'],
];

/** Revisión de P-0412: 12 amarillos, 3 rojos y 2 billeteras que no coinciden. */
export const reviewRows: ReadonlyArray<ReviewRow> = [
	...yellowCodes.map(([code, doc, wallet], index) => ({
		code,
		maskedDocument: `···· ${doc}`,
		reason: yellowReasons[index % 2] ?? yellowReasons[0],
		wallet,
		group: 'yellow' as const,
	})),
	{
		code: 'RX-5T2B',
		maskedDocument: '···· 7710',
		reason: 'La billetera está a nombre de otro documento',
		wallet: 'Nequi ···3388',
		group: 'wallet',
	},
	{
		code: 'RX-2C7P',
		maskedDocument: '···· 6054',
		reason: 'La billetera está a nombre de otro documento',
		wallet: 'Daviplata ···4410',
		group: 'wallet',
	},
	{
		code: 'RX-7K2F',
		maskedDocument: '···· 4567',
		reason: 'Ya recibió dinero del Gobierno nacional el 3 dic',
		wallet: 'Nequi ···1102',
		group: 'red',
	},
	{
		code: 'RX-6M4D',
		maskedDocument: '···· 3825',
		reason: 'Ya recibió dinero del Gobierno nacional el 3 dic',
		wallet: 'Nequi ···5063',
		group: 'red',
	},
	{
		code: 'RX-9T1K',
		maskedDocument: '···· 1478',
		reason: 'Ya recibió dinero del Gobierno nacional el 3 dic',
		wallet: 'Daviplata ···2791',
		group: 'red',
	},
];

/** Personas en verde de P-0412: se pagan sin decisión. */
export const GREEN_COUNT = 1267;

/** Muestra de verdes para la pestaña "Verde" y el resultado. */
export const greenSample: ReadonlyArray<GreenSample> = [
	{ code: 'RX-1A2B', maskedDocument: '···· 2211', wallet: 'Nequi ···4521' },
	{ code: 'RX-9C8D', maskedDocument: '···· 5530', wallet: 'Daviplata ···0917' },
	{ code: 'RX-4E5F', maskedDocument: '···· 6620', wallet: 'Nequi ···2280' },
];

/** Del resultado: billeteras inactivas y % que confirmó por WhatsApp. */
export const FAILED_COUNT = 4;
export const CONFIRMED_PERCENT = 72;

export const paymentsSeed: ReadonlyArray<PaymentSeed> = [
	{
		id: 'P-0412',
		createdOn: 'today',
		support: 'Apoyo en dinero',
		amount: AMOUNT_PER_PERSON,
		people: GREEN_COUNT + reviewRows.length,
		status: 'review',
	},
	{
		id: 'P-0398',
		createdOn: '2026-12-09',
		support: 'Apoyo en dinero',
		amount: AMOUNT_PER_PERSON,
		people: 1112,
		status: 'paid',
		confirmedPercent: 81,
		paidAt: '2026-12-09T16:05:00.000Z',
	},
	{
		id: 'P-0377',
		createdOn: '2026-12-03',
		support: 'Apoyo en dinero',
		amount: AMOUNT_PER_PERSON,
		people: 846,
		status: 'paid',
		confirmedPercent: 88,
		paidAt: '2026-12-03T15:40:00.000Z',
	},
];
