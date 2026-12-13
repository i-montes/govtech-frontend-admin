import { z } from 'zod';

import {
	DEMO_ENTITY,
	deliveryCase,
	entityResponses,
	oversightAlerts,
	type AlertStatus,
	type CaseEvent,
	type OversightAlert,
} from '@/mocks/panel-oversight';
import { dayTimeLabel } from './format';

/*
 * Bandeja y casos de la veeduría (V1, V2, V2b). La API todavía no tiene estas
 * rutas: este módulo hace de servidor de la demo y guarda en sessionStorage el
 * estado de cada alerta, lo que decidió la veeduría y cada vez que pidió ver
 * datos personales (con su motivo, para la bitácora).
 * Pendiente backend: reemplazar por consultas con apiFetch.
 */

export type ChargeAction = 'contact' | 'refer';

const stateSchema = z.object({
	status: z.record(z.string(), z.enum(['open', 'answered', 'audited'])),
	events: z.record(z.string(), z.array(z.object({ title: z.string(), meta: z.string() }))),
	chargeActions: z.record(
		z.string(),
		z.object({ action: z.enum(['contact', 'refer']), note: z.string(), at: z.string() }),
	),
	personalDataViews: z.array(z.object({ code: z.string(), reason: z.string(), at: z.string() })),
	responses: z.record(z.string(), z.string()).default({}),
	/** Respuestas de la entidad con su hora, para la bitácora (V7). */
	responseLog: z.array(z.object({ code: z.string(), response: z.string(), at: z.string() })).default([]),
	/** Alertas que abrió la veeduría: decisión de duplicado o llamada que no coincide. */
	extraAlerts: z
		.array(
			z.object({
				code: z.string(),
				type: z.string(),
				kind: z.string(),
				entity: z.string(),
				origin: z.enum(['Comerciante', 'Sistema', 'Veeduría']),
				status: z.enum(['open', 'answered', 'audited']),
				detail: z.null(),
				watchdogOnly: z.boolean().optional(),
				date: z.string(),
				summary: z.object({ context: z.string(), detail: z.string() }).optional(),
			}),
		)
		.default([]),
});
type OversightState = z.infer<typeof stateSchema>;

const KEY = 'veridia-demo-veeduria';
const empty: OversightState = {
	status: {},
	events: {},
	chargeActions: {},
	personalDataViews: [],
	responses: {},
	responseLog: [],
	extraAlerts: [],
};

function load(): OversightState {
	const raw = sessionStorage.getItem(KEY);
	if (raw) {
		try {
			const parsed = stateSchema.safeParse(JSON.parse(raw));
			if (parsed.success) return parsed.data;
		} catch {
			// Estado dañado: se vuelve a empezar.
		}
	}
	return structuredClone(empty);
}

function save(state: OversightState) {
	sessionStorage.setItem(KEY, JSON.stringify(state));
}

/* ---------- Bandeja ---------- */

export type StatusFilter = 'pending' | AlertStatus | 'all';

export interface AlertFilters {
	entity: string;
	kind: string;
	status: StatusFilter;
}

export const ALL = 'all';
export const defaultFilters: AlertFilters = { entity: ALL, kind: ALL, status: 'pending' };

export function listAlerts(filters: AlertFilters = defaultFilters): OversightAlert[] {
	const state = load();
	return [...oversightAlerts, ...state.extraAlerts]
		.map((alert) => ({ ...alert, status: state.status[alert.code] ?? alert.status }))
		.filter((alert) => filters.entity === ALL || alert.entity === filters.entity)
		.filter((alert) => filters.kind === ALL || alert.kind === filters.kind)
		.filter((alert) => {
			if (filters.status === 'all') return true;
			if (filters.status === 'pending') return alert.status !== 'audited';
			return alert.status === filters.status;
		});
}

/** Tipos de alerta para el filtro, en el orden en que aparecen. */
export function alertKinds() {
	return [...new Set(oversightAlerts.map((a) => a.kind))];
}

/** Cifras de la bandeja: no dependen de los filtros. */
export function alertCounts() {
	const all = listAlerts({ entity: ALL, kind: ALL, status: 'all' });
	const count = (status: AlertStatus) => all.filter((a) => a.status === status).length;
	return { open: count('open'), answered: count('answered'), audited: count('audited') };
}

