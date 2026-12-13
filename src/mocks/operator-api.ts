import { listKey } from '@/features/funcionario/list-key';
import type {
	CompatibilityResponse,
	DocumentType,
	SearchInput,
	WorkdayListResponse,
	WorkdayResponse,
} from '@/features/funcionario/schemas';
import { maskDocument, maskName, maskPhone } from '@/lib/mask';

/*
 * Respuestas de la API del operador (docs/api.md del backend) para la demo.
 * Hasta la Fase 5, data.ts las lee de aquí en vez de pedirlas al servidor.
 */

/** GET /operador/jornada */
export const workdayResponse: WorkdayResponse = {
	jornada: { id: 'jornada-demo', fecha: '2026-12-12', hora_inicio: '08:00', hora_fin: '16:00', estado: 'abierta' },
	punto: { nombre: 'Punto Centro', entidad: 'Alcaldía de Cali', municipio: 'Cali' },
	apoyo: { id: 'mercado', nombre: 'Mercado', cantidad_por_persona: 1, unidad: 'mercado' },
	tope_amarillos: 3,
	amarillos_usados: 1,
	entregas_hoy: 0,
	compatibilidad_version: 3,
};

/**
 * GET /operador/compatibilidad · versión 3. A propósito no hay regla
 * "Kit de trabajo → Mercado": eso produce el amarillo por compatibilidad (F09).
 */
export const compatibilityResponse: CompatibilityResponse = {
	version: 3,
	huella: 'demo-v3',
	apoyos: [
		{ id: 'mercado', nombre: 'Mercado' },
		{ id: 'kit-trabajo', nombre: 'Kit de trabajo' },
		{ id: 'kit-escolar', nombre: 'Kit escolar' },
	],
	reglas: [
		{ ya_recibio: 'mercado', va_a_recibir: 'mercado', resultado: 'incompatible' },
		{ ya_recibio: 'kit-escolar', va_a_recibir: 'mercado', resultado: 'compatible' },
	],
};

const LIST_SECRET = 'lista-demo-punto-centro';

interface RegistryPerson {
	documentType: DocumentType;
	documentNumber: string;
	fullName: string;
	phone: string;
	history: WorkdayListResponse['entradas'][number]['historial'];
	identityDoubt: boolean;
}

/**
 * Lo que el servidor sabe de cada persona (con el documento completo). Solo se
 * usa para armar la lista enmascarada; la app nunca lo lee directamente.
 */
const registry: ReadonlyArray<RegistryPerson> = [
	{
		// Verde (F08): recibió un apoyo compatible con Mercado.
		documentType: 'CC',
		documentNumber: '1012344567',
		fullName: 'María López',
		phone: '3001234521',
		history: [{ apoyo_id: 'kit-escolar', entidad: 'Privado', fecha: '2026-12-05' }],
		identityDoubt: false,
	},
	{
		// Amarillo por compatibilidad (F09): no hay regla "Kit de trabajo → Mercado".
		documentType: 'CC',
		documentNumber: '52880921',
		fullName: 'Marta Lozano',
		phone: '3157704521',
		history: [{ apoyo_id: 'kit-trabajo', entidad: 'Privado', fecha: '2026-12-05' }],
		identityDoubt: false,
	},
	{
		// Amarillo por identidad (F09b): Temis duda de la identidad.
		documentType: 'CC',
		documentNumber: '1144031290',
		fullName: 'Mariana Luna',
		phone: '3209914521',
		history: [],
		identityDoubt: true,
	},
	{
		// Rojo (F10): ya recibió Mercado.
		documentType: 'CC',
		documentNumber: '1130443310',
		fullName: 'Marcela Lara',
		phone: '3012284521',
		history: [{ apoyo_id: 'mercado', entidad: 'Alcaldía de Cali', fecha: '2026-12-03' }],
		identityDoubt: false,
	},
];

/** GET /operador/jornada/lista */
export async function fetchWorkdayList(): Promise<WorkdayListResponse> {
	const entradas = await Promise.all(
		registry.map(async (person) => ({
			clave: await listKey(LIST_SECRET, person.documentType, person.documentNumber),
			nombre_enmascarado: maskName(person.fullName),
			documento_enmascarado: maskDocument(person.documentNumber),
			celular_enmascarado: maskPhone(person.phone, 'dots'),
			historial: person.history,
			duda_identidad: person.identityDoubt,
		})),
	);
	return { jornada_id: workdayResponse.jornada.id, clave_lista: LIST_SECRET, version_compatibilidad: 3, entradas };
}

/** Documentos de la demo por rama del semáforo (README y enlaces directos). */
export const demoLookups = {
	green: { documentType: 'CC', documentNumber: '1012344567' },
	yellowCompat: { documentType: 'CC', documentNumber: '52880921' },
	yellowIdentity: { documentType: 'CC', documentNumber: '1144031290' },
	red: { documentType: 'CC', documentNumber: '1130443310' },
	unknown: { documentType: 'CC', documentNumber: '98765432' },
} as const satisfies Record<string, SearchInput>;
