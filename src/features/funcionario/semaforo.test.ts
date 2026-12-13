import { describe, expect, test } from 'vitest';
import type { CompatibilityTable, Person, Support } from './schemas';
import { semaforo } from './semaforo';

const mercado: Support = { id: 'mercado', name: 'Mercado', provider: 'Alcaldía' };

const table: CompatibilityTable = {
	version: 3,
	rules: [
		{ a: 'mercado', b: 'mercado', compatible: false },
		{ a: 'kit-escolar', b: 'mercado', compatible: true },
	],
};

function person(overrides: Partial<Person> = {}): Person {
	return {
		documentType: 'CC',
		documentNumber: '1012344567',
		fullName: 'María López',
		phone: '3001234567',
		received: [],
		identityDoubt: false,
		...overrides,
	};
}

describe('semaforo', () => {
	test('sin historial cuando el documento no está en la lista', () => {
		expect(semaforo({ person: undefined, support: mercado, table })).toEqual({ status: 'none', reason: 'not-found' });
	});

	test('verde si no recibió nada o todo es compatible (la regla vale en ambos sentidos)', () => {
		expect(semaforo({ person: person(), support: mercado, table }).status).toBe('ok');
		const received = [{ supportId: 'kit-escolar', date: '5 dic' }];
		expect(semaforo({ person: person({ received }), support: mercado, table })).toEqual({
			status: 'ok',
			reason: 'compatible',
		});
	});

	test('rojo con el apoyo incompatible que ya recibió', () => {
		const record = { supportId: 'mercado', date: '3 dic' };
		expect(semaforo({ person: person({ received: [record] }), support: mercado, table })).toEqual({
			status: 'stop',
			reason: 'incompatible',
			record,
		});
	});

	test('amarillo si falta la regla, con el primer apoyo sin regla', () => {
		const first = { supportId: 'kit-trabajo', date: '5 dic' };
		const received = [first, { supportId: 'bono', date: '6 dic' }];
		expect(semaforo({ person: person({ received }), support: mercado, table })).toEqual({
			status: 'warn',
			reason: 'no-rule',
			record: first,
		});
	});

	test('amarillo por duda de identidad aunque todo sea compatible', () => {
		expect(semaforo({ person: person({ identityDoubt: true }), support: mercado, table })).toEqual({
			status: 'warn',
			reason: 'identity-doubt',
		});
	});

	test('el rojo gana sobre el amarillo aunque el incompatible venga después', () => {
		const received = [
			{ supportId: 'kit-trabajo', date: '5 dic' },
			{ supportId: 'mercado', date: '3 dic' },
		];
		const result = semaforo({ person: person({ received, identityDoubt: true }), support: mercado, table });
		expect(result.status).toBe('stop');
	});
});
