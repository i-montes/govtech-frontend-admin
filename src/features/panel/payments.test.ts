import { beforeEach, describe, expect, test } from 'vitest';

import {
	confirmPayment,
	decide,
	getPayment,
	listPayments,
	paymentResult,
	pendingDecisions,
	reviewCounts,
	startPayment,
} from './payments';
import { dayLabel, formatCount, formatMoney } from './format';

function decideAll(id: string, skip: string[] = []) {
	for (const code of [
		'RX-3P9A', 'RX-8M1C', 'RX-2D4H', 'RX-6K1W', 'RX-9B3T', 'RX-4N7Q',
		'RX-1F8Z', 'RX-7V2C', 'RX-5J6M', 'RX-0H9R', 'RX-3W5E', 'RX-8Q2L',
	]) {
		decide(id, code, skip.includes(code) ? 'skip' : 'pay');
	}
}

describe('pagos de la demo', () => {
	beforeEach(() => sessionStorage.clear());

	test('arranca con P-0412 por revisar y dos pagos ya hechos, el más reciente primero', () => {
		expect(listPayments().map((p) => [p.id, p.status])).toEqual([
			['P-0412', 'review'],
			['P-0398', 'paid'],
			['P-0377', 'paid'],
		]);
		expect(getPayment('P-0412')?.people).toBe(1284);
	});

	test('las cifras de la revisión suman las personas del pago', () => {
		const counts = reviewCounts();
		expect(counts).toEqual({ green: 1267, yellow: 12, red: 3, wallet: 2 });
		expect(counts.green + counts.yellow + counts.red + counts.wallet).toBe(getPayment('P-0412')?.people);
	});

	test('solo los amarillos admiten decisión', () => {
		decide('P-0412', 'RX-7K2F', 'pay');
		decide('P-0412', 'RX-3P9A', 'skip');
		expect(getPayment('P-0412')?.decisions).toEqual({ 'RX-3P9A': 'skip' });
		expect(pendingDecisions(getPayment('P-0412')!)).toBe(11);
	});

	test('no se puede confirmar con amarillos sin decidir', () => {
		decide('P-0412', 'RX-3P9A', 'pay');
		expect(() => confirmPayment('P-0412')).toThrow('Faltan amarillos por decidir');
		expect(getPayment('P-0412')?.status).toBe('review');
	});

	test('al confirmar queda pagado y el resultado cuenta solo lo que se pagó', () => {
		decideAll('P-0412', ['RX-8M1C']);
		const paid = confirmPayment('P-0412', new Date('2026-12-12T16:05:00.000Z'));

		expect(paid.status).toBe('paid');
		const result = paymentResult(paid);
		// 1.284 − 3 rojos − 2 billeteras − 1 amarillo no pagado − 4 fallidos
		expect(result.paid).toBe(1274);
		expect(result.withAlert).toBe(11);
		expect(result.rows.filter((r) => r.payment === 'paid-alert')).toHaveLength(11);
		expect(result.rows.some((r) => r.code === 'RX-8M1C')).toBe(false);
	});

	test('"Revisar con el semáforo" reusa el pago abierto o crea el siguiente', () => {
		expect(startPayment()).toBe('P-0412');
		decideAll('P-0412');
		confirmPayment('P-0412');

		const next = startPayment(new Date(2026, 11, 13));
		expect(next).toBe('P-0413');
		expect(getPayment(next)).toMatchObject({ status: 'review', decisions: {}, createdOn: '2026-12-13' });
	});

	test('formatea cifras, montos y fechas como el diseño', () => {
		expect(formatCount(1284)).toBe('1.284');
		expect(formatCount(846)).toBe('846');
		expect(formatMoney(500000)).toBe('$500.000');
		expect(dayLabel('2026-12-09', new Date(2026, 11, 12))).toBe('9 dic');
		expect(dayLabel('2026-12-12', new Date(2026, 11, 12))).toBe('hoy');
	});
});
