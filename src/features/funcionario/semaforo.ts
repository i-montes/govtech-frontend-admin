import type { CompatibilityTable, Person, ReceivedSupport, Support } from './schemas';

export type SemaforoResult =
	| { status: 'none'; reason: 'not-found' }
	| { status: 'ok'; reason: 'compatible' }
	| { status: 'warn'; reason: 'identity-doubt' }
	| { status: 'warn'; reason: 'no-rule'; record: ReceivedSupport }
	| { status: 'stop'; reason: 'incompatible'; record: ReceivedSupport };

function findRule(table: CompatibilityTable, a: string, b: string) {
	return table.rules.find((rule) => (rule.a === a && rule.b === b) || (rule.a === b && rule.b === a));
}

interface SemaforoInput {
	/** `undefined` si el documento no está en la lista del punto. */
	person: Person | undefined;
	/** Apoyo que se entrega hoy. */
	support: Support;
	table: CompatibilityTable;
}

/**
 * Decide el color del semáforo. Función pura: el backend la reemplazará con la
 * misma entrada y salida.
 *
 * Orden: sin historial → rojo (algún apoyo incompatible) → amarillo (duda de
 * identidad o falta la regla) → verde.
 */
export function semaforo({ person, support, table }: SemaforoInput): SemaforoResult {
	if (!person) return { status: 'none', reason: 'not-found' };

	let missingRule: ReceivedSupport | undefined;
	for (const record of person.received) {
		const rule = findRule(table, support.id, record.supportId);
		if (rule && !rule.compatible) return { status: 'stop', reason: 'incompatible', record };
		if (!rule) missingRule ??= record;
	}

	if (person.identityDoubt) return { status: 'warn', reason: 'identity-doubt' };
	if (missingRule) return { status: 'warn', reason: 'no-rule', record: missingRule };
	return { status: 'ok', reason: 'compatible' };
}
