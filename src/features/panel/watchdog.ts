import { z } from 'zod';

import { duplicateCases, listStats } from '@/mocks/panel-list';
import { DEMO_ENTITY } from '@/mocks/panel-oversight';
import {
	DECISIONS_THIS_MONTH,
	DEMO_ENTITY_ADMIN,
	DEMO_WATCHDOG,
	duplicateDecisions,
	pastAdminLog,
	sampleDeliveries,
	type CallStatus,
	type DecisionStatus,
	type DuplicateDecisionReview,
	type SampleDelivery,
} from '@/mocks/panel-watchdog';
import { adminLog } from './entity';
import { dayLabel, formatCount, isoDay, timeLabel } from './format';
import { loadList } from './list';
import { openAlert, personalDataViews, responseLog } from './oversight';
import { listPayments } from './payments';

/*
 * Control de la veeduría (V3–V7). La API todavía no tiene estas rutas: este
 * módulo hace de servidor de la demo. La veeduría no cambia decisiones ni
 * entregas: valida o abre una alerta que la entidad debe responder.
 * Pendiente backend: reemplazar por consultas con apiFetch.
 */

export const DECISIONS_PATH = '/panel/veeduria/decisiones';
export const decisionPath = (code: string) => `${DECISIONS_PATH}/revisar?codigo=${code}`;
export const SAMPLE_PATH = '/panel/veeduria/muestra';
export const callPath = (code: string) => `${SAMPLE_PATH}/llamada?codigo=${code}`;
export const LOG_PATH = '/panel/veeduria/bitacora';
const casePath = (code: string) => `/panel/veeduria/caso?codigo=${code}`;

export type CallResult = 'confirmed' | 'not_received' | 'asked_payment' | 'no_answer';

const stateSchema = z.object({
	decisions: z.record(
		z.string(),
		z.object({ status: z.enum(['validated', 'alert']), note: z.string(), at: z.string() }),
	),
	calls: z.record(
		z.string(),
		z.object({
			status: z.enum(['pending', 'confirmed', 'no_answer', 'mismatch']),
			result: z.enum(['confirmed', 'not_received', 'asked_payment', 'no_answer']),
			note: z.string(),
			at: z.string(),
		}),
	),
});
type WatchdogState = z.infer<typeof stateSchema>;

const KEY = 'veridia-demo-control';

function load(): WatchdogState {
	const raw = sessionStorage.getItem(KEY);
	if (raw) {
		try {
			const parsed = stateSchema.safeParse(JSON.parse(raw));
			if (parsed.success) return parsed.data;
		} catch {
			// Estado dañado: se vuelve a empezar.
		}
	}
	return { decisions: {}, calls: {} };
}

function save(state: WatchdogState) {
	sessionStorage.setItem(KEY, JSON.stringify(state));
}

/* ---------- V3 · decisiones de duplicados ---------- */

export function listDecisions(): DuplicateDecisionReview[] {
	const state = load();
	return duplicateDecisions.map((d) => ({ ...d, status: state.decisions[d.code]?.status ?? d.status }));
}

export function decisionCounts() {
	const decisions = listDecisions();
	const count = (status: DecisionStatus) => decisions.filter((d) => d.status === status).length;
	return { month: DECISIONS_THIS_MONTH, inSample: count('sample'), reviewed: count('validated') + count('alert') };
}

/* ---------- V4 · revisar una decisión ---------- */

export function getDecision(code: string) {
	const decision = listDecisions().find((d) => d.code === code);
	const duplicate = duplicateCases.find((c) => c.code === decision?.caseCode);
	if (!decision || !duplicate || !decision.reason) return null;
	return { ...decision, reason: decision.reason, duplicate, review: load().decisions[code] ?? null };
}

function review(code: string, status: 'validated' | 'alert', note: string, now: Date) {
	const decision = getDecision(code);
	if (!decision || decision.status !== 'sample') throw new Error('La decisión no está por revisar');
	const state = load();
	state.decisions[code] = { status, note, at: now.toISOString() };
	save(state);
	return decision;
}

export function validateDecision(code: string, note: string, now = new Date()) {
	review(code, 'validated', note, now);
}

/** La veeduría no cambia la decisión: abre una alerta que la entidad debe responder. */
export function alertOnDecision(code: string, note: string, now = new Date()) {
	const decision = review(code, 'alert', note, now);
	openAlert({
		code,
		type: 'Decisión de duplicado en revisión',
		kind: 'Decisión de duplicado',
		entity: decision.entity,
		origin: 'Veeduría',
		date: 'hoy',
		summary: {
			context: `${code} · ${decision.merged ? 'es la misma persona' : 'no es la misma persona'}`,
			detail: `La veeduría no está de acuerdo: “${note}”`,
		},
	});
}

