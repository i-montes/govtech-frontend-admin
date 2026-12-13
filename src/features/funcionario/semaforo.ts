import type { CompatibilityTable, ListEntry, ReceivedSupport } from './schemas';

export type SemaforoResult =
	| { status: 'none'; reason: 'not-found' }
	| { status: 'ok'; reason: 'compatible' }
	| { status: 'warn'; reason: 'identity-doubt' }
	| { status: 'warn'; reason: 'no-rule'; record: ReceivedSupport }
	| { status: 'stop'; reason: 'incompatible'; record: ReceivedSupport };

interface SemaforoInput {
	/** `undefined` si el documento no está en la lista del punto. */
	entry: ListEntry | undefined;
	/** Id del apoyo que se entrega hoy. */
	supportId: string;
	table: CompatibilityTable;
}

/**
 * Decide el color del semáforo. Función pura: el backend podrá calcular lo mismo
 * con la misma entrada.
 *
 * Las reglas tienen dirección: "ya recibió X → va a recibir Y". Orden: sin
 * historial → rojo (algún apoyo incompatible) → amarillo (duda de identidad o
 * falta la regla) → verde.
 */
export function semaforo({ entry, supportId, table }: SemaforoInput): SemaforoResult {
	if (!entry) return { status: 'none', reason: 'not-found' };

	let missingRule: ReceivedSupport | undefined;
	for (const record of entry.received) {
		const rule = table.rules.find((r) => r.received === record.supportId && r.delivering === supportId);
		if (rule && !rule.compatible) return { status: 'stop', reason: 'incompatible', record };
		if (!rule) missingRule ??= record;
	}

	if (entry.identityDoubt) return { status: 'warn', reason: 'identity-doubt' };
	if (missingRule) return { status: 'warn', reason: 'no-rule', record: missingRule };
	return { status: 'ok', reason: 'compatible' };
}
