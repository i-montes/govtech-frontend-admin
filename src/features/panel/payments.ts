import { z } from 'zod';

import {
	CONFIRMED_PERCENT,
	FAILED_COUNT,
	GREEN_COUNT,
	greenSample,
	paymentsSeed,
	reviewRows,
	type ReviewGroup,
	type ReviewRow,
} from '@/mocks/panel-payments';

/*
 * Pagos a billetera (A2, A2a, A2b). La API todavía no tiene estas rutas:
 * este módulo hace de servidor de la demo. Cada pantalla es una página, así que
 * el estado se guarda en sessionStorage (solo códigos anónimos y decisiones, sin
 * datos personales) para que la decisión de A2a llegue a A2b y a la lista de A2.
 * Pendiente backend: reemplazar por consultas con apiFetch.
 */

export type Decision = 'pay' | 'skip';

const paymentSchema = z.object({
	id: z.string(),
	/** Fecha de creación, `YYYY-MM-DD`. */
	createdOn: z.string(),
	support: z.string(),
	amount: z.number(),
	people: z.number(),
	status: z.enum(['review', 'paid']),
	decisions: z.record(z.string(), z.enum(['pay', 'skip'])),
	confirmedPercent: z.number().optional(),
	paidAt: z.string().optional(),
});
export type Payment = z.infer<typeof paymentSchema>;

const stateSchema = z.object({ payments: z.array(paymentSchema) });

const KEY = 'veridia-demo-pagos';

function isoDay(date: Date) {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function seed(now: Date): Payment[] {
	return paymentsSeed.map((p) => ({
		...p,
		createdOn: p.createdOn === 'today' ? isoDay(now) : p.createdOn,
		decisions: {},
	}));
}

function load(now = new Date()): Payment[] {
	const raw = sessionStorage.getItem(KEY);
	if (raw) {
		try {
			const parsed = stateSchema.safeParse(JSON.parse(raw));
			if (parsed.success) return parsed.data.payments;
		} catch {
			// Estado dañado: se vuelve a sembrar.
		}
	}
	return seed(now);
}

function save(payments: Payment[]) {
	sessionStorage.setItem(KEY, JSON.stringify({ payments }));
}

/** Más reciente primero. */
export function listPayments(): Payment[] {
	return [...load()].sort((a, b) => b.id.localeCompare(a.id));
}

export function getPayment(id: string): Payment | null {
	return load().find((p) => p.id === id) ?? null;
}

/** Filas de la revisión: hoy todos los pagos en revisión usan la misma lista. */
export function getReviewRows(): ReadonlyArray<ReviewRow> {
	return reviewRows;
}

export function reviewCounts(): Record<ReviewGroup | 'green', number> {
	const count = (group: ReviewGroup) => reviewRows.filter((r) => r.group === group).length;
	return { green: GREEN_COUNT, yellow: count('yellow'), red: count('red'), wallet: count('wallet') };
}

/** Amarillos que todavía no tienen decisión. */
export function pendingDecisions(payment: Payment) {
	return reviewRows.filter((r) => r.group === 'yellow' && !payment.decisions[r.code]).length;
}

function update(id: string, change: (payment: Payment) => Payment) {
	const payments = load();
	const index = payments.findIndex((p) => p.id === id);
	const current = payments[index];
	if (!current) throw new Error(`No existe el pago ${id}`);
	const next = change(current);
	payments[index] = next;
	save(payments);
	return next;
}

export function decide(id: string, code: string, decision: Decision) {
	return update(id, (payment) => {
		if (payment.status !== 'review') return payment;
		const row = reviewRows.find((r) => r.code === code);
		if (row?.group !== 'yellow') return payment;
		return { ...payment, decisions: { ...payment.decisions, [code]: decision } };
	});
}

/**
 * "Enviar a segundo admin". En la demo el segundo admin confirma de inmediato y
 * el pago sale. Exige que todo amarillo tenga decisión.
 */
export function confirmPayment(id: string, now = new Date()) {
	return update(id, (payment) => {
		if (payment.status !== 'review') return payment;
		if (pendingDecisions(payment) > 0) throw new Error('Faltan amarillos por decidir');
		return { ...payment, status: 'paid', paidAt: now.toISOString(), confirmedPercent: CONFIRMED_PERCENT };
	});
}

/** "Revisar con el semáforo": el pago en revisión, o uno nuevo con la misma lista. */
export function startPayment(now = new Date()): string {
	const payments = load(now);
	const open = payments.find((p) => p.status === 'review');
	if (open) return open.id;
	const last = Math.max(...payments.map((p) => Number(p.id.slice(2))));
	const id = `P-${String(last + 1).padStart(4, '0')}`;
	const template = paymentsSeed[0];
	if (!template) throw new Error('Sin datos de pagos');
	payments.push({
		...template,
		id,
		createdOn: isoDay(now),
		status: 'review',
		decisions: {},
		confirmedPercent: undefined,
		paidAt: undefined,
	});
	save(payments);
	return id;
}

export interface ResultRow {
	code: string;
	maskedDocument: string;
	wallet: string;
	payment: 'paid' | 'paid-alert' | 'failed';
	reply: string;
}

export interface PaymentResult {
	paid: number;
	failed: number;
	confirmedPercent: number;
	withAlert: number;
	rows: ResultRow[];
}

/** A2b. Para los pagos de la demo sembrados como pagados no hay decisiones de amarillos. */
export function paymentResult(payment: Payment): PaymentResult {
	const paidYellow = reviewRows.filter((r) => r.group === 'yellow' && payment.decisions[r.code] === 'pay');
	const [first, second, failed] = greenSample;
	const rows: ResultRow[] = [];
	if (first) rows.push({ ...first, payment: 'paid', reply: 'Sí, completo' });
	if (second) rows.push({ ...second, payment: 'paid', reply: 'No me llegó' });
	for (const row of paidYellow) {
		rows.push({
			code: row.code,
			maskedDocument: row.maskedDocument,
			wallet: row.wallet,
			payment: 'paid-alert',
			reply: 'Sin respuesta · recordatorio en 48 h',
		});
	}
	if (failed) rows.push({ ...failed, payment: 'failed', reply: 'Se reintenta; SMS para actualizar billetera' });

	const blocked = reviewRows.filter((r) => r.group !== 'yellow').length;
	const skipped = reviewRows.filter((r) => r.group === 'yellow' && payment.decisions[r.code] === 'skip').length;
	// Solo los pagos revisados en la demo tienen filas bloqueadas y decisiones conocidas.
	const reviewed = Object.keys(payment.decisions).length > 0;
	const attempted = reviewed ? payment.people - blocked - skipped : payment.people;
	return {
		paid: attempted - FAILED_COUNT,
		failed: FAILED_COUNT,
		confirmedPercent: payment.confirmedPercent ?? CONFIRMED_PERCENT,
		withAlert: paidYellow.length,
		rows,
	};
}

/* ---------- Formato ---------- */

const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** `hoy` o `9 dic`. */
export function dayLabel(isoDate: string, now = new Date()) {
	if (isoDate === isoDay(now)) return 'hoy';
	const [, month, day] = isoDate.split('-').map(Number);
	return `${day} ${months[(month ?? 1) - 1]}`;
}

/** `11:05`, hora de Colombia como la ve quien usa el panel. */
export function timeLabel(iso: string) {
	const date = new Date(iso);
	return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** `1.284`. Intl en español no separa los miles de 4 cifras; el diseño sí. */
export function formatCount(value: number) {
	return String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** `$500.000` */
export function formatMoney(value: number) {
	return '$' + formatCount(value);
}
