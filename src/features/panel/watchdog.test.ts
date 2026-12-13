import { beforeEach, describe, expect, test } from 'vitest';

import { addSupport } from './entity';
import { entityAlerts, getAlert, personalDataViews, respondToAlert, viewPersonalData } from './oversight';
import { confirmPayment, decide, getReviewRows } from './payments';
import {
	activityDateLabel,
	adminActivity,
	alertOnDecision,
	canCall,
	decisionCounts,
	getDecision,
	getSampleDelivery,
	listDecisions,
	sampleCounts,
	saveCall,
	validateDecision,
} from './watchdog';

beforeEach(() => sessionStorage.clear());

describe('V3 y V4 · decisiones de duplicados', () => {
	test('cuenta la muestra sin revisar y las revisadas', () => {
		expect(decisionCounts()).toEqual({ month: 38, inSample: 1, reviewed: 3 });
	});

	test('la decisión en muestra trae los dos registros enmascarados', () => {
		const decision = getDecision('D-221')!;
		expect(decision.duplicate.ours.document).toBe('Cédula ···· 1290');
		expect(decision.duplicate.theirs.document).toBe('PPT ···· 3301');
		expect(getDecision('D-219')).toBeNull();
	});

	test('validar la saca de la muestra y no se puede revisar dos veces', () => {
		validateDecision('D-221', 'Revisé los dos puestos');
		expect(listDecisions().find((d) => d.code === 'D-221')!.status).toBe('validated');
		expect(decisionCounts()).toMatchObject({ inSample: 0, reviewed: 4 });
		expect(() => alertOnDecision('D-221', 'Otra revisión')).toThrow();
		expect(getAlert('D-221')).toBeNull();
	});

	test('abrir alerta la deja para que la entidad la responda', () => {
		alertOnDecision('D-221', 'Tienen el mismo puesto en el censo');
		expect(listDecisions().find((d) => d.code === 'D-221')!.status).toBe('alert');
		const alert = entityAlerts().find((a) => a.code === 'D-221')!;
		expect(alert).toMatchObject({ status: 'open', origin: 'Veeduría', entity: 'Alcaldía de Cali' });
		expect(alert.summary!.detail).toContain('Tienen el mismo puesto en el censo');
	});
});

describe('V5 y V6 · muestra para llamar', () => {
	test('solo se llama a las pendientes o a las que no contestaron', () => {
		expect(canCall(getSampleDelivery('E-8C21')!)).toBe(true);
		expect(canCall(getSampleDelivery('E-6F02')!)).toBe(true);
		expect(canCall(getSampleDelivery('E-7A10')!)).toBe(false);
		expect(() => saveCall('E-5B77', 'confirmed', '')).toThrow();
	});

	test('si confirma no abre alerta', () => {
		saveCall('E-8C21', 'confirmed', '');
		expect(getSampleDelivery('E-8C21')!.status).toBe('confirmed');
		expect(getAlert('E-8C21')).toBeNull();
		expect(sampleCounts()).toEqual({ inSample: 4, calls: 4, mismatch: 1 });
	});

	test('si dice que no la recibió abre una alerta para la entidad', () => {
		saveCall('E-8C21', 'not_received', 'Dice que ese día no fue');
		expect(getSampleDelivery('E-8C21')!.status).toBe('mismatch');
		expect(entityAlerts().find((a) => a.code === 'E-8C21')).toMatchObject({ status: 'open' });
		expect(sampleCounts().mismatch).toBe(2);
	});

	test('si le pidieron algo a cambio, la alerta es solo de la veeduría', () => {
		saveCall('E-8C21', 'asked_payment', '');
		expect(getAlert('E-8C21')).toMatchObject({ watchdogOnly: true, kind: 'Posible cobro indebido' });
		expect(entityAlerts().map((a) => a.code)).not.toContain('E-8C21');
	});

	test('si no contestó se puede reintentar', () => {
		saveCall('E-8C21', 'no_answer', '');
		expect(canCall(getSampleDelivery('E-8C21')!)).toBe(true);
	});
});

describe('V7 · bitácora de admins', () => {
	test('junta lo que hicieron los admins y la veeduría, lo más reciente primero', () => {
		const now = new Date();
		addSupport({ name: 'Kit escolar', mode: 'units', value: '1 kit', frequency: 'once' }, now);
		respondToAlert('P-7C11', 'Reenviamos el pago a la billetera', now);
		viewPersonalData('E-7F3A', 'Confirmar el celular', now);
		for (const row of getReviewRows().filter((r) => r.group === 'yellow')) decide('P-0412', row.code, 'pay');
		confirmPayment('P-0412', now);

		const activity = adminActivity();
		const actions = activity.map((a) => a.action);
		expect(actions).toEqual(expect.arrayContaining(['Agregó un apoyo', 'Respondió alerta', 'Vio datos personales', 'Aprobó un pago', 'Cargó lista']));
		expect(activity.find((a) => a.action === 'Vio datos personales')).toMatchObject({
			admin: 'V-02',
			entity: 'Veeduría',
			detail: 'E-7F3A · motivo: Confirmar el celular',
		});
		expect(activity.find((a) => a.action === 'Aprobó un pago')!.detail).toBe('P-0412 · 1.284 personas');
		const times = activity.map((a) => Date.parse(a.at));
		expect(times).toEqual([...times].sort((a, b) => b - a));
		expect(personalDataViews()).toHaveLength(1);
	});

	test('las fechas dicen hoy, ayer o el día', () => {
		const now = new Date(2026, 11, 13, 12, 0);
		expect(activityDateLabel(new Date(2026, 11, 13, 11, 5).toISOString(), now)).toBe('Hoy 11:05');
		expect(activityDateLabel(new Date(2026, 11, 12, 16, 2).toISOString(), now)).toBe('Ayer 16:02');
		expect(activityDateLabel(new Date(2026, 11, 10, 9, 12).toISOString(), now)).toBe('10 dic 9:12');
	});
});
