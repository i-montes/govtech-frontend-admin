import { compatibilityTable, supports } from '@/mocks/catalog';
import { people } from '@/mocks/people';
import { workday } from '@/mocks/workday';
import type { Person, SearchInput, Support } from './schemas';
import { semaforo, type SemaforoResult } from './semaforo';

/*
 * Único acceso de las pantallas a los datos de la jornada. Hoy lee los mocks;
 * en la Fase 5 lee la lista cifrada que descarga F05 desde el backend.
 */

export function getWorkday() {
	return workday;
}

export function getTodaySupport(): Support {
	const support = supports[workday.supportId];
	if (!support) throw new Error(`Apoyo del día desconocido: ${workday.supportId}`);
	return support;
}

export function getSupport(id: string): Support | undefined {
	return supports[id];
}

export function getCompatibilityVersion(): number {
	return compatibilityTable.version;
}

export function findPerson(lookup: SearchInput): Person | undefined {
	return people.find((p) => p.documentType === lookup.documentType && p.documentNumber === lookup.documentNumber);
}

export function evaluate(lookup: SearchInput): { person: Person | undefined; result: SemaforoResult } {
	const person = findPerson(lookup);
	return { person, result: semaforo({ person, support: getTodaySupport(), table: compatibilityTable }) };
}
