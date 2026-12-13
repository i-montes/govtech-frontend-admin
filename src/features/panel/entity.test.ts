import { beforeEach, describe, expect, test } from 'vitest';

import {
	activeOfficersAt,
	addPoint,
	addSupport,
	adminLog,
	changeOfficerPhone,
	createOfficer,
	loadEntity,
	publishRule,
	publishedLabel,
	ruleFor,
	supportExists,
	updateOfficer,
} from './entity';
import { entityAlertCounts, entityAlerts, entityResponse, getAlert, respondToAlert } from './oversight';

beforeEach(() => sessionStorage.clear());

describe('A3 · apoyos y puntos', () => {
	test('agrega un apoyo activo y no deja repetir el nombre', () => {
		addSupport({ name: 'Kit escolar', mode: 'units', value: '1 kit', frequency: 'monthly' });
		const added = loadEntity().supports.at(-1)!;
		expect(added).toMatchObject({ id: 'kit-escolar', name: 'Kit escolar', active: true, frequency: 'monthly' });
		expect(supportExists('KIT ESCOLAR')).toBe(true);
		expect(() => addSupport({ name: 'mercado', mode: 'units', value: '1', frequency: 'once' })).toThrow();
		expect(adminLog()[0]).toMatchObject({ action: 'Agregó un apoyo', detail: 'Kit escolar' });
	});

	test('cuenta los funcionarios que pueden entregar en cada punto', () => {
		const state = loadEntity();
		expect(activeOfficersAt(state, 'centro')).toBe(2);
		expect(activeOfficersAt(state, 'siloe')).toBe(1);
	});

	test('un punto nuevo se lleva a los funcionarios elegidos', () => {
		addPoint({ name: 'Punto Aguablanca', address: 'Parque', zone: 'comuna-14', opens: '7:00', closes: '15:00', officerIds: ['F-012'] });
		const state = loadEntity();
		expect(state.points.at(-1)!.id).toBe('punto-aguablanca');
		expect(activeOfficersAt(state, 'punto-aguablanca')).toBe(1);
		expect(activeOfficersAt(state, 'centro')).toBe(1);
	});
});

describe('A4 · compatibilidad', () => {
	test('un par sin regla no tiene regla (sale amarillo)', () => {
		expect(ruleFor(loadEntity(), 'kit', 'dinero')).toBeNull();
		expect(ruleFor(loadEntity(), 'mercado', 'mercado')).toBe('red');
	});

	test('publicar crea una versión nueva y responde la alerta de falta regla', () => {
		const now = new Date();
		publishRule({ from: 'kit', to: 'dinero', rule: 'green', reason: 'Decreto 123 de 2026' }, now);
		const state = loadEntity();
		expect(state.compatibility.version).toBe(4);
		expect(publishedLabel(state, now)).toBe('hoy');
		expect(ruleFor(state, 'kit', 'dinero')).toBe('green');
		expect(getAlert('R-0042')!.status).toBe('answered');
		expect(adminLog()[0]!.action).toBe('Publicó la versión 4 de la tabla de compatibilidad');
	});

	test('no publica una regla que no cambia', () => {
		expect(() => publishRule({ from: 'mercado', to: 'mercado', rule: 'red', reason: 'Sin cambio real' })).toThrow();
		expect(loadEntity().compatibility.version).toBe(3);
	});
});

describe('A5 · funcionarios', () => {
	test('crea un funcionario activo con el celular enmascarado', () => {
		const officer = createOfficer({ name: 'Ana Lucía Riascos', phone: '3001234567', pointId: 'siloe', supportId: 'kit' });
		expect(officer).toMatchObject({ id: 'F-032', status: 'active', phoneLast4: '4567', unconfirmed: 0 });
		expect(JSON.stringify(loadEntity())).not.toContain('3001234567');
	});

	test('cada acción solo aplica en el estado que corresponde', () => {
		expect(() => updateOfficer('F-012', 'unblock')).toThrow();
		expect(() => updateOfficer('F-007', 'deactivate')).toThrow();
		updateOfficer('F-029', 'unblock');
		updateOfficer('F-007', 'reactivate');
		updateOfficer('F-031', 'deactivate');
		const status = Object.fromEntries(loadEntity().officers.map((o) => [o.id, o.status]));
		expect(status).toMatchObject({ 'F-029': 'active', 'F-007': 'active', 'F-031': 'inactive' });
		expect(adminLog().map((e) => e.action)).toEqual([
			'Desactivó a un funcionario',
			'Reactivó a un funcionario',
			'Desbloqueó a un funcionario',
		]);
	});

	test('cambiar el celular solo se puede con el funcionario activo', () => {
		changeOfficerPhone('F-012', '3157778899');
		expect(loadEntity().officers.find((o) => o.id === 'F-012')!.phoneLast4).toBe('8899');
		expect(() => changeOfficerPhone('F-029', '3157778899')).toThrow();
	});
});

describe('A6 · alertas de la entidad', () => {
	test('ve solo las de su entidad, sin las que son solo de la veeduría', () => {
		const codes = entityAlerts().map((a) => a.code);
		expect(codes).toEqual(['E-7F3A', 'P-7C11', 'E-4D58', 'E-5B77', 'R-0042']);
		expect(entityAlertCounts()).toEqual({ open: 2, answered: 2, audited: 1 });
	});

	test('responder pasa la alerta a respondida y la veeduría lo ve', () => {
		respondToAlert('P-7C11', 'Revisamos la billetera y reenviamos el pago');
		expect(getAlert('P-7C11')!.status).toBe('answered');
		expect(entityResponse('P-7C11')).toBe('Revisamos la billetera y reenviamos el pago');
		expect(entityAlertCounts()).toEqual({ open: 1, answered: 3, audited: 1 });
	});

	test('no se puede responder una alerta cerrada, ya respondida o ajena', () => {
		expect(() => respondToAlert('E-5B77', 'Otra respuesta más')).toThrow();
		expect(() => respondToAlert('E-7F3A', 'Otra respuesta más')).toThrow();
		expect(() => respondToAlert('E-91B0', 'Otra respuesta más')).toThrow();
	});
});
