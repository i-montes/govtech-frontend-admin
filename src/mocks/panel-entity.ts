/*
 * Configuración de la entidad de prueba (A3, A4, A5). La API todavía no tiene
 * estas rutas. Los nombres de los funcionarios son de ejemplo; los celulares
 * van siempre enmascarados.
 */

export type SupportMode = 'units' | 'money';
export type SupportFrequency = 'once' | 'monthly';

export interface Support {
	id: string;
	name: string;
	mode: SupportMode;
	/** Lo que recibe cada persona: "1 mercado", "$500.000". */
	value: string;
	frequency: SupportFrequency;
	active: boolean;
}

export interface DeliveryPoint {
	id: string;
	name: string;
	address: string;
	zone: string;
	opens: string;
	closes: string;
}

export type OfficerStatus = 'active' | 'blocked' | 'inactive';

export interface Officer {
	id: string;
	name: string;
	pointId: string;
	supportId: string;
	/** Últimos 4 dígitos: nunca se guarda el celular completo en la pantalla. */
	phoneLast4: string;
	status: OfficerStatus;
	/** Entregas sin confirmar del comerciante. */
	unconfirmed: number;
}

export const initialSupports: ReadonlyArray<Support> = [
	{ id: 'mercado', name: 'Mercado', mode: 'units', value: '1 mercado', frequency: 'once', active: true },
	{ id: 'kit', name: 'Kit de trabajo', mode: 'units', value: '1 kit', frequency: 'once', active: true },
	{ id: 'dinero', name: 'Apoyo en dinero', mode: 'money', value: '$500.000', frequency: 'once', active: true },
	{ id: 'insumos', name: 'Insumos', mode: 'units', value: '1 paquete', frequency: 'monthly', active: false },
];

export const initialPoints: ReadonlyArray<DeliveryPoint> = [
	{ id: 'centro', name: 'Punto Centro', address: 'Plaza de Caycedo', zone: 'comuna-3', opens: '8:00', closes: '16:00' },
	{ id: 'siloe', name: 'Punto Siloé', address: 'Frente a la galería', zone: 'comuna-20', opens: '8:00', closes: '16:00' },
];

export const initialOfficers: ReadonlyArray<Officer> = [
	{ id: 'F-012', name: 'Carlos Rentería', pointId: 'centro', supportId: 'mercado', phoneLast4: '4521', status: 'active', unconfirmed: 0 },
	{ id: 'F-031', name: 'Luz Mery Ocoró', pointId: 'siloe', supportId: 'mercado', phoneLast4: '8810', status: 'active', unconfirmed: 2 },
	{ id: 'F-029', name: 'Jhon Fredy Mina', pointId: 'centro', supportId: 'kit', phoneLast4: '3302', status: 'blocked', unconfirmed: 0 },
	{ id: 'F-007', name: 'Paola Andrea Cuero', pointId: 'centro', supportId: 'mercado', phoneLast4: '1177', status: 'inactive', unconfirmed: 0 },
];

/* ---------- Tabla de compatibilidad ---------- */

/** Apoyos de la tabla (de todas las entidades). */
export const compatibilityItems = [
	{ id: 'mercado', label: 'Mercado' },
	{ id: 'kit', label: 'Kit de trabajo' },
	{ id: 'dinero', label: 'Dinero' },
] as const;
export type CompatibilityItem = (typeof compatibilityItems)[number]['id'];

export type CompatibilityRule = 'green' | 'red';

/** Reglas con dirección: "ya recibió X" → "va a recibir Y". Un par sin regla sale amarillo. */
export const initialRules: Readonly<Record<string, CompatibilityRule>> = {
	'mercado>mercado': 'red',
	'mercado>kit': 'green',
	'mercado>dinero': 'green',
	'kit>mercado': 'green',
	'kit>kit': 'red',
	'dinero>mercado': 'green',
	'dinero>dinero': 'red',
};

export const INITIAL_VERSION = 3;
export const INITIAL_PUBLISHED = '10 dic';

/** Alertas de "falta regla" que se resuelven al publicar la regla del par. */
export const missingRuleAlerts: Readonly<Record<string, string>> = { 'kit>dinero': 'R-0042' };
