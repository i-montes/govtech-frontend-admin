import { z } from 'zod';

import {
	INITIAL_PUBLISHED,
	INITIAL_VERSION,
	initialOfficers,
	initialPoints,
	initialRules,
	initialSupports,
	missingRuleAlerts,
	type CompatibilityItem,
	type CompatibilityRule,
	type DeliveryPoint,
	type Officer,
	type Support,
} from '@/mocks/panel-entity';
import { dayLabel, isoDay } from './format';
import { entityAlerts, respondToAlert } from './oversight';

/*
 * Apoyos y puntos (A3), compatibilidad (A4) y funcionarios (A5) de la entidad.
 * La API todavía no tiene estas rutas: este módulo hace de servidor de la demo
 * y guarda en sessionStorage la configuración y cada acción del admin, que la
 * veeduría ve en su bitácora (V7).
 * Pendiente backend: reemplazar por consultas con apiFetch.
 */

const supportSchema = z.object({
	id: z.string(),
	name: z.string(),
	mode: z.enum(['units', 'money']),
	value: z.string(),
	frequency: z.enum(['once', 'monthly']),
	active: z.boolean(),
});
const pointSchema = z.object({
	id: z.string(),
	name: z.string(),
	address: z.string(),
	zone: z.string(),
	opens: z.string(),
	closes: z.string(),
});
const officerSchema = z.object({
	id: z.string(),
	name: z.string(),
	pointId: z.string(),
	supportId: z.string(),
	phoneLast4: z.string(),
	status: z.enum(['active', 'blocked', 'inactive']),
	unconfirmed: z.number(),
});
const ruleSchema = z.enum(['green', 'red']);

const stateSchema = z.object({
	supports: z.array(supportSchema),
	points: z.array(pointSchema),
	officers: z.array(officerSchema),
	compatibility: z.object({
		version: z.number(),
		publishedAt: z.string().nullable(),
		rules: z.record(z.string(), ruleSchema),
	}),
	log: z.array(z.object({ action: z.string(), detail: z.string(), at: z.string() })),
});
export type EntityState = z.infer<typeof stateSchema>;
export type AdminLogEntry = EntityState['log'][number];

const KEY = 'veridia-demo-entidad';

function initial(): EntityState {
	return {
		supports: initialSupports.map((s) => ({ ...s })),
		points: initialPoints.map((p) => ({ ...p })),
		officers: initialOfficers.map((o) => ({ ...o })),
		compatibility: { version: INITIAL_VERSION, publishedAt: null, rules: { ...initialRules } },
		log: [],
	};
}

export function loadEntity(): EntityState {
	const raw = sessionStorage.getItem(KEY);
	if (raw) {
		try {
			const parsed = stateSchema.safeParse(JSON.parse(raw));
			if (parsed.success) return parsed.data;
		} catch {
			// Estado dañado: se vuelve a empezar.
		}
	}
	return initial();
}

function save(state: EntityState) {
	sessionStorage.setItem(KEY, JSON.stringify(state));
	return state;
}

function log(state: EntityState, action: string, detail: string, now: Date) {
	state.log.push({ action, detail, at: now.toISOString() });
}

/** Acciones del admin, de la más reciente a la más antigua. */
export function adminLog() {
	return [...loadEntity().log].reverse();
}

