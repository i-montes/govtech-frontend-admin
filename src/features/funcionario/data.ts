import { compatibilityResponse, fetchWorkdayList, workdayResponse } from '@/mocks/operator-api';
import { demoCodes, workday as demoWorkday } from '@/mocks/workday';
import { listKey } from './list-key';
import {
	compatibilityResponseSchema,
	workdayListResponseSchema,
	workdayResponseSchema,
	type CompatibilityTable,
	type ListEntry,
	type Preregistration,
	type SearchInput,
	type Support,
} from './schemas';
import { semaforo, type SemaforoResult } from './semaforo';

/*
 * Único acceso de las pantallas a los datos de la jornada. F05 los descarga una
 * vez y quedan en memoria para que el semáforo funcione sin señal.
 *
 * Hoy las respuestas salen de mocks/operator-api.ts con la forma de la API. En la
 * Fase 5, `downloadWorkday` pide GET /operador/jornada, /jornada/lista y
 * /compatibilidad con el token de sesión; el resto no cambia.
 */

export interface Workday {
	id: string;
	point: { name: string; entity: string; city: string };
	support: Support;
	quantityPerPerson: number;
	/** "4:00 p. m." */
	endsAt: string;
	yellowCap: number;
	/** Contadores del servidor al descargar la jornada. */
	yellowUsed: number;
	deliveriesToday: number;
	compatibilityVersion: number;
	listSecret: string;
	entries: ReadonlyMap<string, ListEntry>;
	table: CompatibilityTable;
	/** Funcionario de la demo (celular para F04c). En la Fase 5 sale de la sesión. */
	officer: typeof demoWorkday.officer;
	/** Tope de entregas guardadas sin señal. Pendiente backend: no viene en la API. */
	offlineCap: number;
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** `2026-12-05` → `5 dic` */
export function shortDate(iso: string): string {
	const [, month, day] = iso.split('-').map(Number);
	return `${day} ${MONTHS[(month ?? 1) - 1]}`;
}

/** `16:00` → `4:00 p. m.` */
export function clockLabel(time: string): string {
	const [hours = 0, minutes = 0] = time.split(':').map(Number);
	const suffix = hours < 12 ? 'a. m.' : 'p. m.';
	const hour12 = hours % 12 === 0 ? 12 : hours % 12;
	return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

async function downloadWorkday(): Promise<Workday> {
	const workday = workdayResponseSchema.parse(workdayResponse);
	const list = workdayListResponseSchema.parse(await fetchWorkdayList());
	const compatibility = compatibilityResponseSchema.parse(compatibilityResponse);

	const names = new Map(compatibility.apoyos.map((a) => [a.id, a.nombre]));
	const entries = new Map<string, ListEntry>(
		list.entradas.map((entry) => [
			entry.clave,
			{
				key: entry.clave,
				maskedName: entry.nombre_enmascarado,
				maskedDocument: entry.documento_enmascarado,
				maskedPhone: entry.celular_enmascarado,
				identityDoubt: entry.duda_identidad,
				received: entry.historial.map((h) => ({
					supportId: h.apoyo_id,
					supportName: names.get(h.apoyo_id) ?? h.apoyo_id,
					provider: h.entidad,
					date: shortDate(h.fecha),
				})),
			},
		]),
	);

	return {
		id: workday.jornada.id,
		point: { name: workday.punto.nombre, entity: workday.punto.entidad, city: workday.punto.municipio },
		// Pendiente backend: la API no dice quién entrega el apoyo; se usa la entidad del punto.
		support: { id: workday.apoyo.id, name: workday.apoyo.nombre, provider: workday.punto.entidad },
		quantityPerPerson: workday.apoyo.cantidad_por_persona,
		endsAt: clockLabel(workday.jornada.hora_fin),
		yellowCap: workday.tope_amarillos,
		yellowUsed: workday.amarillos_usados,
		deliveriesToday: workday.entregas_hoy,
		compatibilityVersion: compatibility.version,
		listSecret: list.clave_lista,
		entries,
		table: {
			version: compatibility.version,
			rules: compatibility.reglas.map((r) => ({
				received: r.ya_recibio,
				delivering: r.va_a_recibir,
				compatible: r.resultado === 'compatible',
			})),
		},
		officer: demoWorkday.officer,
		offlineCap: demoWorkday.offlineCap,
	};
}

let loaded: Workday | null = null;
let loading: Promise<Workday> | null = null;

/** Descarga la jornada una sola vez (F05). Las llamadas siguientes reutilizan la misma. */
export function loadWorkday(): Promise<Workday> {
	loading ??= downloadWorkday().then((workday) => {
		loaded = workday;
		return workday;
	});
	return loading;
}

/** Jornada ya descargada. La app espera `loadWorkday` antes de mostrar pantallas. */
export function getWorkday(): Workday {
	if (!loaded) throw new Error('La jornada no se ha descargado');
	return loaded;
}

export function getTodaySupport(): Support {
	return getWorkday().support;
}

/** Clave de la persona en la lista, o `null` si el documento no está. */
export async function findEntryKey(lookup: SearchInput): Promise<string | null> {
	const workday = getWorkday();
	const key = await listKey(workday.listSecret, lookup.documentType, lookup.documentNumber);
	return workday.entries.has(key) ? key : null;
}

export function evaluate(entryKey: string | null): { entry: ListEntry | undefined; result: SemaforoResult } {
	const workday = getWorkday();
	const entry = entryKey ? workday.entries.get(entryKey) : undefined;
	return { entry, result: semaforo({ entry, supportId: workday.support.id, table: workday.table }) };
}

/** Comunas y zona rural del municipio del punto, para el prerregistro. */
export function getZones(): ReadonlyArray<{ value: string; label: string }> {
	return [
		...Array.from({ length: 22 }, (_, index) => ({ value: `comuna-${index + 1}`, label: `Comuna ${index + 1}` })),
		{ value: 'rural', label: 'Zona rural' },
	];
}

/**
 * Envía el prerregistro (F12). Pendiente backend: la API del operador aún no
 * tiene esta ruta; la demo acepta el código del comerciante (2580).
 */
export async function preregister(input: Preregistration): Promise<'ok' | 'invalid-code'> {
	return input.code === demoCodes.merchant ? 'ok' : 'invalid-code';
}

/**
 * Valida el código que dicta el comerciante (F14). Pendiente backend: la API del
 * operador aún no tiene esta ruta; la demo acepta el código 2580.
 */
export async function verifyMerchantCode(_entryKey: string, code: string): Promise<'ok' | 'invalid'> {
	return code === demoCodes.merchant ? 'ok' : 'invalid';
}

/**
 * Registra la entrega en la lista local: si la misma persona se busca otra vez
 * hoy, el semáforo ya cuenta este apoyo. Pendiente backend: envío a la API.
 */
export function recordDelivery(entryKey: string) {
	const workday = getWorkday();
	const entry = workday.entries.get(entryKey);
	if (!entry) return;
	const today = new Date();
	const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
	entry.received = [
		{ supportId: workday.support.id, supportName: workday.support.name, provider: workday.support.provider, date: shortDate(iso) },
		...entry.received,
	];
}

/**
 * Envía el reporte de un error en los datos (F11). Abre un caso para el admin y
 * la veeduría. Pendiente backend: la API del operador aún no tiene esta ruta.
 */
export async function sendReport(_input: { entryKey: string; reason: string; note: string }): Promise<'sent'> {
	return 'sent';
}

/** "Terminar jornada": se borra del celular la lista del punto. */
export function clearWorkday() {
	loaded = null;
	loading = null;
}

/**
 * Envía las entregas guardadas sin señal (F18, F19). Pendiente backend: la API del
 * operador aún no tiene esta ruta; la demo las da por recibidas.
 */
export async function sendPendingDeliveries(receipts: ReadonlyArray<string>): Promise<ReadonlyArray<string>> {
	return receipts;
}