export function getAlert(code: string): OversightAlert | null {
	return listAlerts({ entity: ALL, kind: ALL, status: 'all' }).find((a) => a.code === code) ?? null;
}

/* ---------- V2 · entrega no reconocida ---------- */

export function caseTimeline(code: string): CaseEvent[] {
	const base = code === deliveryCase.code ? [...deliveryCase.timeline] : [];
	return [...base, ...(load().events[code] ?? [])];
}

function addEvent(state: OversightState, code: string, event: CaseEvent) {
	state.events[code] = [...(state.events[code] ?? []), event];
}

export function auditCase(code: string, note: string, now = new Date()) {
	const state = load();
	state.status[code] = 'audited';
	addEvent(state, code, { title: 'Cerrada como auditada por la veeduría', meta: `${dayTimeLabel(now.toISOString(), now)} · “${note}”` });
	save(state);
}

export function requestMoreInfo(code: string, note: string, now = new Date()) {
	const state = load();
	state.status[code] = 'open';
	addEvent(state, code, { title: 'La veeduría pidió más información a la entidad', meta: `${dayTimeLabel(now.toISOString(), now)} · “${note}”` });
	save(state);
}

/** Ver datos personales exige un motivo y queda registrado. */
export function viewPersonalData(code: string, reason: string, now = new Date()) {
	if (reason.trim().length === 0) throw new Error('Falta el motivo');
	const state = load();
	state.personalDataViews.push({ code, reason: reason.trim(), at: now.toISOString() });
	save(state);
	return deliveryCase.merchant;
}

export function personalDataViews() {
	return load().personalDataViews;
}

/* ---------- V2b · posible cobro indebido ---------- */

export function saveChargeAction(code: string, action: ChargeAction, note: string, now = new Date()) {
	const state = load();
	state.chargeActions[code] = { action, note, at: now.toISOString() };
	// Remitir a control cierra el caso en la veeduría; contactar lo deja abierto.
	state.status[code] = action === 'refer' ? 'audited' : 'open';
	save(state);
}

export function chargeActionFor(code: string) {
	return load().chargeActions[code] ?? null;
}

/* ---------- A6 · alertas de la entidad ---------- */

/** Las alertas de su entidad, sin las que solo ve la veeduría. */
export function entityAlerts(): OversightAlert[] {
	return listAlerts({ entity: DEMO_ENTITY, kind: ALL, status: 'all' }).filter((alert) => !alert.watchdogOnly);
}

export function entityAlertCounts() {
	const alerts = entityAlerts();
	const count = (status: AlertStatus) => alerts.filter((a) => a.status === status).length;
	return { open: count('open'), answered: count('answered'), audited: count('audited') };
}

export function entityResponse(code: string): string | null {
	return load().responses[code] ?? entityResponses[code] ?? null;
}

/**
 * La entidad responde una alerta abierta. No la edita, no la borra ni la cierra:
 * pasa a "Respondida" y la veeduría la audita.
 */
export function respondToAlert(code: string, response: string, now = new Date()) {
	const alert = entityAlerts().find((a) => a.code === code);
	if (!alert || alert.status !== 'open') throw new Error('La alerta no está abierta');
	const state = load();
	state.status[code] = 'answered';
	state.responses[code] = response;
	state.responseLog.push({ code, response, at: now.toISOString() });
	addEvent(state, code, { title: 'Respuesta de la entidad', meta: `${dayTimeLabel(now.toISOString(), now)} · “${response}”` });
	save(state);
}

export function responseLog() {
	return load().responseLog;
}

export type NewAlert = Omit<OversightAlert, 'status' | 'detail' | 'fix'>;

/** La veeduría abre una alerta nueva; la entidad la ve en A6 (salvo las de solo veeduría). */
export function openAlert(alert: NewAlert) {
	const state = load();
	if (getAlert(alert.code)) throw new Error('Ya existe una alerta con ese código');
	state.extraAlerts.push({ ...alert, status: 'open', detail: null });
	save(state);
}