/* ---------- V5 · muestra para llamar ---------- */

export function listSample(): SampleDelivery[] {
	const state = load();
	return sampleDeliveries.map((d) => ({ ...d, status: state.calls[d.code]?.status ?? d.status }));
}

export function sampleCounts() {
	const sample = listSample();
	return {
		inSample: sample.length,
		calls: sample.filter((d) => d.status !== 'pending').length,
		mismatch: sample.filter((d) => d.status === 'mismatch').length,
	};
}

export function getSampleDelivery(code: string) {
	return listSample().find((d) => d.code === code) ?? null;
}

/** Se puede llamar si está pendiente o si no contestó (reintentar). */
export function canCall(delivery: SampleDelivery) {
	return delivery.status === 'pending' || delivery.status === 'no_answer';
}

const callStatus: Record<CallResult, CallStatus> = {
	confirmed: 'confirmed',
	no_answer: 'no_answer',
	not_received: 'mismatch',
	asked_payment: 'mismatch',
};

/* ---------- V6 · registrar llamada ---------- */

/**
 * Guarda el resultado. Si no confirma, abre una alerta automáticamente: para la
 * entidad si dice que no la recibió; solo para la veeduría si le pidieron algo
 * a cambio, para proteger al comerciante.
 */
export function saveCall(code: string, result: CallResult, note: string, now = new Date()) {
	const delivery = getSampleDelivery(code);
	if (!delivery || !canCall(delivery)) throw new Error('Esta entrega no está por llamar');
	const state = load();
	state.calls[code] = { status: callStatus[result], result, note, at: now.toISOString() };
	save(state);

	const context = `${delivery.support} · ${delivery.point} · ${delivery.date}`;
	if (result === 'not_received') {
		openAlert({
			code,
			type: 'La llamada de la veeduría no coincide',
			kind: 'Llamada que no coincide',
			entity: delivery.entity,
			origin: 'Veeduría',
			date: 'hoy',
			summary: { context, detail: 'En la llamada de la veeduría el comerciante dijo que no la recibió.' },
		});
	}
	if (result === 'asked_payment') {
		openAlert({
			code,
			type: 'Posible cobro indebido · solo veeduría',
			kind: 'Posible cobro indebido',
			entity: delivery.entity,
			origin: 'Veeduría',
			date: 'hoy',
			watchdogOnly: true,
		});
	}
}

/* ---------- V7 · bitácora de admins ---------- */

export interface AdminActivity {
	at: string;
	admin: string;
	entity: string;
	action: string;
	detail: string;
	href?: string;
}

/** Todo lo que hicieron los admins (y la veeduría al ver datos), de lo más reciente a lo más antiguo. */
export function adminActivity(): AdminActivity[] {
	const cali = { entity: DEMO_ENTITY, admin: DEMO_ENTITY_ADMIN };
	const list = loadList();
	const entries: AdminActivity[] = [
		...pastAdminLog,
		{ ...cali, at: list.file.uploadedAt, action: 'Cargó lista', detail: `${list.file.name} · ${formatCount(listStats.valid)} registros` },
		...(list.publishedAt ? [{ ...cali, at: list.publishedAt, action: 'Publicó la lista', detail: list.file.name }] : []),
		...listPayments()
			.filter((p) => p.paidAt)
			.map((p) => ({
				...cali,
				// El segundo admin confirma el pago (simulado en la demo).
				admin: `${DEMO_ENTITY_ADMIN} y A-05`,
				at: p.paidAt!,
				action: 'Aprobó un pago',
				detail: `${p.id} · ${formatCount(p.people)} personas`,
			})),
		...adminLog().map((e) => ({ ...cali, at: e.at, action: e.action, detail: e.detail })),
		...responseLog().map((r) => ({
			...cali,
			at: r.at,
			action: 'Respondió alerta',
			detail: r.code,
			href: r.code === 'E-7F3A' ? casePath(r.code) : undefined,
		})),
		...personalDataViews().map((v) => ({
			at: v.at,
			admin: DEMO_WATCHDOG,
			entity: 'Veeduría',
			action: 'Vio datos personales',
			detail: `${v.code} · motivo: ${v.reason}`,
		})),
	];
	return entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** `Hoy 11:05`, `Ayer 16:02` o `10 dic 9:12`. */
export function activityDateLabel(iso: string, now = new Date()) {
	const date = new Date(iso);
	const yesterday = new Date(now);
	yesterday.setDate(now.getDate() - 1);
	const day = isoDay(date);
	const time = timeLabel(iso);
	if (day === isoDay(now)) return `Hoy ${time}`;
	if (day === isoDay(yesterday)) return `Ayer ${time}`;
	return `${dayLabel(day, now)} ${time}`;
}
