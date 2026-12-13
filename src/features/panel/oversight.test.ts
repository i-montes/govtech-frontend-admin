import { beforeEach, describe, expect, test } from 'vitest';

import {
	alertCounts,
	auditCase,
	caseTimeline,
	chargeActionFor,
	defaultFilters,
	getAlert,
	listAlerts,
	personalDataViews,
	requestMoreInfo,
	saveChargeAction,
	viewPersonalData,
} from './oversight';

beforeEach(() => sessionStorage.clear());

describe('bandeja de la veeduría', () => {
	test('por defecto oculta las auditadas', () => {
		const codes = listAlerts().map((a) => a.code);
		expect(codes).toHaveLength(8);
		expect(codes).not.toContain('E-5B77');
		expect(codes).not.toContain('D-214');
	});

	test('filtra por entidad, tipo y estado', () => {
		const cali = listAlerts({ ...defaultFilters, entity: 'Alcaldía de Cali', status: 'all' });
		expect(cali.every((a) => a.entity === 'Alcaldía de Cali')).toBe(true);
		expect(listAlerts({ ...defaultFilters, status: 'answered' }).map((a) => a.code)).toEqual(['E-7F3A', 'E-4D58']);
		expect(listAlerts({ ...defaultFilters, status: 'audited' }).map((a) => a.code)).toEqual(['E-5B77', 'D-214']);
		const kind = getAlert('E-91B0')!.kind;
		expect(listAlerts({ ...defaultFilters, kind }).map((a) => a.code)).toEqual(['E-91B0']);
	});

	test('las cifras no dependen de los filtros y siguen las decisiones', () => {
		expect(alertCounts()).toEqual({ open: 6, answered: 2, audited: 2 });
		auditCase('E-7F3A', 'Revisé la foto del punto');
		expect(alertCounts()).toEqual({ open: 6, answered: 1, audited: 3 });
		expect(listAlerts().map((a) => a.code)).not.toContain('E-7F3A');
	});

	test('un código que no existe no da alerta', () => {
		expect(getAlert('X-0000')).toBeNull();
	});
});

describe('V2 · entrega no reconocida', () => {
	test('cerrar como auditada agrega el evento con la nota', () => {
		const before = caseTimeline('E-7F3A').length;
		auditCase('E-7F3A', 'Revisé la foto del punto', new Date(2026, 11, 13, 9, 5));
		const timeline = caseTimeline('E-7F3A');
		expect(timeline).toHaveLength(before + 1);
		expect(timeline.at(-1)).toEqual({
			title: 'Cerrada como auditada por la veeduría',
			meta: expect.stringContaining('“Revisé la foto del punto”'),
		});
		expect(getAlert('E-7F3A')!.status).toBe('audited');
	});

	test('pedir más información deja el caso abierto', () => {
		requestMoreInfo('E-7F3A', 'Falta la foto del punto');
		expect(getAlert('E-7F3A')!.status).toBe('open');
		expect(caseTimeline('E-7F3A').at(-1)!.title).toBe('La veeduría pidió más información a la entidad');
	});

	test('ver los datos personales exige un motivo y queda registrado', () => {
		expect(() => viewPersonalData('E-7F3A', '   ')).toThrow();
		expect(personalDataViews()).toEqual([]);

		const merchant = viewPersonalData('E-7F3A', ' Confirmar el celular ');
		expect(merchant.name).toBe('Ana María Pérez');
		expect(personalDataViews()).toEqual([
			{ code: 'E-7F3A', reason: 'Confirmar el celular', at: expect.any(String) },
		]);
	});
});

describe('V2b · posible cobro indebido', () => {
	test('remitir a control cierra el caso; contactar lo deja abierto', () => {
		saveChargeAction('E-91B0', 'contact', 'Lo llamo por WhatsApp');
		expect(getAlert('E-91B0')!.status).toBe('open');
		expect(chargeActionFor('E-91B0')).toMatchObject({ action: 'contact', note: 'Lo llamo por WhatsApp' });

		saveChargeAction('E-91B0', 'refer', 'Remito a Procuraduría');
		expect(getAlert('E-91B0')!.status).toBe('audited');
		expect(chargeActionFor('E-91B0')!.action).toBe('refer');
	});

	test('un estado dañado en el navegador se ignora', () => {
		sessionStorage.setItem('veridia-demo-veeduria', '{no es json');
		expect(listAlerts()).toHaveLength(8);
	});
});