function slug(text: string) {
	return text
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

function sameName(a: string, b: string) {
	return slug(a) === slug(b);
}

/* ---------- A3 · apoyos y puntos ---------- */

export type NewSupport = Omit<Support, 'id' | 'active'>;

export function addSupport(input: NewSupport, now = new Date()) {
	const state = loadEntity();
	if (state.supports.some((s) => sameName(s.name, input.name))) throw new Error('Ya existe un apoyo con ese nombre');
	state.supports.push({ ...input, id: slug(input.name), active: true });
	log(state, 'Agregó un apoyo', input.name, now);
	return save(state);
}

export function supportExists(name: string) {
	return loadEntity().supports.some((s) => sameName(s.name, name));
}

export type NewPoint = Omit<DeliveryPoint, 'id'> & { officerIds: string[] };

/** Crea el punto y pasa a él a los funcionarios elegidos (cada uno entrega en un solo punto). */
export function addPoint({ officerIds, ...input }: NewPoint, now = new Date()) {
	const state = loadEntity();
	if (state.points.some((p) => sameName(p.name, input.name))) throw new Error('Ya existe un punto con ese nombre');
	const id = slug(input.name);
	state.points.push({ ...input, id });
	for (const officer of state.officers) {
		if (officerIds.includes(officer.id)) officer.pointId = id;
	}
	log(state, 'Agregó un punto de entrega', input.name, now);
	return save(state);
}

export function pointExists(name: string) {
	return loadEntity().points.some((p) => sameName(p.name, name));
}

/** Funcionarios que pueden entregar en el punto: los desactivados no cuentan. */
export function activeOfficersAt(state: EntityState, pointId: string) {
	return state.officers.filter((o) => o.pointId === pointId && o.status !== 'inactive').length;
}

/* ---------- A4 · compatibilidad ---------- */

export function ruleFor(state: EntityState, from: CompatibilityItem, to: CompatibilityItem): CompatibilityRule | null {
	return state.compatibility.rules[`${from}>${to}`] ?? null;
}

export function publishedLabel(state: EntityState, now = new Date()) {
	const { publishedAt } = state.compatibility;
	return publishedAt ? dayLabel(isoDay(new Date(publishedAt)), now) : INITIAL_PUBLISHED;
}

/**
 * Publica una versión nueva con la regla del par. Aplica solo hacia adelante y
 * queda en la bitácora; si había una alerta de "falta regla" para ese par, la
 * responde.
 */
export function publishRule(
	input: { from: CompatibilityItem; to: CompatibilityItem; rule: CompatibilityRule; reason: string },
	now = new Date(),
) {
	const state = loadEntity();
	const pair = `${input.from}>${input.to}`;
	if (state.compatibility.rules[pair] === input.rule) throw new Error('La regla no cambia');
	const version = state.compatibility.version + 1;
	state.compatibility = {
		version,
		publishedAt: now.toISOString(),
		rules: { ...state.compatibility.rules, [pair]: input.rule },
	};
	log(state, `Publicó la versión ${version} de la tabla de compatibilidad`, input.reason, now);
	save(state);

	const alertCode = missingRuleAlerts[pair];
	const alert = alertCode ? entityAlerts().find((a) => a.code === alertCode) : undefined;
	if (alert?.status === 'open') {
		respondToAlert(alert.code, `Se publicó la regla en la versión ${version} de la tabla.`, now);
	}
	return state;
}

/* ---------- A5 · funcionarios ---------- */

export interface NewOfficer {
	name: string;
	phone: string;
	pointId: string;
	supportId: string;
}

export function createOfficer(input: NewOfficer, now = new Date()) {
	const state = loadEntity();
	const next = Math.max(0, ...state.officers.map((o) => Number(o.id.slice(2)))) + 1;
	const officer: Officer = {
		id: `F-${String(next).padStart(3, '0')}`,
		name: input.name,
		pointId: input.pointId,
		supportId: input.supportId,
		phoneLast4: input.phone.slice(-4),
		status: 'active',
		unconfirmed: 0,
	};
	state.officers.push(officer);
	log(state, 'Creó un funcionario', `${officer.id} · celular ···${officer.phoneLast4}`, now);
	save(state);
	return officer;
}

export type OfficerAction = 'deactivate' | 'unblock' | 'reactivate';

const allowed: Record<OfficerAction, ReadonlyArray<Officer['status']>> = {
	deactivate: ['active', 'blocked'],
	unblock: ['blocked'],
	reactivate: ['inactive'],
};
const resultStatus: Record<OfficerAction, Officer['status']> = {
	deactivate: 'inactive',
	unblock: 'active',
	reactivate: 'active',
};
const actionLog: Record<OfficerAction, string> = {
	deactivate: 'Desactivó a un funcionario',
	unblock: 'Desbloqueó a un funcionario',
	reactivate: 'Reactivó a un funcionario',
};

function findOfficer(state: EntityState, id: string) {
	const officer = state.officers.find((o) => o.id === id);
	if (!officer) throw new Error('No existe ese funcionario');
	return officer;
}

export function updateOfficer(id: string, action: OfficerAction, now = new Date()) {
	const state = loadEntity();
	const officer = findOfficer(state, id);
	if (!allowed[action].includes(officer.status)) throw new Error('Acción no permitida');
	officer.status = resultStatus[action];
	log(state, actionLog[action], officer.id, now);
	return save(state);
}

/** El funcionario solo entra desde el celular registrado; cambiarlo invalida el anterior. */
export function changeOfficerPhone(id: string, phone: string, now = new Date()) {
	const state = loadEntity();
	const officer = findOfficer(state, id);
	if (officer.status !== 'active') throw new Error('Acción no permitida');
	officer.phoneLast4 = phone.slice(-4);
	log(state, 'Cambió el celular de un funcionario', `${officer.id} · ahora ···${officer.phoneLast4}`, now);
	return save(state);
}
