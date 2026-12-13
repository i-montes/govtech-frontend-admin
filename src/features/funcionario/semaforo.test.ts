import { describe, expect, test } from 'vitest';
import type { CompatibilityTable, ListEntry, ReceivedSupport } from './schemas';
import { semaforo } from './semaforo';

const table: CompatibilityTable = {
	version: 3,
	rules: [
		{ received: 'mercado', delivering: 'mercado', compatible: false },
		{ received: 'kit-escolar', delivering: 'mercado', compatible: true },
	],
};

function received(supportId: string): ReceivedSupport {
	return { supportId, supportName: supportId, provider: 'Privado', date: '5 dic' };
}

function entry(overrides: Partial<ListEntry> = {}): ListEntry {
	return {
		key: 'k',
		maskedName: 'Mar** L***',
		maskedDocument: '···· 4567',
		maskedPhone: '··· 4521',
		received: [],
		identityDoubt: false,
		...overrides,
	};
}

describe('semaforo', () => {
	test('sin historial cuando el documento no está en la lista', () => {
		expect(semaforo({ entry: undefined, supportId: 'mercado', table })).toEqual({ status: 'none', reason: 'not-found' });
	});

	test('verde si no recibió nada o todo lo recibido es compatible', () => {
		expect(semaforo({ entry: entry(), supportId: 'mercado', table }).status).toBe('ok');
		expect(semaforo({ entry: entry({ received: [received('kit-escolar')] }), supportId: 'mercado', table })).toEqual({
			status: 'ok',
			reason: 'compatible',
		});
	});

	test('rojo con el apoyo incompatible que ya recibió', () => {
		const record = received('mercado');
		expect(semaforo({ entry: entry({ received: [record] }), supportId: 'mercado', table })).toEqual({
			status: 'stop',
			reason: 'incompatible',
			record,
		});
	});

	test('las reglas tienen dirección: la inversa no cuenta', () => {
		// Existe "kit-escolar → mercado", pero no "mercado → kit-escolar".
		const record = received('mercado');
		expect(semaforo({ entry: entry({ received: [record] }), supportId: 'kit-escolar', table })).toEqual({
			status: 'warn',
			reason: 'no-rule',
			record,
		});
	});

	test('amarillo si falta la regla, con el primer apoyo sin regla', () => {
		const first = received('kit-trabajo');
		const result = semaforo({ entry: entry({ received: [first, received('bono')] }), supportId: 'mercado', table });
		expect(result).toEqual({ status: 'warn', reason: 'no-rule', record: first });
	});

	test('amarillo por duda de identidad aunque todo sea compatible', () => {
		expect(semaforo({ entry: entry({ identityDoubt: true }), supportId: 'mercado', table })).toEqual({
			status: 'warn',
			reason: 'identity-doubt',
		});
	});

	test('el rojo gana sobre el amarillo aunque el incompatible venga después', () => {
		const result = semaforo({
			entry: entry({ received: [received('kit-trabajo'), received('mercado')], identityDoubt: true }),
			supportId: 'mercado',
			table,
		});
		expect(result.status).toBe('stop');
	});
});
